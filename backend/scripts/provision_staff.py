"""Secure, idempotent staff/admin provisioning CLI for TVK Makkal Sevai."""

import argparse
import getpass
import sys
from pathlib import Path

BACKEND_DIR = Path(__file__).resolve().parents[1]
if str(BACKEND_DIR) not in sys.path:
    sys.path.insert(0, str(BACKEND_DIR))

from sqlalchemy import select  # noqa: E402
from sqlalchemy.orm import Session  # noqa: E402

from app.core.security import hash_password  # noqa: E402
from app.db.session import SessionLocal  # noqa: E402
from app.models.user import Role, RoleName, User  # noqa: E402


def provision_staff_account(
    db: Session,
    *,
    email: str,
    full_name: str,
    password: str,
    role_name: str = RoleName.STAFF.value,
    preferred_language: str = "ta",
) -> tuple[User, bool]:
    """Idempotently create or update a staff/admin user with active status."""
    if len(password) < 8:
        raise ValueError("Password must be at least 8 characters long.")
    if role_name not in (RoleName.STAFF.value, RoleName.ADMIN.value):
        raise ValueError(f"Unsupported role for provisioning: {role_name}")

    normalized_email = email.strip().lower()
    role = db.scalar(select(Role).where(Role.name == role_name))
    if role is None:
        role = Role(name=role_name, description=f"{role_name.title()} role")
        db.add(role)
        db.flush()

    user = db.scalar(select(User).where(User.email == normalized_email))
    created = user is None
    if user is None:
        user = User(
            full_name=full_name.strip(),
            email=normalized_email,
            password_hash=hash_password(password),
            preferred_language=preferred_language,
            is_active=True,
            role_id=role.id,
        )
        db.add(user)
    else:
        user.full_name = full_name.strip() or user.full_name
        user.password_hash = hash_password(password)
        user.role_id = role.id
        user.is_active = True

    db.commit()
    db.refresh(user)
    return user, created


def main() -> int:
    parser = argparse.ArgumentParser(
        description="Provision or update an active staff/admin account."
    )
    parser.add_argument("--email", required=True, help="Staff email address")
    parser.add_argument("--name", default="Constituency Staff", help="Full name")
    parser.add_argument(
        "--role",
        default=RoleName.STAFF.value,
        choices=[RoleName.STAFF.value, RoleName.ADMIN.value],
        help="Role to assign (default: staff)",
    )
    args = parser.parse_args()

    password = getpass.getpass("Enter password (min 8 chars): ")
    confirm = getpass.getpass("Confirm password: ")
    if password != confirm:
        print("Error: Passwords do not match.", file=sys.stderr)
        return 1

    with SessionLocal() as db:
        try:
            user, created = provision_staff_account(
                db,
                email=args.email,
                full_name=args.name,
                password=password,
                role_name=args.role,
            )
        except ValueError as exc:
            print(f"Error: {exc}", file=sys.stderr)
            return 1

    action = "Created" if created else "Updated"
    print(
        f"{action} active {user.role.name} account: {user.email} (id={user.id})"
    )
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
