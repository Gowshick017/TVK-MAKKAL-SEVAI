from datetime import datetime
from typing import Any, Literal

from pydantic import BaseModel, ConfigDict, EmailStr, Field


class SubTypeSchema(BaseModel):
    slug: str
    name_en: str
    name_ta: str


class CategoryResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    slug: str
    request_type: str
    name_en: str
    name_ta: str
    sub_types: list[SubTypeSchema] | None = None
    is_active: bool


class CategoryCreateRequest(BaseModel):
    slug: str = Field(..., min_length=2, max_length=64)
    request_type: Literal["need", "complaint"]
    name_en: str = Field(..., min_length=2, max_length=120)
    name_ta: str = Field(..., min_length=2, max_length=120)
    sub_types: list[SubTypeSchema] | None = None


class LocalBodyResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    constituency_id: int
    body_type: str
    name_en: str
    name_ta: str


class WardResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    local_body_id: int
    ward_number: str
    name_en: str | None = None
    name_ta: str | None = None


class VillageResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    local_body_id: int
    name_en: str
    name_ta: str


class StreetResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    ward_id: int | None = None
    village_id: int | None = None
    name_en: str
    name_ta: str | None = None


class LocalBodyCreateRequest(BaseModel):
    body_type: Literal["municipality", "town_panchayat", "panchayat_union"]
    name_en: str = Field(..., min_length=2, max_length=150)
    name_ta: str = Field(..., min_length=2, max_length=150)


class VillageCreateRequest(BaseModel):
    local_body_id: int
    name_en: str = Field(..., min_length=2, max_length=150)
    name_ta: str = Field(..., min_length=2, max_length=150)


class StreetCreateRequest(BaseModel):
    ward_id: int | None = None
    village_id: int | None = None
    name_en: str = Field(..., min_length=2, max_length=180)
    name_ta: str | None = Field(default=None, max_length=180)


class AttachmentResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    attachment_kind: str
    original_filename: str
    content_type: str
    size_bytes: int
    created_at: datetime


class TimelineEntryResponse(BaseModel):
    from_status: str | None = None
    to_status: str
    remarks: str | None = None
    actor_name: str | None = None
    is_internal: bool = False
    created_at: datetime


class TicketCreateResponse(BaseModel):
    id: int
    ticket_number: str
    request_type: str
    status: str
    requires_location_review: bool
    created_at: datetime


class TicketTrackResponse(BaseModel):
    ticket_number: str
    request_type: str
    title: str
    status: str
    priority: str
    category_name_en: str
    category_name_ta: str
    sub_type: str | None = None
    requires_location_review: bool
    resolution_notes: str | None = None
    created_at: datetime
    updated_at: datetime
    timeline: list[TimelineEntryResponse]


class StaffTicketSummaryResponse(BaseModel):
    id: int
    ticket_number: str
    request_type: str
    citizen_name: str
    citizen_mobile: str
    title: str
    status: str
    priority: str
    category_id: int
    assigned_staff_id: int | None = None
    ward_id: int | None = None
    village_id: int | None = None
    requires_location_review: bool
    created_at: datetime
    updated_at: datetime


class StaffTicketDetailResponse(StaffTicketSummaryResponse):
    citizen_address: str | None = None
    description: str
    voice_transcript: str | None = None
    resolution_notes: str | None = None
    sub_type: str | None = None
    local_body_id: int | None = None
    street_id: int | None = None
    manual_street_name: str | None = None
    latitude: float | None = None
    longitude: float | None = None
    gps_accuracy_m: float | None = None
    language: str
    attachments: list[AttachmentResponse]
    timeline: list[TimelineEntryResponse]


class TicketStatusUpdateRequest(BaseModel):
    status: Literal["acknowledged", "in_progress", "escalated", "resolved", "closed"]
    remarks: str | None = Field(default=None, max_length=2000)
    is_internal: bool = False
    resolution_notes: str | None = Field(default=None, max_length=2000)


class TicketAssignRequest(BaseModel):
    assigned_staff_id: int | None = None
    priority: Literal["low", "normal", "high", "urgent"] | None = None


class StaffInviteRequest(BaseModel):
    full_name: str = Field(..., min_length=2, max_length=120)
    email: EmailStr
    phone: str | None = Field(default=None, min_length=8, max_length=20)
    password: str = Field(..., min_length=8, max_length=128)
    role: Literal["staff", "admin"] = "staff"


class UserStatusUpdateRequest(BaseModel):
    is_active: bool


class AuditLogResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    actor_id: int | None = None
    action: str
    entity_type: str
    entity_id: str
    details: dict[str, Any] | None = None
    ip_address: str | None = None
    created_at: datetime


class AdminReportResponse(BaseModel):
    total_tickets: int
    by_status: dict[str, int]
    by_request_type: dict[str, int]
    needs_location_review: int
