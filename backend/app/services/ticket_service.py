import uuid
from datetime import datetime, timedelta, timezone

from sqlalchemy.orm import Session

from app.core.exceptions import BadRequestError, ForbiddenError, NotFoundError
from app.models.enums import (
    SLA_HOURS,
    ActivityAction,
    NotificationType,
    TicketCategory,
    TicketPriority,
    TicketStatus,
    UserRole,
)
from app.models.ticket import Ticket
from app.models.ticket_message import TicketMessage
from app.models.user import User
from app.repositories.message_repo import MessageRepository
from app.repositories.ticket_repo import TicketRepository
from app.repositories.user_repo import CustomerRepository, UserRepository
from app.schemas.ticket import TicketCreate, TicketMessageCreate, TicketUpdate
from app.services.activity_service import ActivityService
from app.services.notification_service import NotificationService


def compute_sla_deadline(priority: TicketPriority, created_at: datetime | None = None) -> datetime:
    base = created_at or datetime.now(timezone.utc)
    return base + timedelta(hours=SLA_HOURS[priority.value])


class TicketService:
    def __init__(self, db: Session):
        self.db = db
        self.tickets = TicketRepository(db)
        self.messages = MessageRepository(db)
        self.customers = CustomerRepository(db)
        self.users = UserRepository(db)
        self.activity = ActivityService(db)
        self.notifications = NotificationService(db)

    def _assert_access(self, ticket: Ticket, user: User) -> None:
        if user.role == UserRole.ADMIN:
            return
        if user.role == UserRole.AGENT:
            return
        if user.role == UserRole.CUSTOMER:
            customer = self.customers.get_by_user_id(user.id)
            if customer is None or ticket.customer_id != customer.id:
                raise ForbiddenError("You do not have access to this ticket")
            return
        raise ForbiddenError()

    def create_ticket(self, payload: TicketCreate, user: User) -> Ticket:
        if user.role != UserRole.CUSTOMER:
            raise ForbiddenError("Only customers can create tickets")
        customer = self.customers.get_by_user_id(user.id)
        if customer is None:
            raise BadRequestError("Customer profile not found for this account")

        now = datetime.now(timezone.utc)
        ticket = self.tickets.create(
            Ticket(
                subject=payload.subject,
                description=payload.description,
                customer_id=customer.id,
                status=TicketStatus.OPEN,
                priority=payload.priority,
                category=payload.category,
                sla_deadline=compute_sla_deadline(payload.priority, now),
            )
        )
        self.activity.log(
            ticket_id=ticket.id,
            actor_id=user.id,
            action=ActivityAction.TICKET_CREATED,
            meta={"subject": payload.subject},
        )
        self.db.commit()
        return self.tickets.get_by_id(ticket.id)

    def get_ticket(self, ticket_id: uuid.UUID, user: User) -> Ticket:
        ticket = self.tickets.get_by_id(ticket_id)
        if ticket is None:
            raise NotFoundError("Ticket not found")
        self._assert_access(ticket, user)
        self._maybe_flag_overdue(ticket)
        return ticket

    def _maybe_flag_overdue(self, ticket: Ticket) -> None:
        if ticket.status in (TicketStatus.RESOLVED, TicketStatus.CLOSED):
            return
        if ticket.sla_deadline >= datetime.now(timezone.utc):
            return
        if self.notifications.repo.exists_for_ticket(ticket.id, NotificationType.SLA_OVERDUE):
            return
        recipient_id = ticket.assigned_agent_id
        if recipient_id is None:
            return
        self.notifications.notify(
            user_id=recipient_id,
            type=NotificationType.SLA_OVERDUE,
            title="SLA overdue",
            message=f'"{ticket.subject}" has breached its SLA deadline.',
            ticket_id=ticket.id,
        )
        self.db.commit()

    def list_tickets(
        self,
        user: User,
        *,
        page: int,
        page_size: int,
        status: TicketStatus | None,
        priority: TicketPriority | None,
        category: TicketCategory | None,
        assigned_agent_id: uuid.UUID | None,
        customer_id_filter: uuid.UUID | None = None,
        query_text: str | None,
        sort_by: str,
        sort_dir: str,
    ) -> tuple[list[Ticket], int]:
        customer_id = customer_id_filter
        if user.role == UserRole.CUSTOMER:
            customer = self.customers.get_by_user_id(user.id)
            customer_id = customer.id if customer else uuid.uuid4()

        items, total = self.tickets.search_paginated(
            page=page,
            page_size=page_size,
            customer_id=customer_id,
            assigned_agent_id=assigned_agent_id,
            status=status,
            priority=priority,
            category=category,
            query_text=query_text,
            sort_by=sort_by,
            sort_dir=sort_dir,
        )
        if user.role in (UserRole.ADMIN, UserRole.AGENT):
            for ticket in items:
                self._maybe_flag_overdue(ticket)
        return items, total

    def update_ticket(self, ticket_id: uuid.UUID, payload: TicketUpdate, user: User) -> Ticket:
        ticket = self.get_ticket(ticket_id, user)
        if user.role == UserRole.CUSTOMER:
            raise ForbiddenError("Customers cannot modify ticket properties")

        if payload.status is not None and payload.status != ticket.status:
            old_status = ticket.status
            ticket.status = payload.status
            if payload.status == TicketStatus.RESOLVED and ticket.resolved_at is None:
                ticket.resolved_at = datetime.now(timezone.utc)
            self.activity.log(
                ticket_id=ticket.id,
                actor_id=user.id,
                action=ActivityAction.STATUS_CHANGED,
                meta={"from": old_status.value, "to": payload.status.value},
            )
            self._notify_customer(
                ticket,
                NotificationType.STATUS_CHANGE,
                "Ticket status updated",
                f'Your ticket "{ticket.subject}" is now {payload.status.value.replace("_", " ").title()}.',
            )
            if payload.status == TicketStatus.RESOLVED:
                self.activity.log(ticket_id=ticket.id, actor_id=user.id, action=ActivityAction.RESOLVED, meta=None)

        if payload.priority is not None and payload.priority != ticket.priority:
            old_priority = ticket.priority
            ticket.priority = payload.priority
            ticket.sla_deadline = compute_sla_deadline(payload.priority, ticket.created_at)
            self.activity.log(
                ticket_id=ticket.id,
                actor_id=user.id,
                action=ActivityAction.PRIORITY_CHANGED,
                meta={"from": old_priority.value, "to": payload.priority.value},
            )

        if payload.category is not None:
            ticket.category = payload.category

        if payload.assigned_agent_id is not None:
            agent = self.users.get_by_id(payload.assigned_agent_id)
            if agent is None or agent.role != UserRole.AGENT:
                raise BadRequestError("Assigned agent must be a valid agent account")
            ticket.assigned_agent_id = agent.id
            self.activity.log(
                ticket_id=ticket.id,
                actor_id=user.id,
                action=ActivityAction.ASSIGNED,
                meta={"agent_id": str(agent.id), "agent_name": agent.full_name},
            )
            self.notifications.notify(
                user_id=agent.id,
                type=NotificationType.TICKET_ASSIGNED,
                title="Ticket assigned to you",
                message=f'You have been assigned to "{ticket.subject}".',
                ticket_id=ticket.id,
            )

        if payload.tag_ids is not None:
            new_tags = self.tickets.list_tags_by_ids(payload.tag_ids)
            old_names = {t.name for t in ticket.tags}
            new_names = {t.name for t in new_tags}
            ticket.tags = new_tags
            for added in new_names - old_names:
                self.activity.log(
                    ticket_id=ticket.id, actor_id=user.id, action=ActivityAction.TAG_ADDED, meta={"tag": added}
                )
            for removed in old_names - new_names:
                self.activity.log(
                    ticket_id=ticket.id, actor_id=user.id, action=ActivityAction.TAG_REMOVED, meta={"tag": removed}
                )

        self.db.commit()
        return self.tickets.get_by_id(ticket.id)

    def _notify_customer(self, ticket: Ticket, type: NotificationType, title: str, message: str) -> None:
        customer = self.customers.get_by_id(ticket.customer_id)
        if customer is not None:
            self.notifications.notify(user_id=customer.user_id, type=type, title=title, message=message, ticket_id=ticket.id)

    def list_messages(self, ticket_id: uuid.UUID, user: User) -> list[TicketMessage]:
        ticket = self.get_ticket(ticket_id, user)
        include_internal = user.role in (UserRole.ADMIN, UserRole.AGENT)
        return self.messages.list_for_ticket(ticket.id, include_internal)

    def add_message(self, ticket_id: uuid.UUID, payload: TicketMessageCreate, user: User) -> TicketMessage:
        ticket = self.get_ticket(ticket_id, user)
        is_internal = payload.is_internal and user.role in (UserRole.ADMIN, UserRole.AGENT)
        if user.role == UserRole.CUSTOMER and payload.is_internal:
            raise ForbiddenError("Customers cannot create internal notes")

        message = self.messages.create(
            TicketMessage(ticket_id=ticket.id, author_id=user.id, body=payload.body, is_internal=is_internal)
        )

        if ticket.first_response_at is None and user.role in (UserRole.ADMIN, UserRole.AGENT) and not is_internal:
            ticket.first_response_at = datetime.now(timezone.utc)

        if is_internal:
            self.activity.log(ticket_id=ticket.id, actor_id=user.id, action=ActivityAction.NOTE_ADDED, meta=None)
        else:
            self.activity.log(ticket_id=ticket.id, actor_id=user.id, action=ActivityAction.REPLY_ADDED, meta=None)
            if user.role == UserRole.CUSTOMER:
                if ticket.assigned_agent_id:
                    self.notifications.notify(
                        user_id=ticket.assigned_agent_id,
                        type=NotificationType.CUSTOMER_REPLY,
                        title="New customer reply",
                        message=f'New reply on "{ticket.subject}".',
                        ticket_id=ticket.id,
                    )
                if ticket.status == TicketStatus.WAITING_CUSTOMER:
                    ticket.status = TicketStatus.IN_PROGRESS
            else:
                self._notify_customer(
                    ticket,
                    NotificationType.AGENT_REPLY,
                    "New reply on your ticket",
                    f'Support replied to "{ticket.subject}".',
                )

        self.db.commit()
        self.db.refresh(message)
        return message
