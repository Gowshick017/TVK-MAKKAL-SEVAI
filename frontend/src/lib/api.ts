export interface SubTypeItem {
  slug: string;
  name_en: string;
  name_ta: string;
}

export interface CategoryItem {
  id: number;
  slug: string;
  request_type: "need" | "complaint";
  name_en: string;
  name_ta: string;
  sub_types: SubTypeItem[] | null;
  is_active: boolean;
}

export interface LocalBodyItem {
  id: number;
  constituency_id: number;
  body_type: string;
  name_en: string;
  name_ta: string;
}

export interface WardItem {
  id: number;
  local_body_id: number;
  ward_number: string;
  name_en: string | null;
  name_ta: string | null;
}

export interface VillageItem {
  id: number;
  local_body_id: number;
  name_en: string;
  name_ta: string;
}

export interface StreetItem {
  id: number;
  ward_id: number | null;
  village_id: number | null;
  name_en: string;
  name_ta: string | null;
}

export interface TicketCreateResponse {
  id: number;
  ticket_number: string;
  request_type: string;
  status: string;
  requires_location_review: boolean;
  created_at: string;
}

export interface TimelineEntry {
  from_status: string | null;
  to_status: string;
  remarks: string | null;
  actor_name: string | null;
  is_internal: boolean;
  created_at: string;
}

export interface TicketTrackResponse {
  ticket_number: string;
  request_type: string;
  title: string;
  status: string;
  priority: string;
  category_name_en: string;
  category_name_ta: string;
  sub_type: string | null;
  requires_location_review: boolean;
  resolution_notes: string | null;
  created_at: string;
  updated_at: string;
  timeline: TimelineEntry[];
}

export interface UserProfile {
  id: number;
  full_name: string;
  email: string;
  phone: string | null;
  preferred_language: string;
  is_active: boolean;
  role: "citizen" | "staff" | "admin";
}

export interface AuthTokenResponse {
  access_token: string;
  token_type: string;
  user: UserProfile;
}

export interface AttachmentItem {
  id: number;
  attachment_kind: string;
  original_filename: string;
  content_type: string;
  size_bytes: number;
  created_at: string;
}

export interface StaffTicketSummary {
  id: number;
  ticket_number: string;
  request_type: string;
  citizen_name: string;
  citizen_mobile: string;
  title: string;
  status: string;
  priority: string;
  category_id: number;
  assigned_staff_id: number | null;
  ward_id: number | null;
  village_id: number | null;
  requires_location_review: boolean;
  created_at: string;
  updated_at: string;
}

export interface StaffTicketDetail extends StaffTicketSummary {
  citizen_address: string | null;
  description: string;
  voice_transcript: string | null;
  resolution_notes: string | null;
  sub_type: string | null;
  local_body_id: number | null;
  street_id: number | null;
  manual_street_name: string | null;
  latitude: number | null;
  longitude: number | null;
  gps_accuracy_m: number | null;
  language: string;
  attachments: AttachmentItem[];
  timeline: TimelineEntry[];
}

export interface AdminSummaryReport {
  total_tickets: number;
  by_status: Record<string, number>;
  by_request_type: Record<string, number>;
  needs_location_review: number;
}

export interface AuditLogItem {
  id: number;
  actor_id: number | null;
  action: string;
  entity_type: string;
  entity_id: string;
  details: Record<string, unknown> | null;
  ip_address: string | null;
  created_at: string;
}

export const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_BASE_URL ||
  (typeof window !== "undefined"
    ? `${window.location.protocol}//${window.location.hostname}:8000/api/v1`
    : "http://127.0.0.1:8000/api/v1");

export async function apiFetch<T>(
  path: string,
  options: RequestInit = {},
  token?: string | null
): Promise<T> {
  const headers = new Headers(options.headers);
  if (token) {
    headers.set("Authorization", `Bearer ${token}`);
  }
  const isFormData =
    typeof FormData !== "undefined" && options.body instanceof FormData;
  if (!isFormData && !headers.has("Content-Type") && options.body) {
    headers.set("Content-Type", "application/json");
  }

  const response = await fetch(`${API_BASE_URL}${path}`, {
    ...options,
    headers,
    cache: "no-store",
  });

  if (!response.ok) {
    let message = `Request failed (${response.status})`;
    try {
      const data = (await response.json()) as { error?: { message?: string } };
      if (data.error?.message) {
        message = data.error.message;
      }
    } catch {
      // ignore non-JSON error
    }
    throw new Error(message);
  }

  return (await response.json()) as T;
}

export const fetchLocalBodies = () => apiFetch<LocalBodyItem[]>("/geography/local-bodies");
export const fetchWards = (localBodyId?: number) =>
  apiFetch<WardItem[]>(
    localBodyId ? `/geography/wards?local_body_id=${localBodyId}` : "/geography/wards"
  );
export const fetchVillages = (localBodyId?: number) =>
  apiFetch<VillageItem[]>(
    localBodyId ? `/geography/villages?local_body_id=${localBodyId}` : "/geography/villages"
  );
export const fetchStreets = (params: {
  wardId?: number;
  villageId?: number;
  q?: string;
  includeUnverified?: boolean;
}) => {
  const sp = new URLSearchParams();
  if (params.wardId) sp.set("ward_id", String(params.wardId));
  if (params.villageId) sp.set("village_id", String(params.villageId));
  if (params.q) sp.set("q", params.q);
  if (params.includeUnverified) sp.set("include_unverified", "true");
  const qs = sp.toString();
  return apiFetch<StreetItem[]>(qs ? `/geography/streets?${qs}` : "/geography/streets");
};
export const fetchCategories = (requestType?: "need" | "complaint") =>
  apiFetch<CategoryItem[]>(
    requestType === "need"
      ? "/reference/need-categories"
      : requestType === "complaint"
      ? "/reference/grievances"
      : "/locations/categories"
  );

export interface VoiceProcessResponse {
  stored_audio_filename: string;
  original_filename: string;
  content_type: string;
  size_bytes: number;
  ai_status: "completed" | "partial" | "failed";
  transcript: string | null;
  detected_language: string | null;
  classification: {
    category_id: number;
    sub_type: string | null;
    priority: string;
    title: string;
    description: string;
  } | null;
  error: string | null;
}

export const submitTicketForm = (formData: FormData) =>
  apiFetch<TicketCreateResponse>("/tickets", { method: "POST", body: formData });

export const processVoiceAudio = (audio: File, languageHint: "auto" | "ta" | "en") => {
  const fd = new FormData();
  fd.append("audio", audio);
  fd.append("language_hint", languageHint);
  return apiFetch<VoiceProcessResponse>("/voice/process", { method: "POST", body: fd });
};

export const trackTicket = (ticketNumber: string, mobile: string) =>
  apiFetch<TicketTrackResponse>(
    `/tickets/track?ticket_number=${encodeURIComponent(ticketNumber)}&mobile=${encodeURIComponent(mobile)}`
  );

export const loginUser = (email: string, password: string) =>
  apiFetch<AuthTokenResponse>("/auth/login", {
    method: "POST",
    body: JSON.stringify({ email, password }),
  });

export const fetchMe = (token: string) =>
  apiFetch<UserProfile>("/auth/me", {}, token);

export const listStaffTickets = (token: string, statusFilter?: string) =>
  apiFetch<StaffTicketSummary[]>(
    statusFilter ? `/staff/tickets?status=${encodeURIComponent(statusFilter)}` : "/staff/tickets",
    {},
    token
  );

export const getStaffTicketDetail = (token: string, ticketId: number) =>
  apiFetch<StaffTicketDetail>(`/staff/tickets/${ticketId}`, {}, token);

export const updateStaffTicketStatus = (
  token: string,
  ticketId: number,
  payload: {
    status: string;
    remarks?: string;
    is_internal?: boolean;
    resolution_notes?: string;
  }
) =>
  apiFetch<StaffTicketDetail>(
    `/staff/tickets/${ticketId}/status`,
    { method: "PATCH", body: JSON.stringify(payload) },
    token
  );

export async function downloadPrivateAttachment(
  token: string,
  ticketId: number,
  attachmentId: number,
  filename: string
): Promise<void> {
  const res = await fetch(
    `${API_BASE_URL}/tickets/${ticketId}/attachments/${attachmentId}`,
    { headers: { Authorization: `Bearer ${token}` } }
  );
  if (!res.ok) {
    throw new Error("Unable to download attachment.");
  }
  const blob = await res.blob();
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}
