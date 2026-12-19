from fastapi import status
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.exceptions import AppException
from app.core.security import create_access_token, hash_password, verify_password
from app.models.user import Role, RoleName, User
from app.schemas.auth import LoginRequest, RegisterRequest, TokenResponse, UserResponse


def _ensure_role(db: Session, role_name: str) -> Role:
    role = db.scalar(select(Role).where(Role.name == role_name))
    if role is None:
        role = Role(name=role_name, description=f"{role_name.title()} role")
        db.add(role)
        db.flush()
    return role


def to_user_response(user: User) -> UserResponse:
    return UserResponse(
        id=user.id,
        full_name=user.full_name,
        email=user.email,
        phone=user.phone,
        preferred_language=user.preferred_language,
        is_active=user.is_active,
        role=user.role.name,
    )


def register_citizen(db: Session, payload: RegisterRequest) -> TokenResponse:
    existing = db.scalar(select(User).where(User.email == payload.email.lower()))
    if existing is not None:
        raise AppException(
            "An account with this email already exists.",
            status_code=status.HTTP_409_CONFLICT,
            code="EMAIL_ALREADY_EXISTS",
        )

    if payload.phone:
        existing_phone = db.scalar(select(User).where(User.phone == payload.phone))
        if existing_phone is not None:
            raise AppException(
                "An account with this phone number already exists.",
                status_code=status.HTTP_409_CONFLICT,
                code="PHONE_ALREADY_EXISTS",
            )

    citizen_role = _ensure_role(db, RoleName.CITIZEN.value)
    user = User(
        full_name=payload.full_name.strip(),
        email=payload.email.lower(),
        phone=payload.phone,
        password_hash=hash_password(payload.password),
        preferred_language=payload.preferred_language,
        is_active=True,
        role_id=citizen_role.id,
    )
    db.add(user)
    db.commit()
    db.refresh(user)

    token = create_access_token(subject=str(user.id), role=user.role.name)
    return TokenResponse(access_token=token, user=to_user_response(user))


def authenticate_user(db: Session, payload: LoginRequest) -> TokenResponse:
    user = db.scalar(select(User).where(User.email == payload.email.lower()))
    if user is None or not verify_password(payload.password, user.password_hash):
        raise AppException(
            "Invalid email or password.",
            status_code=status.HTTP_401_UNAUTHORIZED,
            code="INVALID_CREDENTIALS",
        )

    if not user.is_active:
        raise AppException(
            "User account is inactive.",
            status_code=status.HTTP_403_FORBIDDEN,
            code="ACCOUNT_INACTIVE",
        )

    token = create_access_token(subject=str(user.id), role=user.role.name)
    return TokenResponse(access_token=token, user=to_user_response(user))


def update_user_role(db: Session, user_id: int, role_name: str) -> UserResponse:
    user = db.get(User, user_id)
    if user is None:
        raise AppException(
            "User not found.",
            status_code=status.HTTP_404_NOT_FOUND,
            code="USER_NOT_FOUND",
        )
    target_role = _ensure_role(db, role_name)
    user.role_id = target_role.id
    db.commit()
    db.refresh(user)
    return to_user_response(user)
