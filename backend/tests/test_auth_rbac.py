from fastapi.testclient import TestClient
from sqlalchemy.orm import Session

from app.core.security import hash_password
from app.models.user import Role, RoleName, User


def _seed_user(db: Session, email: str, password: str, role_name: str) -> User:
    role = db.query(Role).filter(Role.name == role_name).first()
    if role is None:
        role = Role(name=role_name, description=f"{role_name} role")
        db.add(role)
        db.flush()
    user = User(
        full_name=f"Test {role_name.title()}",
        email=email,
        password_hash=hash_password(password),
        preferred_language="ta",
        is_active=True,
        role_id=role.id,
    )
    db.add(user)
    db.commit()
    db.refresh(user)
    return user


def test_register_login_and_me(client: TestClient) -> None:
    reg_res = client.post(
        "/api/v1/auth/register",
        json={
            "full_name": "Arun Kumar",
            "email": "arun@example.com",
            "phone": "+919876543210",
            "password": "StrongPassword123!",
            "preferred_language": "ta",
        },
    )
    assert reg_res.status_code == 201
    reg_data = reg_res.json()
    assert reg_data["user"]["role"] == "citizen"
    token = reg_data["access_token"]

    me_res = client.get(
        "/api/v1/auth/me",
        headers={"Authorization": f"Bearer {token}"},
    )
    assert me_res.status_code == 200
    assert me_res.json()["email"] == "arun@example.com"

    login_res = client.post(
        "/api/v1/auth/login",
        json={"email": "arun@example.com", "password": "StrongPassword123!"},
    )
    assert login_res.status_code == 200
    assert "access_token" in login_res.json()


def test_rbac_enforcement(client: TestClient, db_session: Session) -> None:
    citizen = _seed_user(db_session, "citizen@example.com", "Pass12345!", RoleName.CITIZEN.value)
    staff = _seed_user(db_session, "staff@example.com", "Pass12345!", RoleName.STAFF.value)
    admin = _seed_user(db_session, "admin@example.com", "Pass12345!", RoleName.ADMIN.value)

    citizen_token = client.post(
        "/api/v1/auth/login",
        json={"email": citizen.email, "password": "Pass12345!"},
    ).json()["access_token"]
    staff_token = client.post(
        "/api/v1/auth/login",
        json={"email": staff.email, "password": "Pass12345!"},
    ).json()["access_token"]
    admin_token = client.post(
        "/api/v1/auth/login",
        json={"email": admin.email, "password": "Pass12345!"},
    ).json()["access_token"]

    assert (
        client.get(
            "/api/v1/auth/staff-check",
            headers={"Authorization": f"Bearer {citizen_token}"},
        ).status_code
        == 403
    )
    assert (
        client.get(
            "/api/v1/auth/staff-check",
            headers={"Authorization": f"Bearer {staff_token}"},
        ).status_code
        == 200
    )
    assert (
        client.patch(
            f"/api/v1/auth/users/{citizen.id}/role",
            json={"role": "staff"},
            headers={"Authorization": f"Bearer {staff_token}"},
        ).status_code
        == 403
    )
    promote_res = client.patch(
        f"/api/v1/auth/users/{citizen.id}/role",
        json={"role": "staff"},
        headers={"Authorization": f"Bearer {admin_token}"},
    )
    assert promote_res.status_code == 200
    assert promote_res.json()["role"] == "staff"
