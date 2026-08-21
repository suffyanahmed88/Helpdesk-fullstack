from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.deps import require_staff
from app.models.user import User
from app.schemas.ticket import ActivityLogPublic
from app.services.activity_service import ActivityService

router = APIRouter(prefix="/activity", tags=["activity"])


@router.get("", response_model=list[ActivityLogPublic])
def list_recent_activity(db: Session = Depends(get_db), user: User = Depends(require_staff)):
    logs = ActivityService(db).list_recent(limit=50)
    return [ActivityLogPublic.model_validate(l) for l in logs]
