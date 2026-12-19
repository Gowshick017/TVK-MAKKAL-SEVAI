from datetime import date
import json
import os
from pathlib import Path
from typing import Annotated

from fastapi import APIRouter, Depends, File, Form, Query, UploadFile, status
from fastapi.responses import FileResponse
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.api.deps import get_current_user, get_optional_current_user
from app.core.config import get_settings
from app.core.exceptions import AppException
from app.core.rate_limit import enforce_rate_limit
from app.db.session import get_db
from app.models.grievance import Category, Complaint, ComplaintAttachment
from app.models.user import RoleName, User
from app.schemas.portal import (
    TicketCreateResponse,
    TicketTrackResponse,
    TimelineEntryResponse,
)
from app.services.ticket_service import (
    normalize_mobile,
    save_private_attachments,
    verify_and_create_ticket,
)

router = APIRouter(prefix="/tickets", tags=["tickets"])


@router.post(
    "",
    response_model=TicketCreateResponse,
    status_code=status.HTTP_201_CREATED,
    dependencies=[Depends(enforce_rate_limit("submit_ticket", max_requests=20, window_seconds=60))],
)
async def submit_ticket(
    request_type: Annotated[str, Form()] = "complaint",
    citizen_name: Annotated[str | None, Form()] = None,
    citizen_mobile: Annotated[str | None, Form()] = None,
    citizen_address: Annotated[str | None, Form()] = None,
    category_id: Annotated[int, Form()] = ...,
    sub_type: Annotated[str | None, Form()] = None,
    title: Annotated[str, Form()] = ...,
    description: Annotated[str, Form()] = ...,
    language: Annotated[str, Form()] = "ta",
    local_body_id: Annotated[int | None, Form()] = None,
    ward_id: Annotated[int | None, Form()] = None,
    village_id: Annotated[int | None, Form()] = None,
    street_id: Annotated[int | None, Form()] = None,
    manual_street_name: Annotated[str | None, Form()] = None,
    area_locality: Annotated[str | None, Form()] = None,
    latitude: Annotated[float | None, Form()] = None,
    longitude: Annotated[float | None, Form()] = None,
    gps_accuracy_m: Annotated[float | None, Form()] = None,
    priority: Annotated[str, Form()] = "normal",
    need_type: Annotated[str | None, Form()] = None,
    required_assistance: Annotated[str | None, Form()] = None,
    incident_date: Annotated[date | None, Form()] = None,
    department_against: Annotated[str | None, Form()] = None,
    previous_complaint_number: Annotated[str | None, Form()] = None,
    voice_transcript: Annotated[str | None, Form()] = None,
    ai_transcript: Annotated[str | None, Form()] = None,
    ai_detected_language: Annotated[str | None, Form()] = None,
    ai_classification_json: Annotated[str | None, Form()] = None,
    ai_status: Annotated[str | None, Form()] = None,
    consent_confirmed: Annotated[bool, Form()] = False,
    pre_stored_audio_filename: Annotated[str | None, Form()] = None,
    files: list[UploadFile] = File(default=[]),
    db: Session = Depends(get_db),
    current_user: User | None = Depends(get_optional_current_user),
) -> TicketCreateResponse:
    """Create a Need, Complaint, or Voice Complaint with optional private attachments."""
    if request_type not in ("need", "complaint", "voice"):
        raise AppException("Invalid request_type.", status_code=422, code="INVALID_REQUEST_TYPE")

    parsed_ai_classification = None
    if ai_classification_json:
        try:
            parsed_ai_classification = json.loads(ai_classification_json)
        except json.JSONDecodeError:
            parsed_ai_classification = None

    complaint = verify_and_create_ticket(
        db,
        request_type=request_type,
        citizen_name=citizen_name,
        citizen_mobile=citizen_mobile,
        citizen_address=citizen_address,
        category_id=category_id,
        sub_type=sub_type,
        title=title,
        description=description,
        language=language,
        local_body_id=local_body_id,
        ward_id=ward_id,
        village_id=village_id,
        street_id=street_id,
        manual_street_name=manual_street_name,
        area_locality=area_locality,
        latitude=latitude,
        longitude=longitude,
        gps_accuracy_m=gps_accuracy_m,
        priority=priority,
        need_type=need_type,
        required_assistance=required_assistance,
        incident_date=incident_date,
        department_against=department_against,
        previous_complaint_number=previous_complaint_number,
        voice_transcript=voice_transcript,
        ai_transcript=ai_transcript,
        ai_detected_language=ai_detected_language,
        ai_classification=parsed_ai_classification,
        ai_status=ai_status,
        consent_confirmed=consent_confirmed,
        current_user=current_user,
    )

    if pre_stored_audio_filename:
        safe_name = os.path.basename(pre_stored_audio_filename)
        stored_path = Path(get_settings().PRIVATE_UPLOAD_DIR) / safe_name
        if stored_path.is_file():
            db.add(
                ComplaintAttachment(
                    complaint_id=complaint.id,
                    uploaded_by_id=current_user.id if current_user else None,
                    attachment_kind="audio",
                    original_filename=safe_name,
                    stored_filename=safe_name,
                    content_type="audio/webm",
                    size_bytes=stored_path.stat().st_size,
                )
            )

    await save_private_attachments(
        db,
        complaint,
        files,
        uploaded_by_id=current_user.id if current_user else None,
    )
    db.commit()
    db.refresh(complaint)

    return TicketCreateResponse(
        id=complaint.id,
        ticket_number=complaint.ticket_number,
        request_type=complaint.request_type,
        status=complaint.status,
        requires_location_review=complaint.requires_location_review,
        created_at=complaint.created_at,
    )


@router.get(
    "/track",
    response_model=TicketTrackResponse,
    dependencies=[Depends(enforce_rate_limit("track_ticket", max_requests=40, window_seconds=60))],
)
def track_ticket(
    ticket_number: str = Query(..., min_length=6, max_length=32),
    mobile: str = Query(..., min_length=4, max_length=20),
    db: Session = Depends(get_db),
) -> TicketTrackResponse:
    """Verify citizen mobile (full or last 4 digits) and return public ticket timeline."""
    complaint = db.scalar(
        select(Complaint).where(Complaint.ticket_number == ticket_number.strip().upper())
    )
    if complaint is None:
        raise AppException(
            "Ticket not found. Please check your ticket number.",
            status_code=status.HTTP_404_NOT_FOUND,
            code="TICKET_NOT_FOUND",
        )

    provided_digits = normalize_mobile(mobile)
    stored_digits = normalize_mobile(complaint.citizen_mobile)
    if not provided_digits or (
        provided_digits != stored_digits
        and not (len(provided_digits) == 4 and stored_digits.endswith(provided_digits))
    ):
        raise AppException(
            "Mobile verification failed for this ticket.",
            status_code=status.HTTP_403_FORBIDDEN,
            code="VERIFICATION_FAILED",
        )

    category = db.get(Category, complaint.category_id)
    public_timeline = [
        TimelineEntryResponse(
            from_status=entry.from_status,
            to_status=entry.to_status,
            remarks=entry.remarks,
            actor_name=entry.actor_name,
            is_internal=False,
            created_at=entry.created_at,
        )
        for entry in complaint.status_history
        if not entry.is_internal
    ]

    return TicketTrackResponse(
        ticket_number=complaint.ticket_number,
        request_type=complaint.request_type,
        title=complaint.title,
        status=complaint.status,
        priority=complaint.priority,
        category_name_en=category.name_en if category else "General",
        category_name_ta=category.name_ta if category else "பொது",
        sub_type=complaint.sub_type,
        requires_location_review=complaint.requires_location_review,
        resolution_notes=complaint.resolution_notes,
        created_at=complaint.created_at,
        updated_at=complaint.updated_at,
        timeline=public_timeline,
    )


@router.get("/{ticket_id}/attachments/{attachment_id}")
def download_attachment(
    ticket_id: int,
    attachment_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> FileResponse:
    """Authorized download of private attachments (staff/admin or ticket owner)."""
    complaint = db.get(Complaint, ticket_id)
    if complaint is None:
        raise AppException("Ticket not found.", status_code=404, code="TICKET_NOT_FOUND")

    is_staff_or_admin = current_user.role.name in (
        RoleName.STAFF.value,
        RoleName.ADMIN.value,
    )
    if not is_staff_or_admin and complaint.citizen_id != current_user.id:
        raise AppException("Access denied.", status_code=403, code="FORBIDDEN")

    attachment = db.scalar(
        select(ComplaintAttachment).where(
            ComplaintAttachment.id == attachment_id,
            ComplaintAttachment.complaint_id == ticket_id,
        )
    )
    if attachment is None:
        raise AppException("Attachment not found.", status_code=404, code="ATTACHMENT_NOT_FOUND")

    file_path = Path(get_settings().PRIVATE_UPLOAD_DIR) / attachment.stored_filename
    if not file_path.is_file():
        raise AppException("Stored file missing.", status_code=404, code="FILE_MISSING")

    return FileResponse(
        path=file_path,
        media_type=attachment.content_type,
        filename=attachment.original_filename,
    )
