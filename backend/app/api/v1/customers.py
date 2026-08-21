import uuid

from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.deps import require_staff
from app.core.exceptions import NotFoundError
from app.models.user import User
from app.repositories.user_repo import CustomerRepository
from app.schemas.user import CustomerDetail, CustomerPublic

router = APIRouter(prefix="/customers", tags=["customers"])


def _to_public(c) -> CustomerPublic:
    return CustomerPublic(
        id=c.id, user_id=c.user_id, full_name=c.user.full_name, email=c.user.email, company=c.company,
        created_at=c.created_at,
    )


@router.get("", response_model=list[CustomerPublic])
def list_customers(db: Session = Depends(get_db), user: User = Depends(require_staff)):
    repo = CustomerRepository(db)
    return [_to_public(c) for c in repo.list_all()]


@router.get("/{customer_id}", response_model=CustomerDetail)
def get_customer(customer_id: uuid.UUID, db: Session = Depends(get_db), user: User = Depends(require_staff)):
    repo = CustomerRepository(db)
    customer = repo.get_by_id(customer_id)
    if customer is None:
        raise NotFoundError("Customer not found")
    total, open_count = repo.ticket_counts(customer_id)
    return CustomerDetail(
        id=customer.id,
        user_id=customer.user_id,
        full_name=customer.user.full_name,
        email=customer.user.email,
        company=customer.company,
        created_at=customer.created_at,
        total_tickets=total,
        open_tickets=open_count,
    )
