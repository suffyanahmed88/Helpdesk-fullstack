import math
import uuid

from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.deps import get_current_user
from app.models.user import User
from app.schemas.common import PaginatedResponse
from app.schemas.notification import NotificationPublic, UnreadCountResponse
from app.services.notification_service import NotificationService

router = APIRouter(prefix="/notifications", tags=["notifications"])


@router.get("", response_model=PaginatedResponse[NotificationPublic])
def list_notifications(
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
):
    items, total = NotificationService(db).list_for_user(user.id, page, page_size)
    return PaginatedResponse(
        items=[NotificationPublic.model_validate(n) for n in items],
        total=total,
        page=page,
        page_size=page_size,
        pages=max(1, math.ceil(total / page_size)),
    )


@router.get("/unread-count", response_model=UnreadCountResponse)
def unread_count(db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    return UnreadCountResponse(unread_count=NotificationService(db).unread_count(user.id))


@router.patch("/{notification_id}/read", response_model=NotificationPublic)
def mark_read(notification_id: uuid.UUID, db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    notification = NotificationService(db).mark_read(user.id, notification_id)
    return NotificationPublic.model_validate(notification)
