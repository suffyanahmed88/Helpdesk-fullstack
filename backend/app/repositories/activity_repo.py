import uuid

from sqlalchemy import select
from sqlalchemy.orm import Session, joinedload

from app.models.activity_log import ActivityLog


class ActivityRepository:
    def __init__(self, db: Session):
        self.db = db

    def create(self, log: ActivityLog) -> ActivityLog:
        self.db.add(log)
        self.db.flush()
        return log

    def list_for_ticket(self, ticket_id: uuid.UUID) -> list[ActivityLog]:
        stmt = (
            select(ActivityLog)
            .options(joinedload(ActivityLog.actor))
            .where(ActivityLog.ticket_id == ticket_id)
            .order_by(ActivityLog.created_at)
        )
        return list(self.db.execute(stmt).scalars())

    def list_recent(self, limit: int = 50) -> list[ActivityLog]:
        stmt = (
            select(ActivityLog)
            .options(joinedload(ActivityLog.actor))
            .order_by(ActivityLog.created_at.desc())
            .limit(limit)
        )
        return list(self.db.execute(stmt).scalars())
