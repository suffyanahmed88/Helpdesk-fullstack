import math
import uuid

from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.deps import get_current_user
from app.models.enums import TicketCategory, TicketPriority, TicketStatus
from app.models.user import User
from app.schemas.common import PaginatedResponse
from app.schemas.ticket import (
    ActivityLogPublic,
    TicketCreate,
    TicketDetail,
    TicketListItem,
    TicketMessageCreate,
    TicketMessagePublic,
    TicketUpdate,
)
from app.services.activity_service import ActivityService
from app.services.ticket_service import TicketService

router = APIRouter(prefix="/tickets", tags=["tickets"])


@router.get("", response_model=PaginatedResponse[TicketListItem])
def list_tickets(
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    status: TicketStatus | None = None,
    priority: TicketPriority | None = None,
    category: TicketCategory | None = None,
    assigned_agent_id: uuid.UUID | None = None,
    customer_id: uuid.UUID | None = None,
    q: str | None = None,
    sort_by: str = Query("created_at"),
    sort_dir: str = Query("desc"),
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
):
    items, total = TicketService(db).list_tickets(
        user,
        page=page,
        page_size=page_size,
        status=status,
        priority=priority,
        category=category,
        assigned_agent_id=assigned_agent_id,
        customer_id_filter=customer_id,
        query_text=q,
        sort_by=sort_by,
        sort_dir=sort_dir,
    )
    return PaginatedResponse(
        items=[TicketListItem.model_validate(t) for t in items],
        total=total,
        page=page,
        page_size=page_size,
        pages=max(1, math.ceil(total / page_size)),
    )


@router.post("", response_model=TicketDetail, status_code=201)
def create_ticket(payload: TicketCreate, db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    ticket = TicketService(db).create_ticket(payload, user)
    return TicketDetail.model_validate(ticket)


@router.get("/{ticket_id}", response_model=TicketDetail)
def get_ticket(ticket_id: uuid.UUID, db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    ticket = TicketService(db).get_ticket(ticket_id, user)
    return TicketDetail.model_validate(ticket)


@router.patch("/{ticket_id}", response_model=TicketDetail)
def update_ticket(
    ticket_id: uuid.UUID,
    payload: TicketUpdate,
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
):
    ticket = TicketService(db).update_ticket(ticket_id, payload, user)
    return TicketDetail.model_validate(ticket)


@router.get("/{ticket_id}/messages", response_model=list[TicketMessagePublic])
def list_messages(ticket_id: uuid.UUID, db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    messages = TicketService(db).list_messages(ticket_id, user)
    return [TicketMessagePublic.model_validate(m) for m in messages]


@router.post("/{ticket_id}/messages", response_model=TicketMessagePublic, status_code=201)
def add_message(
    ticket_id: uuid.UUID,
    payload: TicketMessageCreate,
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
):
    message = TicketService(db).add_message(ticket_id, payload, user)
    return TicketMessagePublic.model_validate(message)


@router.get("/{ticket_id}/activity", response_model=list[ActivityLogPublic])
def list_ticket_activity(ticket_id: uuid.UUID, db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    TicketService(db).get_ticket(ticket_id, user)
    logs = ActivityService(db).list_for_ticket(ticket_id)
    return [ActivityLogPublic.model_validate(l) for l in logs]
