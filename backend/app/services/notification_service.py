import uuid

from sqlalchemy.orm import Session

from app.core.exceptions import NotFoundError
from app.models.enums import NotificationType
from app.models.notification import Notification
from app.repositories.notification_repo import NotificationRepository


class NotificationService:
    def __init__(self, db: Session):
        self.db = db
        self.repo = NotificationRepository(db)

    def notify(
        self,
        *,
        user_id: uuid.UUID,
        type: NotificationType,
        title: str,
        message: str,
        ticket_id: uuid.UUID | None = None,
    ) -> Notification:
        return self.repo.create(
            Notification(user_id=user_id, type=type, title=title, message=message, ticket_id=ticket_id)
        )

    def list_for_user(self, user_id: uuid.UUID, page: int, page_size: int):
        return self.repo.list_for_user(user_id, page, page_size)

    def unread_count(self, user_id: uuid.UUID) -> int:
        return self.repo.unread_count(user_id)

    def mark_read(self, user_id: uuid.UUID, notification_id: uuid.UUID) -> Notification:
        notification = self.repo.get_by_id(notification_id)
        if notification is None or notification.user_id != user_id:
            raise NotFoundError("Notification not found")
        notification.is_read = True
        self.db.commit()
        self.db.refresh(notification)
        return notification
