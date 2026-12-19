from pathlib import Path

from fastapi.testclient import TestClient
from sqlalchemy.orm import Session

from app.core.config import get_settings
from app.core.security import hash_password
from app.db.seed import seed_baseline_data
from app.models.user import Role, RoleName, User


def _seed_staff_admin(db: Session) -> tuple[User, User]:
    seed_baseline_data(db)
    staff_role = db.query(Role).filter(Role.name == RoleName.STAFF.value).first()
    admin_role = db.query(Role).filter(Role.name == RoleName.ADMIN.value).first()

    staff = User(
        full_name="Ward Coordinator",
        email="staff.tcg@example.com",
        password_hash=hash_password("StaffPass123!"),
        preferred_language="ta",
        is_active=True,
        role_id=staff_role.id,
    )
    admin = User(
        full_name="Constituency Admin",
        email="admin.tcg@example.com",
        password_hash=hash_password("AdminPass123!"),
        preferred_language="ta",
        is_active=True,
        role_id=admin_role.id,
    )
    db.add_all([staff, admin])
    db.commit()
    db.refresh(staff)
    db.refresh(admin)
    return staff, admin


def test_locations_and_categories(client: TestClient, db_session: Session) -> None:
    seed_baseline_data(db_session)

    wards_res = client.get("/api/v1/locations/wards")
    assert wards_res.status_code == 200
    assert len(wards_res.json()) == 33

    needs_res = client.get("/api/v1/locations/categories?request_type=need")
    assert needs_res.status_code == 200
    assert len(needs_res.json()) == 11
    assert needs_res.json()[0]["sub_types"]

    complaints_res = client.get("/api/v1/locations/categories?request_type=complaint")
    assert complaints_res.status_code == 200
    assert len(complaints_res.json()) == 12


def test_voice_process_honest_failure_fallback(client: TestClient, tmp_path) -> None:
    settings = get_settings()
    settings.PRIVATE_UPLOAD_DIR = str(tmp_path / "private_uploads")
    res = client.post(
        "/api/v1/voice/process",
        data={"language_hint": "auto"},
        files={"audio": ("sample.webm", b"not-real-opus-audio", "audio/webm")},
    )
    assert res.status_code == 200
    data = res.json()
    assert data["stored_audio_filename"].endswith(".webm")
    assert data["ai_status"] == "failed"
    assert data["transcript"] is None
    assert data["classification"] is None
    assert data["error"]


def test_need_complaint_voice_tracking_and_staff_admin(
    client: TestClient, db_session: Session, tmp_path: Path
) -> None:
    settings = get_settings()
    settings.PRIVATE_UPLOAD_DIR = str(tmp_path / "private_uploads")
    staff, admin = _seed_staff_admin(db_session)

    need_cat_id = client.get("/api/v1/locations/categories?request_type=need").json()[0]["id"]
    ward_id = client.get("/api/v1/locations/wards").json()[0]["id"]

    # 1. Submit Need
    need_res = client.post(
        "/api/v1/tickets",
        data={
            "request_type": "need",
            "citizen_name": "Karthik S",
            "citizen_mobile": "9876543210",
            "citizen_address": "12 Gandhi Nagar",
            "category_id": str(need_cat_id),
            "sub_type": "ration_card_support",
            "title": "Ration card address update",
            "description": "Need assistance updating family ration card address.",
            "language": "ta",
            "ward_id": str(ward_id),
            "manual_street_name": "Gandhi Nagar Main Road",
        },
    )
    assert need_res.status_code == 201
    need_ticket = need_res.json()
    assert need_ticket["ticket_number"].startswith("TVK-TCG-")
    assert need_ticket["requires_location_review"] is True

    # 2. Submit Complaint with private attachment
    comp_cat_id = client.get("/api/v1/locations/categories?request_type=complaint").json()[0]["id"]
    comp_res = client.post(
        "/api/v1/tickets",
        data={
            "request_type": "complaint",
            "citizen_name": "Meena R",
            "citizen_mobile": "9123456789",
            "category_id": str(comp_cat_id),
            "title": "Road damaged near bus stand",
            "description": "Large potholes causing two-wheeler accidents.",
            "language": "en",
            "ward_id": str(ward_id),
            "latitude": "11.3792",
            "longitude": "77.8943",
        },
        files=[("files", ("pothole.jpg", b"fake-jpeg-bytes", "image/jpeg"))],
    )
    assert comp_res.status_code == 201
    comp_ticket = comp_res.json()
    assert comp_ticket["ticket_number"] != need_ticket["ticket_number"]

    # 3. Track with wrong mobile -> 403; valid last 4 digits -> 200
    bad_track = client.get(
        f"/api/v1/tickets/track?ticket_number={comp_ticket['ticket_number']}&mobile=0000"
    )
    assert bad_track.status_code == 403

    ok_track = client.get(
        f"/api/v1/tickets/track?ticket_number={comp_ticket['ticket_number']}&mobile=6789"
    )
    assert ok_track.status_code == 200
    assert ok_track.json()["status"] == "submitted"

    # 4. Admin login, assign, invite staff, and view summary report
    admin_token = client.post(
        "/api/v1/auth/login",
        json={"email": admin.email, "password": "AdminPass123!"},
    ).json()["access_token"]
    admin_headers = {"Authorization": f"Bearer {admin_token}"}

    assign_res = client.patch(
        f"/api/v1/admin/tickets/{comp_ticket['id']}/assign",
        json={"assigned_staff_id": staff.id, "priority": "high"},
        headers=admin_headers,
    )
    assert assign_res.status_code == 200
    assert assign_res.json()["assigned_staff_id"] == staff.id
    assert len(assign_res.json()["attachments"]) == 1
    att_id = assign_res.json()["attachments"][0]["id"]

    # 5. Staff login, update status (internal + public), download private attachment
    staff_token = client.post(
        "/api/v1/auth/login",
        json={"email": staff.email, "password": "StaffPass123!"},
    ).json()["access_token"]
    staff_headers = {"Authorization": f"Bearer {staff_token}"}

    assert (
        client.get(f"/api/v1/tickets/{comp_ticket['id']}/attachments/{att_id}").status_code
        == 401
    )
    att_dl = client.get(
        f"/api/v1/tickets/{comp_ticket['id']}/attachments/{att_id}",
        headers=staff_headers,
    )
    assert att_dl.status_code == 200
    assert att_dl.content == b"fake-jpeg-bytes"

    client.patch(
        f"/api/v1/staff/tickets/{comp_ticket['id']}/status",
        json={"status": "in_progress", "remarks": "Internal inspection note", "is_internal": True},
        headers=staff_headers,
    )
    client.patch(
        f"/api/v1/staff/tickets/{comp_ticket['id']}/status",
        json={
            "status": "resolved",
            "remarks": "Road patched and verified.",
            "is_internal": False,
            "resolution_notes": "Completed by municipal engineering team.",
        },
        headers=staff_headers,
    )

    # Public tracking must NOT expose internal note
    tracked_after = client.get(
        f"/api/v1/tickets/track?ticket_number={comp_ticket['ticket_number']}&mobile=9123456789"
    ).json()
    assert tracked_after["status"] == "resolved"
    assert all(not item["is_internal"] for item in tracked_after["timeline"])
    assert all("Internal inspection note" not in (item["remarks"] or "") for item in tracked_after["timeline"])

    # Admin summary & audit logs
    report = client.get("/api/v1/admin/reports/summary", headers=admin_headers).json()
    assert report["total_tickets"] == 2
    logs = client.get("/api/v1/admin/audit-logs", headers=admin_headers).json()
    assert len(logs) >= 3
