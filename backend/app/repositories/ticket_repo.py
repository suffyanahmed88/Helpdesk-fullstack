import uuid
from datetime import datetime

from sqlalchemy import Select, or_, select
from sqlalchemy.orm import Session, joinedload, selectinload

from app.models.enums import TicketCategory, TicketPriority, TicketStatus
from app.models.tag import Tag
from app.models.ticket import Ticket
from app.models.user import Customer


class TicketRepository:
    def __init__(self, db: Session):
        self.db = db

    def _base_query(self) -> Select:
        return select(Ticket).options(
            joinedload(Ticket.customer).joinedload(Customer.user),
            joinedload(Ticket.assigned_agent),
            selectinload(Ticket.tags),
        )

    def get_by_id(self, ticket_id: uuid.UUID) -> Ticket | None:
        return self.db.execute(self._base_query().where(Ticket.id == ticket_id)).unique().scalar_one_or_none()

    def create(self, ticket: Ticket) -> Ticket:
        self.db.add(ticket)
        self.db.flush()
        return ticket

    def list_tags_by_ids(self, tag_ids: list[uuid.UUID]) -> list[Tag]:
        if not tag_ids:
            return []
        return list(self.db.execute(select(Tag).where(Tag.id.in_(tag_ids))).scalars())

    def get_or_create_tag(self, name: str) -> Tag:
        tag = self.db.execute(select(Tag).where(Tag.name == name)).scalar_one_or_none()
        if tag is None:
            tag = Tag(name=name)
            self.db.add(tag)
            self.db.flush()
        return tag

    def search_paginated(
        self,
        *,
        page: int,
        page_size: int,
        customer_id: uuid.UUID | None = None,
        assigned_agent_id: uuid.UUID | None = None,
        status: TicketStatus | None = None,
        priority: TicketPriority | None = None,
        category: TicketCategory | None = None,
        query_text: str | None = None,
        sort_by: str = "created_at",
        sort_dir: str = "desc",
    ) -> tuple[list[Ticket], int]:
        stmt = self._base_query()

        if customer_id is not None:
            stmt = stmt.where(Ticket.customer_id == customer_id)
        if assigned_agent_id is not None:
            stmt = stmt.where(Ticket.assigned_agent_id == assigned_agent_id)
        if status is not None:
            stmt = stmt.where(Ticket.status == status)
        if priority is not None:
            stmt = stmt.where(Ticket.priority == priority)
        if category is not None:
            stmt = stmt.where(Ticket.category == category)
        if query_text:
            like = f"%{query_text}%"
            stmt = stmt.where(or_(Ticket.subject.ilike(like), Ticket.description.ilike(like)))

        sort_column = {
            "created_at": Ticket.created_at,
            "updated_at": Ticket.updated_at,
            "priority": Ticket.priority,
            "status": Ticket.status,
            "sla_deadline": Ticket.sla_deadline,
        }.get(sort_by, Ticket.created_at)
        stmt = stmt.order_by(sort_column.desc() if sort_dir == "desc" else sort_column.asc())

        total = len(self.db.execute(stmt).unique().all())
        stmt = stmt.offset((page - 1) * page_size).limit(page_size)
        items = list(self.db.execute(stmt).unique().scalars())
        return items, total

    def search_text(self, query_text: str, limit: int = 5) -> list[Ticket]:
        like = f"%{query_text}%"
        stmt = self._base_query().where(or_(Ticket.subject.ilike(like), Ticket.description.ilike(like))).limit(limit)
        return list(self.db.execute(stmt).unique().scalars())

    def all_for_analytics(self, since: datetime | None = None) -> list[Ticket]:
        stmt = select(Ticket)
        if since is not None:
            stmt = stmt.where(Ticket.created_at >= since)
        return list(self.db.execute(stmt).scalars())
