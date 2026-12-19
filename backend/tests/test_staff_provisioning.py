from fastapi.testclient import TestClient
from sqlalchemy.orm import Session

from app.core.security import decode_token
from app.models.user import RoleName
from scripts.provision_staff import provision_staff_account


def test_provision_staff_idempotent_and_login_jwt_rbac(
    client: TestClient, db_session: Session
) -> None:
    email = "staff.verify@example.com"

    # First run: creates active staff account
    user1, created1 = provision_staff_account(
        db_session,
        email=email,
        full_name="Tiruchengode Staff",
        password="InitialStaffPass123!",
        role_name=RoleName.STAFF.value,
    )
    assert created1 is True
    assert user1.is_active is True
    assert user1.role.name == "staff"

    # Second run: idempotently updates password and keeps active staff role
    user2, created2 = provision_staff_account(
        db_session,
        email=email,
        full_name="Tiruchengode Staff",
        password="UpdatedStaffPass123!",
        role_name=RoleName.STAFF.value,
    )
    assert created2 is False
    assert user2.id == user1.id
    assert user2.is_active is True
    assert user2.role.name == "staff"

    # Invalid password rejected with 401
    bad_login = client.post(
        "/api/v1/auth/login",
        json={"email": email, "password": "WrongPassword!"},
    )
    assert bad_login.status_code == 401
    assert bad_login.json()["error"]["code"] == "INVALID_CREDENTIALS"

    # Valid login issues JWT with staff role and authorizes staff endpoints
    ok_login = client.post(
        "/api/v1/auth/login",
        json={"email": email, "password": "UpdatedStaffPass123!"},
    )
    assert ok_login.status_code == 200
    data = ok_login.json()
    assert data["user"]["role"] == "staff"

    claims = decode_token(data["access_token"])
    assert claims["sub"] == str(user2.id)
    assert claims["role"] == "staff"

    headers = {"Authorization": f"Bearer {data['access_token']}"}
    assert client.get("/api/v1/auth/staff-check", headers=headers).status_code == 200
    assert client.get("/api/v1/staff/tickets", headers=headers).status_code == 200
