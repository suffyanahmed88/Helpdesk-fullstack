import uuid

from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.deps import require_admin, require_staff
from app.core.exceptions import ConflictError, NotFoundError
from app.core.security import hash_password
from app.models.enums import UserRole
from app.models.user import User
from app.repositories.user_repo import UserRepository
from app.schemas.user import AgentCreate, AgentPublic

router = APIRouter(prefix="/agents", tags=["agents"])


@router.get("", response_model=list[AgentPublic])
def list_agents(db: Session = Depends(get_db), user: User = Depends(require_staff)):
    repo = UserRepository(db)
    agents = repo.list_agents()
    return [
        AgentPublic(
            id=a.id, email=a.email, full_name=a.full_name, role=a.role, is_active=a.is_active,
            created_at=a.created_at, open_ticket_count=repo.agent_open_ticket_count(a.id),
        )
        for a in agents
    ]


@router.post("", response_model=AgentPublic, status_code=201)
def create_agent(payload: AgentCreate, db: Session = Depends(get_db), user: User = Depends(require_admin)):
    repo = UserRepository(db)

    if repo.get_by_email(payload.email) is not None:
        raise ConflictError("An account with this email already exists")

    agent = repo.create(
        User(
            email=payload.email,
            hashed_password=hash_password(payload.password),
            full_name=payload.full_name,
            role=UserRole.AGENT,
            is_active=True,
        )
    )
    db.commit()
    db.refresh(agent)
    return AgentPublic(
        id=agent.id, email=agent.email, full_name=agent.full_name, role=agent.role,
        is_active=agent.is_active, created_at=agent.created_at, open_ticket_count=0,
    )


@router.patch("/{agent_id}/deactivate", response_model=AgentPublic)
def deactivate_agent(agent_id: uuid.UUID, db: Session = Depends(get_db), user: User = Depends(require_admin)):
    repo = UserRepository(db)
    agent = repo.get_by_id(agent_id)
    if agent is None or agent.role != UserRole.AGENT:
        raise NotFoundError("Agent not found")
    agent.is_active = not agent.is_active
    db.commit()
    db.refresh(agent)
    return AgentPublic(
        id=agent.id, email=agent.email, full_name=agent.full_name, role=agent.role,
        is_active=agent.is_active, created_at=agent.created_at,
        open_ticket_count=repo.agent_open_ticket_count(agent.id),
    )
