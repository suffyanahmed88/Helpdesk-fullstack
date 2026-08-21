import uuid
from datetime import datetime

from pydantic import BaseModel, ConfigDict, Field

from app.models.enums import TicketCategory, TicketPriority, TicketStatus
from app.schemas.user import CustomerPublic, UserPublic


class TagPublic(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    name: str
    color: str


class TicketCreate(BaseModel):
    subject: str = Field(min_length=1, max_length=255)
    description: str = Field(min_length=1)
    priority: TicketPriority = TicketPriority.MEDIUM
    category: TicketCategory = TicketCategory.GENERAL


class TicketUpdate(BaseModel):
    status: TicketStatus | None = None
    priority: TicketPriority | None = None
    category: TicketCategory | None = None
    assigned_agent_id: uuid.UUID | None = None
    tag_ids: list[uuid.UUID] | None = None


class TicketListItem(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    subject: str
    status: TicketStatus
    priority: TicketPriority
    category: TicketCategory
    customer: CustomerPublic
    assigned_agent: UserPublic | None
    tags: list[TagPublic]
    sla_deadline: datetime
    created_at: datetime
    updated_at: datetime


class TicketDetail(TicketListItem):
    description: str
    resolved_at: datetime | None
    first_response_at: datetime | None


class TicketMessageCreate(BaseModel):
    body: str = Field(min_length=1)
    is_internal: bool = False


class TicketMessagePublic(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    ticket_id: uuid.UUID
    author: UserPublic
    body: str
    is_internal: bool
    created_at: datetime


class ActivityLogPublic(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    ticket_id: uuid.UUID
    actor: UserPublic
    action: str
    meta: dict | None
    created_at: datetime
