import os
import re
import uuid
from datetime import date, datetime, timezone
from pathlib import Path
from typing import Any

from fastapi import UploadFile, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.config import get_settings
from app.core.exceptions import AppException
from app.models.geography import Constituency, Street, Village, Ward
from app.models.grievance import (
    AuditLog,
    Category,
    Complaint,
    ComplaintAttachment,
    ComplaintStatus,
    ComplaintStatusHistory,
    TicketSequence,
)
from app.models.user import User

ALLOWED_MIME_PREFIXES = ("image/", "video/", "audio/", "application/pdf")


def normalize_mobile(mobile: str) -> str:
    digits = re.sub(r"\D", "", mobile or "")
    return digits[-10:] if len(digits) >= 10 else digits


def generate_ticket_number(db: Session) -> str:
    """Atomically generate a unique TVK-TCG-YEAR-SEQUENCE ticket number."""
    year = datetime.now(timezone.utc).year
    stmt = select(TicketSequence).where(TicketSequence.year == year)
    if db.bind and db.bind.dialect.name != "sqlite":
        stmt = stmt.with_for_update()

    seq = db.scalar(stmt)
    if seq is None:
        seq = TicketSequence(year=year, last_sequence=1)
        db.add(seq)
        db.flush()
    else:
        seq.last_sequence += 1
        db.flush()

    return f"TVK-TCG-{year}-{seq.last_sequence:06d}"


def record_audit_log(
    db: Session,
    *,
    actor_id: int | None,
    action: str,
    entity_type: str,
    entity_id: str,
    details: dict[str, Any] | None = None,
    ip_address: str | None = None,
) -> None:
    db.add(
        AuditLog(
            actor_id=actor_id,
            action=action,
            entity_type=entity_type,
            entity_id=entity_id,
            details=details,
            ip_address=ip_address,
        )
    )


def _classify_attachment(content_type: str) -> str:
    if content_type.startswith("image/"):
        return "photo"
    if content_type.startswith("video/"):
        return "video"
    if content_type.startswith("audio/"):
        return "audio"
    return "document"


async def save_private_attachments(
    db: Session,
    complaint: Complaint,
    files: list[UploadFile],
    uploaded_by_id: int | None,
) -> None:
    if not files:
        return

    settings = get_settings()
    upload_dir = Path(settings.PRIVATE_UPLOAD_DIR)
    upload_dir.mkdir(parents=True, exist_ok=True)
    max_bytes = settings.MAX_UPLOAD_SIZE_MB * 1024 * 1024

    for upload in files:
        if not upload.filename:
            continue
        content_type = (upload.content_type or "application/octet-stream").lower()
        if not content_type.startswith(ALLOWED_MIME_PREFIXES):
            raise AppException(
                f"Unsupported file type: {content_type}",
                status_code=status.HTTP_400_BAD_REQUEST,
                code="UNSUPPORTED_FILE_TYPE",
            )

        data = await upload.read()
        if len(data) == 0:
            continue
        if len(data) > max_bytes:
            raise AppException(
                f"File {upload.filename} exceeds {settings.MAX_UPLOAD_SIZE_MB} MB limit.",
                status_code=status.HTTP_413_REQUEST_ENTITY_TOO_LARGE,
                code="FILE_TOO_LARGE",
            )

        ext = Path(upload.filename).suffix[:16]
        stored_name = f"{uuid.uuid4().hex}{ext}"
        target_path = upload_dir / stored_name
        with open(target_path, "wb") as out_file:
            out_file.write(data)

        db.add(
            ComplaintAttachment(
                complaint_id=complaint.id,
                uploaded_by_id=uploaded_by_id,
                attachment_kind=_classify_attachment(content_type),
                original_filename=os.path.basename(upload.filename)[:255],
                stored_filename=stored_name,
                content_type=content_type[:120],
                size_bytes=len(data),
            )
        )


def verify_and_create_ticket(
    db: Session,
    *,
    request_type: str,
    citizen_name: str | None,
    citizen_mobile: str | None,
    citizen_address: str | None,
    category_id: int,
    sub_type: str | None,
    title: str,
    description: str,
    language: str,
    local_body_id: int | None,
    ward_id: int | None,
    village_id: int | None,
    street_id: int | None,
    manual_street_name: str | None,
    area_locality: str | None = None,
    latitude: float | None = None,
    longitude: float | None = None,
    gps_accuracy_m: float | None = None,
    priority: str = "normal",
    need_type: str | None = None,
    required_assistance: str | None = None,
    incident_date: date | None = None,
    department_against: str | None = None,
    previous_complaint_number: str | None = None,
    voice_transcript: str | None = None,
    ai_transcript: str | None = None,
    ai_detected_language: str | None = None,
    ai_classification: dict[str, Any] | None = None,
    ai_status: str | None = None,
    consent_confirmed: bool = False,
    current_user: User | None = None,
) -> Complaint:
    constituency = db.scalar(select(Constituency).where(Constituency.code == "AC-096"))
    if constituency is None:
        raise AppException(
            "Constituency AC-096 is not initialized.",
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            code="CONSTITUENCY_MISSING",
        )

    category = db.get(Category, category_id)
    if category is None or not category.is_active:
        raise AppException(
            "Selected category is invalid or inactive.",
            status_code=status.HTTP_400_BAD_REQUEST,
            code="INVALID_CATEGORY",
        )

    if ward_id is not None and db.get(Ward, ward_id) is None:
        raise AppException("Invalid ward selected.", status_code=400, code="INVALID_WARD")
    if village_id is not None and db.get(Village, village_id) is None:
        raise AppException("Invalid village selected.", status_code=400, code="INVALID_VILLAGE")
    if street_id is not None and db.get(Street, street_id) is None:
        raise AppException("Invalid street selected.", status_code=400, code="INVALID_STREET")

    normalized_mobile = normalize_mobile(citizen_mobile or "")
    effective_name = (citizen_name or "").strip()

    if request_type != "voice":
        if not effective_name:
            raise AppException(
                "Full name is required.",
                status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
                code="INVALID_NAME",
            )
        if len(normalized_mobile) < 8:
            raise AppException(
                "Please provide a valid mobile number.",
                status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
                code="INVALID_MOBILE",
            )
    else:
        if not effective_name:
            effective_name = "Voice Reporter"
        if citizen_mobile and len(normalized_mobile) < 8:
            raise AppException(
                "Please provide a valid mobile number.",
                status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
                code="INVALID_MOBILE",
            )

    requires_location_review = bool(
        (manual_street_name and not street_id)
        or (ward_id is None and village_id is None and (latitude is None or longitude is None))
    )

    priority_map = {
        "low": "low",
        "medium": "normal",
        "normal": "normal",
        "high": "high",
        "emergency": "urgent",
        "urgent": "urgent",
    }
    normalized_priority = priority_map.get((priority or "normal").lower(), "normal")

    ticket_number = generate_ticket_number(db)
    complaint = Complaint(
        ticket_number=ticket_number,
        request_type=request_type,
        citizen_id=current_user.id if current_user else None,
        citizen_name=effective_name,
        citizen_mobile=normalized_mobile,
        citizen_address=citizen_address.strip() if citizen_address else None,
        category_id=category.id,
        sub_type=sub_type,
        constituency_id=constituency.id,
        local_body_id=local_body_id,
        ward_id=ward_id,
        village_id=village_id,
        street_id=street_id,
        manual_street_name=manual_street_name.strip() if manual_street_name else None,
        area_locality=area_locality.strip() if area_locality else None,
        latitude=latitude,
        longitude=longitude,
        gps_accuracy_m=gps_accuracy_m,
        requires_location_review=requires_location_review,
        need_type=need_type.strip() if need_type else None,
        required_assistance=required_assistance.strip() if required_assistance else None,
        incident_date=incident_date,
        department_against=department_against.strip() if department_against else None,
        previous_complaint_number=(
            previous_complaint_number.strip().upper()
            if previous_complaint_number
            else None
        ),
        title=title.strip()[:200],
        description=description.strip(),
        voice_transcript=voice_transcript.strip() if voice_transcript else None,
        ai_transcript=ai_transcript.strip() if ai_transcript else None,
        ai_detected_language=ai_detected_language,
        ai_classification=ai_classification,
        ai_status=ai_status,
        consent_confirmed=consent_confirmed,
        language=language if language in ("ta", "en") else "ta",
        status=ComplaintStatus.SUBMITTED.value,
        priority=normalized_priority,
    )
    db.add(complaint)
    db.flush()

    db.add(
        ComplaintStatusHistory(
            complaint_id=complaint.id,
            changed_by_id=current_user.id if current_user else None,
            actor_name=effective_name,
            from_status=None,
            to_status=ComplaintStatus.SUBMITTED.value,
            remarks="Request registered by citizen.",
            is_internal=False,
        )
    )
    return complaint
