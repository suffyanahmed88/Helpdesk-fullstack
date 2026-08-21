from sqlalchemy.orm import Session

from app.core.exceptions import ConflictError, UnauthorizedError
from app.core.security import create_access_token, hash_password, verify_password
from app.models.enums import UserRole
from app.models.user import Customer, User
from app.repositories.user_repo import CustomerRepository, UserRepository
from app.schemas.auth import LoginRequest, RegisterRequest, TokenResponse
from app.schemas.user import UserPublic


class AuthService:
    def __init__(self, db: Session):
        self.db = db
        self.users = UserRepository(db)
        self.customers = CustomerRepository(db)

    def register(self, payload: RegisterRequest) -> TokenResponse:
        if self.users.get_by_email(payload.email) is not None:
            raise ConflictError("An account with this email already exists")

        user = self.users.create(
            User(
                email=payload.email,
                hashed_password=hash_password(payload.password),
                full_name=payload.full_name,
                role=UserRole.CUSTOMER,
                is_active=True,
            )
        )
        self.customers.create(Customer(user_id=user.id, company=payload.company))
        self.db.commit()
        self.db.refresh(user)

        token = create_access_token(user.id, user.role.value)
        return TokenResponse(access_token=token, user=UserPublic.model_validate(user))

    def login(self, payload: LoginRequest) -> TokenResponse:
        user = self.users.get_by_email(payload.email)
        if user is None or not verify_password(payload.password, user.hashed_password):
            raise UnauthorizedError("Invalid email or password")
        if not user.is_active:
            raise UnauthorizedError("This account has been deactivated")

        token = create_access_token(user.id, user.role.value)
        return TokenResponse(access_token=token, user=UserPublic.model_validate(user))
