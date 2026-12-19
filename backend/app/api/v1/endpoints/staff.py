from fastapi import APIRouter, Depends, Query, Request
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.api.deps import require_roles
from app.core.exceptions import AppException
from app.db.session import get_db
from app.models.grievance import Complaint, ComplaintStatusHistory
from app.models.user import RoleName, User
from app.schemas.portal import (
    AttachmentResponse,
    StaffTicketDetailResponse,
    StaffTicketSummaryResponse,
    TicketStatusUpdateRequest,
    TimelineEntryResponse,
)
from app.services.ticket_service import record_audit_log

router = APIRouter(prefix="/staff", tags=["staff"])


def _to_detail(complaint: Complaint) -> StaffTicketDetailResponse:
    return StaffTicketDetailResponse(
        id=complaint.id,
        ticket_number=complaint.ticket_number,
        request_type=complaint.request_type,
        citizen_name=complaint.citizen_name,
        citizen_mobile=complaint.citizen_mobile,
        citizen_address=complaint.citizen_address,
        title=complaint.title,
        description=complaint.description,
        voice_transcript=complaint.voice_transcript,
        resolution_notes=complaint.resolution_notes,
        status=complaint.status,
        priority=complaint.priority,
        category_id=complaint.category_id,
        sub_type=complaint.sub_type,
        assigned_staff_id=complaint.assigned_staff_id,
        local_body_id=complaint.local_body_id,
        ward_id=complaint.ward_id,
        village_id=complaint.village_id,
        street_id=complaint.street_id,
        manual_street_name=complaint.manual_street_name,
        latitude=complaint.latitude,
        longitude=complaint.longitude,
        gps_accuracy_m=complaint.gps_accuracy_m,
        requires_location_review=complaint.requires_location_review,
        language=complaint.language,
        created_at=complaint.created_at,
        updated_at=complaint.updated_at,
        attachments=[AttachmentResponse.model_validate(a) for a in complaint.attachments],
        timeline=[
            TimelineEntryResponse(
                from_status=h.from_status,
                to_status=h.to_status,
                remarks=h.remarks,
                actor_name=h.actor_name,
                is_internal=h.is_internal,
                created_at=h.created_at,
            )
            for h in complaint.status_history
        ],
    )


@router.get("/tickets", response_model=list[StaffTicketSummaryResponse])
def list_staff_tickets(
    status_filter: str | None = Query(default=None, alias="status"),
    request_type: str | None = Query(default=None),
    assigned_only: bool = Query(default=False),
    current_user: User = Depends(require_roles(RoleName.STAFF, RoleName.ADMIN)),
    db: Session = Depends(get_db),
) -> list[StaffTicketSummaryResponse]:
    stmt = select(Complaint).order_by(Complaint.created_at.desc())
    if current_user.role.name == RoleName.STAFF.value and assigned_only:
        stmt = stmt.where(Complaint.assigned_staff_id == current_user.id)
    if status_filter:
        stmt = stmt.where(Complaint.status == status_filter)
    if request_type:
        stmt = stmt.where(Complaint.request_type == request_type)

    rows = db.scalars(stmt.limit(200)).all()
    return [
        StaffTicketSummaryResponse(
            id=c.id,
            ticket_number=c.ticket_number,
            request_type=c.request_type,
            citizen_name=c.citizen_name,
            citizen_mobile=c.citizen_mobile,
            title=c.title,
            status=c.status,
            priority=c.priority,
            category_id=c.category_id,
            assigned_staff_id=c.assigned_staff_id,
            ward_id=c.ward_id,
            village_id=c.village_id,
            requires_location_review=c.requires_location_review,
            created_at=c.created_at,
            updated_at=c.updated_at,
        )
        for c in rows
    ]


@router.get("/tickets/{ticket_id}", response_model=StaffTicketDetailResponse)
def get_staff_ticket_detail(
    ticket_id: int,
    _: User = Depends(require_roles(RoleName.STAFF, RoleName.ADMIN)),
    db: Session = Depends(get_db),
) -> StaffTicketDetailResponse:
    complaint = db.get(Complaint, ticket_id)
    if complaint is None:
        raise AppException("Ticket not found.", status_code=404, code="TICKET_NOT_FOUND")
    return _to_detail(complaint)


@router.patch("/tickets/{ticket_id}/status", response_model=StaffTicketDetailResponse)
def update_ticket_status(
    ticket_id: int,
    payload: TicketStatusUpdateRequest,
    request: Request,
    current_user: User = Depends(require_roles(RoleName.STAFF, RoleName.ADMIN)),
    db: Session = Depends(get_db),
) -> StaffTicketDetailResponse:
    complaint = db.get(Complaint, ticket_id)
    if complaint is None:
        raise AppException("Ticket not found.", status_code=404, code="TICKET_NOT_FOUND")

    prev_status = complaint.status
    complaint.status = payload.status
    if payload.resolution_notes is not None:
        complaint.resolution_notes = payload.resolution_notes.strip()

    db.add(
        ComplaintStatusHistory(
            complaint_id=complaint.id,
            changed_by_id=current_user.id,
            actor_name=current_user.full_name,
            from_status=prev_status,
            to_status=payload.status,
            remarks=payload.remarks.strip() if payload.remarks else None,
            is_internal=payload.is_internal,
        )
    )
    record_audit_log(
        db,
        actor_id=current_user.id,
        action="TICKET_STATUS_UPDATED",
        entity_type="complaint",
        entity_id=str(complaint.id),
        details={"from": prev_status, "to": payload.status, "is_internal": payload.is_internal},
        ip_address=request.client.host if request.client else None,
    )
    db.commit()
    db.refresh(complaint)
    return _to_detail(complaint)
