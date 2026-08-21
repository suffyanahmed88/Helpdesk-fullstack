import uuid

from sqlalchemy import select
from sqlalchemy.orm import Session, joinedload

from app.models.ticket_message import TicketMessage


class MessageRepository:
    def __init__(self, db: Session):
        self.db = db

    def list_for_ticket(self, ticket_id: uuid.UUID, include_internal: bool) -> list[TicketMessage]:
        stmt = (
            select(TicketMessage)
            .options(joinedload(TicketMessage.author))
            .where(TicketMessage.ticket_id == ticket_id)
        )
        if not include_internal:
            stmt = stmt.where(TicketMessage.is_internal.is_(False))
        stmt = stmt.order_by(TicketMessage.created_at)
        return list(self.db.execute(stmt).scalars())

    def create(self, message: TicketMessage) -> TicketMessage:
        self.db.add(message)
        self.db.flush()
        return message
