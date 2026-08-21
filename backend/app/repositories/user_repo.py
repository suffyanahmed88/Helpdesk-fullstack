import uuid

from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.models.enums import TicketStatus, UserRole
from app.models.ticket import Ticket
from app.models.user import Customer, User


class UserRepository:
    def __init__(self, db: Session):
        self.db = db

    def get_by_id(self, user_id: uuid.UUID) -> User | None:
        return self.db.get(User, user_id)

    def get_by_email(self, email: str) -> User | None:
        return self.db.execute(select(User).where(User.email == email)).scalar_one_or_none()

    def create(self, user: User) -> User:
        self.db.add(user)
        self.db.flush()
        return user

    def list_agents(self) -> list[User]:
        return list(
            self.db.execute(select(User).where(User.role == UserRole.AGENT).order_by(User.full_name)).scalars()
        )

    def agent_open_ticket_count(self, agent_id: uuid.UUID) -> int:
        return self.db.execute(
            select(func.count(Ticket.id)).where(
                Ticket.assigned_agent_id == agent_id,
                Ticket.status.notin_([TicketStatus.RESOLVED, TicketStatus.CLOSED]),
            )
        ).scalar_one()


class CustomerRepository:
    def __init__(self, db: Session):
        self.db = db

    def get_by_id(self, customer_id: uuid.UUID) -> Customer | None:
        return self.db.get(Customer, customer_id)

    def get_by_user_id(self, user_id: uuid.UUID) -> Customer | None:
        return self.db.execute(select(Customer).where(Customer.user_id == user_id)).scalar_one_or_none()

    def create(self, customer: Customer) -> Customer:
        self.db.add(customer)
        self.db.flush()
        return customer

    def list_all(self) -> list[Customer]:
        return list(self.db.execute(select(Customer).order_by(Customer.created_at.desc())).scalars())

    def ticket_counts(self, customer_id: uuid.UUID) -> tuple[int, int]:
        total = self.db.execute(
            select(func.count(Ticket.id)).where(Ticket.customer_id == customer_id)
        ).scalar_one()
        open_count = self.db.execute(
            select(func.count(Ticket.id)).where(
                Ticket.customer_id == customer_id,
                Ticket.status.notin_([TicketStatus.RESOLVED, TicketStatus.CLOSED]),
            )
        ).scalar_one()
        return total, open_count
