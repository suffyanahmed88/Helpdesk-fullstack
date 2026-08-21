from fastapi import APIRouter, Depends
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.deps import require_staff
from app.models.tag import Tag
from app.models.user import User
from app.schemas.ticket import TagPublic

router = APIRouter(prefix="/tags", tags=["tags"])


@router.get("", response_model=list[TagPublic])
def list_tags(db: Session = Depends(get_db), user: User = Depends(require_staff)):
    tags = db.execute(select(Tag).order_by(Tag.name)).scalars()
    return [TagPublic.model_validate(t) for t in tags]
