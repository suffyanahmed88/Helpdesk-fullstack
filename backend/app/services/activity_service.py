import uuid

from sqlalchemy.orm import Session

from app.models.activity_log import ActivityLog
from app.models.enums import ActivityAction
from app.repositories.activity_repo import ActivityRepository


class ActivityService:
    def __init__(self, db: Session):
        self.db = db
        self.repo = ActivityRepository(db)

    def log(
        self, *, ticket_id: uuid.UUID, actor_id: uuid.UUID, action: ActivityAction, meta: dict | None = None
    ) -> ActivityLog:
        return self.repo.create(ActivityLog(ticket_id=ticket_id, actor_id=actor_id, action=action, meta=meta))

    def list_for_ticket(self, ticket_id: uuid.UUID) -> list[ActivityLog]:
        return self.repo.list_for_ticket(ticket_id)

    def list_recent(self, limit: int = 50) -> list[ActivityLog]:
        return self.repo.list_recent(limit)
