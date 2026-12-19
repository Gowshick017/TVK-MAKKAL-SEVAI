from fastapi import APIRouter, Depends, status
from sqlalchemy.orm import Session

from app.api.deps import get_current_user, require_roles
from app.core.rate_limit import enforce_rate_limit
from app.db.session import get_db
from app.models.user import RoleName, User
from app.schemas.auth import (
    LoginRequest,
    RegisterRequest,
    RoleUpdateRequest,
    TokenResponse,
    UserResponse,
)
from app.services.auth_service import (
    authenticate_user,
    register_citizen,
    to_user_response,
    update_user_role,
)

router = APIRouter(prefix="/auth", tags=["auth"])


@router.post("/register", response_model=TokenResponse, status_code=status.HTTP_201_CREATED)
def register(payload: RegisterRequest, db: Session = Depends(get_db)) -> TokenResponse:
    """Register a new citizen account."""
    return register_citizen(db, payload)


@router.post(
    "/login",
    response_model=TokenResponse,
    dependencies=[Depends(enforce_rate_limit("auth_login", max_requests=20, window_seconds=60))],
)
def login(payload: LoginRequest, db: Session = Depends(get_db)) -> TokenResponse:
    """Authenticate with email and password and issue a JWT."""
    return authenticate_user(db, payload)


@router.get("/me", response_model=UserResponse)
def read_current_user(current_user: User = Depends(get_current_user)) -> UserResponse:
    """Return the authenticated user's profile."""
    return to_user_response(current_user)


@router.get("/staff-check")
def staff_check(
    current_user: User = Depends(require_roles(RoleName.STAFF, RoleName.ADMIN)),
) -> dict[str, str]:
    """Verify staff or admin RBAC access."""
    return {"status": "authorized", "role": current_user.role.name}


@router.patch("/users/{user_id}/role", response_model=UserResponse)
def change_user_role(
    user_id: int,
    payload: RoleUpdateRequest,
    _: User = Depends(require_roles(RoleName.ADMIN)),
    db: Session = Depends(get_db),
) -> UserResponse:
    """Update a user's role (Admin only)."""
    return update_user_role(db, user_id, payload.role)
