from fastapi import APIRouter, Depends, Request, status
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.api.deps import require_roles
from app.core.exceptions import AppException
from app.core.security import hash_password
from app.db.session import get_db
from app.models.geography import Constituency, LocalBody, Street, Village, Ward
from app.models.grievance import AuditLog, Category, Complaint, ComplaintStatusHistory
from app.models.user import Role, RoleName, User
from app.schemas.auth import UserResponse
from app.schemas.portal import (
    AdminReportResponse,
    AuditLogResponse,
    CategoryCreateRequest,
    CategoryResponse,
    LocalBodyCreateRequest,
    LocalBodyResponse,
    StaffInviteRequest,
    StaffTicketDetailResponse,
    StreetCreateRequest,
    StreetResponse,
    TicketAssignRequest,
    UserStatusUpdateRequest,
    VillageCreateRequest,
    VillageResponse,
)
from app.services.auth_service import to_user_response
from app.services.ticket_service import record_audit_log
from app.api.v1.endpoints.staff import _to_detail

router = APIRouter(prefix="/admin", tags=["admin"])


@router.patch("/tickets/{ticket_id}/assign", response_model=StaffTicketDetailResponse)
def assign_ticket(
    ticket_id: int,
    payload: TicketAssignRequest,
    request: Request,
    admin_user: User = Depends(require_roles(RoleName.ADMIN)),
    db: Session = Depends(get_db),
) -> StaffTicketDetailResponse:
    complaint = db.get(Complaint, ticket_id)
    if complaint is None:
        raise AppException("Ticket not found.", status_code=404, code="TICKET_NOT_FOUND")

    if payload.assigned_staff_id is not None:
        assignee = db.get(User, payload.assigned_staff_id)
        if assignee is None or assignee.role.name not in (
            RoleName.STAFF.value,
            RoleName.ADMIN.value,
        ):
            raise AppException("Invalid staff assignee.", status_code=400, code="INVALID_ASSIGNEE")
        complaint.assigned_staff_id = assignee.id
        db.add(
            ComplaintStatusHistory(
                complaint_id=complaint.id,
                changed_by_id=admin_user.id,
                actor_name=admin_user.full_name,
                from_status=complaint.status,
                to_status=complaint.status,
                remarks=f"Assigned to {assignee.full_name}.",
                is_internal=True,
            )
        )

    if payload.priority is not None:
        complaint.priority = payload.priority

    record_audit_log(
        db,
        actor_id=admin_user.id,
        action="TICKET_ASSIGNED",
        entity_type="complaint",
        entity_id=str(complaint.id),
        details={
            "assigned_staff_id": payload.assigned_staff_id,
            "priority": payload.priority,
        },
        ip_address=request.client.host if request.client else None,
    )
    db.commit()
    db.refresh(complaint)
    return _to_detail(complaint)


@router.get("/users", response_model=list[UserResponse])
def list_users(
    _: User = Depends(require_roles(RoleName.ADMIN)),
    db: Session = Depends(get_db),
) -> list[UserResponse]:
    users = db.scalars(select(User).order_by(User.created_at.desc())).all()
    return [to_user_response(u) for u in users]


@router.post("/users/invite", response_model=UserResponse, status_code=status.HTTP_201_CREATED)
def invite_staff_user(
    payload: StaffInviteRequest,
    request: Request,
    admin_user: User = Depends(require_roles(RoleName.ADMIN)),
    db: Session = Depends(get_db),
) -> UserResponse:
    """Invitation-only creation of staff or admin accounts."""
    if db.scalar(select(User).where(User.email == payload.email.lower())) is not None:
        raise AppException("Email already registered.", status_code=409, code="EMAIL_EXISTS")

    role = db.scalar(select(Role).where(Role.name == payload.role))
    if role is None:
        role = Role(name=payload.role, description=f"{payload.role.title()} role")
        db.add(role)
        db.flush()

    user = User(
        full_name=payload.full_name.strip(),
        email=payload.email.lower(),
        phone=payload.phone,
        password_hash=hash_password(payload.password),
        preferred_language="ta",
        is_active=True,
        role_id=role.id,
    )
    db.add(user)
    db.flush()

    record_audit_log(
        db,
        actor_id=admin_user.id,
        action="STAFF_INVITED",
        entity_type="user",
        entity_id=str(user.id),
        details={"email": user.email, "role": payload.role},
        ip_address=request.client.host if request.client else None,
    )
    db.commit()
    db.refresh(user)
    return to_user_response(user)


@router.patch("/users/{user_id}/status", response_model=UserResponse)
def set_user_active_status(
    user_id: int,
    payload: UserStatusUpdateRequest,
    request: Request,
    admin_user: User = Depends(require_roles(RoleName.ADMIN)),
    db: Session = Depends(get_db),
) -> UserResponse:
    user = db.get(User, user_id)
    if user is None:
        raise AppException("User not found.", status_code=404, code="USER_NOT_FOUND")
    user.is_active = payload.is_active
    record_audit_log(
        db,
        actor_id=admin_user.id,
        action="USER_STATUS_UPDATED",
        entity_type="user",
        entity_id=str(user.id),
        details={"is_active": payload.is_active},
        ip_address=request.client.host if request.client else None,
    )
    db.commit()
    db.refresh(user)
    return to_user_response(user)


@router.post("/locations/local-bodies", response_model=LocalBodyResponse, status_code=201)
def create_local_body(
    payload: LocalBodyCreateRequest,
    admin_user: User = Depends(require_roles(RoleName.ADMIN)),
    db: Session = Depends(get_db),
) -> LocalBody:
    constituency = db.scalar(select(Constituency).where(Constituency.code == "AC-096"))
    if constituency is None:
        raise AppException("Constituency missing.", status_code=500, code="CONSTITUENCY_MISSING")
    lb = LocalBody(
        constituency_id=constituency.id,
        body_type=payload.body_type,
        name_en=payload.name_en.strip(),
        name_ta=payload.name_ta.strip(),
    )
    db.add(lb)
    db.flush()
    record_audit_log(
        db,
        actor_id=admin_user.id,
        action="LOCAL_BODY_CREATED",
        entity_type="local_body",
        entity_id=str(lb.id),
        details={"name_en": lb.name_en},
    )
    db.commit()
    db.refresh(lb)
    return lb


@router.post("/locations/villages", response_model=VillageResponse, status_code=201)
def create_village(
    payload: VillageCreateRequest,
    admin_user: User = Depends(require_roles(RoleName.ADMIN)),
    db: Session = Depends(get_db),
) -> Village:
    if db.get(LocalBody, payload.local_body_id) is None:
        raise AppException("Local body not found.", status_code=404, code="LOCAL_BODY_NOT_FOUND")
    village = Village(
        local_body_id=payload.local_body_id,
        name_en=payload.name_en.strip(),
        name_ta=payload.name_ta.strip(),
    )
    db.add(village)
    db.flush()
    record_audit_log(
        db,
        actor_id=admin_user.id,
        action="VILLAGE_CREATED",
        entity_type="village",
        entity_id=str(village.id),
        details={"name_en": village.name_en},
    )
    db.commit()
    db.refresh(village)
    return village


@router.post("/locations/streets", response_model=StreetResponse, status_code=201)
def create_street(
    payload: StreetCreateRequest,
    admin_user: User = Depends(require_roles(RoleName.ADMIN)),
    db: Session = Depends(get_db),
) -> Street:
    if payload.ward_id is not None and db.get(Ward, payload.ward_id) is None:
        raise AppException("Ward not found.", status_code=404, code="WARD_NOT_FOUND")
    if payload.village_id is not None and db.get(Village, payload.village_id) is None:
        raise AppException("Village not found.", status_code=404, code="VILLAGE_NOT_FOUND")
    street = Street(
        ward_id=payload.ward_id,
        village_id=payload.village_id,
        name_en=payload.name_en.strip(),
        name_ta=payload.name_ta.strip() if payload.name_ta else None,
    )
    db.add(street)
    db.flush()
    record_audit_log(
        db,
        actor_id=admin_user.id,
        action="STREET_CREATED",
        entity_type="street",
        entity_id=str(street.id),
        details={"name_en": street.name_en},
    )
    db.commit()
    db.refresh(street)
    return street


@router.post("/categories", response_model=CategoryResponse, status_code=201)
def create_category(
    payload: CategoryCreateRequest,
    admin_user: User = Depends(require_roles(RoleName.ADMIN)),
    db: Session = Depends(get_db),
) -> Category:
    if db.scalar(select(Category).where(Category.slug == payload.slug)) is not None:
        raise AppException("Category slug already exists.", status_code=409, code="SLUG_EXISTS")
    cat = Category(
        slug=payload.slug.strip(),
        request_type=payload.request_type,
        name_en=payload.name_en.strip(),
        name_ta=payload.name_ta.strip(),
        sub_types=[s.model_dump() for s in payload.sub_types] if payload.sub_types else None,
        is_active=True,
    )
    db.add(cat)
    db.flush()
    record_audit_log(
        db,
        actor_id=admin_user.id,
        action="CATEGORY_CREATED",
        entity_type="category",
        entity_id=str(cat.id),
        details={"slug": cat.slug},
    )
    db.commit()
    db.refresh(cat)
    return cat


@router.get("/reports/summary", response_model=AdminReportResponse)
def get_admin_summary_report(
    _: User = Depends(require_roles(RoleName.ADMIN)),
    db: Session = Depends(get_db),
) -> AdminReportResponse:
    total = db.scalar(select(func.count(Complaint.id))) or 0
    review_count = (
        db.scalar(
            select(func.count(Complaint.id)).where(
                Complaint.requires_location_review.is_(True)
            )
        )
        or 0
    )
    status_rows = db.execute(
        select(Complaint.status, func.count(Complaint.id)).group_by(Complaint.status)
    ).all()
    type_rows = db.execute(
        select(Complaint.request_type, func.count(Complaint.id)).group_by(
            Complaint.request_type
        )
    ).all()

    return AdminReportResponse(
        total_tickets=total,
        by_status={row[0]: row[1] for row in status_rows},
        by_request_type={row[0]: row[1] for row in type_rows},
        needs_location_review=review_count,
    )


@router.get("/audit-logs", response_model=list[AuditLogResponse])
def list_audit_logs(
    _: User = Depends(require_roles(RoleName.ADMIN)),
    db: Session = Depends(get_db),
) -> list[AuditLog]:
    return list(
        db.scalars(select(AuditLog).order_by(AuditLog.created_at.desc()).limit(100)).all()
    )
