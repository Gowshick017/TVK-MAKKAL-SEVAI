# TVK Makkal Sevai – Tiruchengode Assembly Constituency (96)

[![Next.js](https://img.shields.io/badge/Next.js-15.1.6-000000?logo=nextdotjs)](https://nextjs.org/)
[![React](https://img.shields.io/badge/React-19.0.0-149ECA?logo=react)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.7.3-3178C6?logo=typescript)](https://www.typescriptlang.org/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-3.4.17-06B6D4?logo=tailwindcss)](https://tailwindcss.com/)
[![FastAPI](https://img.shields.io/badge/FastAPI-0.115.6-009688?logo=fastapi)](https://fastapi.tiangolo.com/)
[![Python](https://img.shields.io/badge/Python-3.10-3776AB?logo=python)](https://www.python.org/)
[![MySQL](https://img.shields.io/badge/MySQL-8.0-4479A1?logo=mysql)](https://www.mysql.com/)
[![Faster-Whisper](https://img.shields.io/badge/Faster--Whisper-1.1.1-red)](https://github.com/SYSTRAN/faster-whisper)

A bilingual (Tamil / English) citizen grievance, public needs, and voice complaint management platform built for **Tiruchengode Assembly Constituency (AC-096)**, Namakkal District, Tamil Nadu.

> **Disclaimer:** This is an independent constituency public-service portal application. It does not imply official Tamil Nadu state government portal status or replace emergency services (`100` / `108`).

---

## 1. Project Overview, Objectives & Use Cases

**TVK Makkal Sevai – Tiruchengode (96)** provides citizens with a transparent, accessible, mobile-first portal to register public needs, civic complaints, and Tamil/English voice grievances, while giving constituency staff and administrators role-based tools to triage, track, and resolve requests.

### Primary Use Cases
- **Citizens:** Submit personal/public **Needs**, civic **Complaints** (with media attachments and GPS), or **Voice Complaints** in Tamil or English, and track ticket status using `TVK-TCG-YEAR-SEQUENCE` IDs.
- **Constituency Staff:** Authenticate via invitation-only accounts, review assigned requests, download authorized private attachments, post internal/public remarks, escalate, and resolve tickets.
- **Administrators:** Assign tickets and priorities, invite/manage staff accounts, maintain verified geography and category master data, and inspect audit logs and summary reports.

---

## 2. Technology Stack

| Layer | Implemented Technologies |
| :--- | :--- |
| **Frontend** | Next.js `15.1.6` (App Router), React `19.0.0`, TypeScript `5.7.3`, Tailwind CSS `3.4.17`, `lucide-react`, `next/font/google` (`Noto Sans Tamil`, `Inter`) |
| **Backend** | FastAPI `0.115.6`, Python `3.10.10`, Pydantic `2.10.4`, Pydantic Settings `2.7.0`, Uvicorn `0.34.0` |
| **Database & ORM** | MySQL `8.0` (`tvk_tiruchengode`), SQLAlchemy `2.0.36`, Alembic `1.14.0`, PyMySQL `1.1.1` |
| **Security** | `PyJWT` (`HS256`), `bcrypt` `4.2.1`, Role-Based Access Control (`citizen`, `staff`, `admin`), sliding-window IP rate limiting |
| **Open-Source Voice AI** | `faster-whisper` `1.1.1` (`base` CPU `int8`), `imageio-ffmpeg` `0.5.1` (16kHz mono WAV conversion), browser `MediaRecorder` & `SpeechRecognition` |
| **GIS & Datasets** | `shapely` `2.0.6`, OpenStreetMap Overpass API (`ODbL 1.0`), verified AC-096 municipality & panchayat union records |
| **Testing** | Pytest `8.3.4`, HTTPX `0.28.1`, TypeScript (`tsc --noEmit`), Chromium multi-viewport verification |

---

## 3. Complete Application Features

### Implemented Features
- **Needs Registration (`Needs.tsx`):** Citizen details (`Full Name`, `Mobile Number`, `Address`), DB-backed 33 municipal `Ward` dropdown, manual `Street` input, `Use My Live Location` GPS capture, 11 dynamic Need categories with dependent `Need Type` + `Other` fallback.
- **Complaint Registration (`Complaint.tsx`):** Shared citizen/location fields, 12 grievance types with dependent subcategories (clears on grievance change), `Subject`, `Description`, optional inline voice recording (`Start`/`Stop`/`Playback`/`Delete`), and photo/video/audio attachments with preview and removal.
- **Tamil & English Voice Complaints (`VoiceComplaint.tsx`):** Single-tap circular microphone recording (`MediaRecorder` with dynamic `webm`/`mp4`/`ogg`/`aac` MIME detection), timer, live browser `SpeechRecognition`, open-source backend `Faster-Whisper` + `FFmpeg` transcription (`/api/v1/voice/process`), editable transcript, and optional follow-up contact/ward/street fields.
- **Ward Selection & GPS Location:** 33 verified Tiruchengode Municipal wards (`Ward 1`–`Ward 33`), separate rural local bodies (`Tiruchengode Panchayat Union` with 24 villages, `Mallasamudram Town Panchayat`), `navigator.geolocation` capture with permission-denial handling and `requires_location_review` flag.
- **Private Media Attachments:** Stored outside webroot in `backend/storage/private_uploads` with UUID filenames, MIME/size validation (`15 MB` max), and RBAC-protected download endpoint.
- **Ticket Generation & Tracking (`/track`):** Atomic `TVK-TCG-YEAR-SEQUENCE` ticket generation via `ticket_sequences`, mobile number (full or last 4 digits) verification, and chronological public status timeline (internal staff notes hidden).
- **Staff Login & Desk (`/staff/login`, `/staff`):** Invitation-only email/password login with Eye/EyeOff toggle, JWT auth, status filtering, attachment download, internal/public remarks, escalation, and resolution.
- **Admin Console (`/admin`):** Ticket assignment, priority management, invitation-only staff/admin account creation, geography/category management, summary reports, and immutable audit logs.
- **Bilingual Switching & Responsiveness:** Global `LanguageContext` persisted in `localStorage` (`tvk_lang`), dynamic `document.documentElement.lang` (`ta`/`en`), single alternative-language header toggle (`English` / `தமிழ்`) preserving form inputs, mobile-first layout tested from `320px` to `3840px`.

### Planned / Future Phases (Not Yet Implemented)
- LangGraph multi-agent orchestrator, Qdrant vector search, and human-in-the-loop AI routing (`Phase 6`).
- Redis cache/broker, Celery async workers, WebSockets, and WhatsApp/SMS/Email/FCM notifications (`Phase 7`).
- MapLibre interactive GIS map UI (`Phase 3` GIS visualization) and Docker/Nginx/Prometheus/Grafana production stack (`Phase 9`).

---

## 4. System Architecture

```mermaid
flowchart TD
    Citizen["Citizen Browser (Mobile / Tablet / Desktop)"] -->|"HTTPS / HTTP"| NextJS["Next.js 15 Frontend (React 19 + Tailwind CSS)"]
    Staff["Staff & Admin Browser"] -->|"JWT Bearer Auth"| NextJS
    NextJS -->|"REST JSON / Multipart FormData"| FastAPI["FastAPI Backend (/api/v1)"]
    FastAPI -->|"Auth & RBAC"| Security["PyJWT + bcrypt + Rate Limiter"]
    FastAPI -->|"Audio 16kHz WAV"| Whisper["FFmpeg + Faster-Whisper (CPU int8)"]
    FastAPI -->|"SQLAlchemy 2.0 + Alembic"| MySQL["MySQL 8.0 (tvk_tiruchengode)"]
    FastAPI -->|"UUID Private Files"| Storage["Private Local Storage (storage/private_uploads)"]
```

---

## 5. Citizen Complaint & Voice Processing Workflows

### Citizen Submission & Tracking Workflow
```mermaid
sequenceDiagram
    participant C as Citizen
    participant UI as Next.js UI (Needs / Complaint / Voice)
    participant API as FastAPI (/api/v1/tickets)
    participant DB as MySQL 8.0 (tvk_tiruchengode)
    C->>UI: Fill details, Ward, Street, GPS & Category
    UI->>API: POST /api/v1/tickets (FormData + Attachments)
    API->>DB: Atomic sequence TVK-TCG-YEAR-SEQUENCE + Insert Complaint
    DB-->>API: Committed Ticket Record
    API-->>UI: 201 Created (ticket_number)
    C->>UI: Open /track with Ticket Number + Mobile
    UI->>API: GET /api/v1/tickets/track
    API-->>UI: Public Status & Timeline
```

### Voice Complaint Processing Workflow
1. Browser `MediaRecorder` captures audio using the best supported MIME type (`audio/webm;codecs=opus`, `audio/mp4`, `audio/ogg;codecs=opus`, or `audio/aac`).
2. `SpeechRecognition` (when supported) provides real-time browser transcript preview.
3. Uploaded audio is sent to `POST /api/v1/voice/process`, stored privately, converted to 16kHz mono WAV via bundled `FFmpeg` (`imageio-ffmpeg`), and transcribed locally via `Faster-Whisper` (`base`, `cpu`, `int8`).
4. If transcription fails or is unavailable, the API returns `ai_status: "failed"` without fabricating text, allowing the citizen to type or edit the transcript manually before submitting.

---

## 6. Project Folder Structure

```text
Tiruchengode/
├── AGENTS.md
├── IMPLEMENTATION_PLAN.md
├── PROGRESS.md
├── README.md
├── docs/
│   └── DEVELOPMENT.md
├── backend/
│   ├── alembic.ini
│   ├── requirements.txt
│   ├── .env.example
│   ├── alembic/
│   │   ├── env.py
│   │   └── versions/
│   │       ├── 0001_initial_schema.py
│   │       ├── 0002_grievance_portal_extensions.py
│   │       ├── 0003_needs_complaints_voice_ai.py
│   │       └── 0004_data_sources_and_provenance.py
│   ├── app/
│   │   ├── main.py
│   │   ├── core/          # config.py, exceptions.py, logging.py, rate_limit.py, security.py
│   │   ├── db/            # base.py, session.py, seed.py
│   │   ├── models/        # user.py, geography.py, grievance.py
│   │   ├── schemas/       # auth.py, health.py, portal.py
│   │   ├── services/      # auth_service.py, ticket_service.py, voice_ai_service.py
│   │   └── api/
│   │       ├── deps.py
│   │       └── v1/endpoints/  # admin.py, auth.py, geography.py, health.py, locations.py, reference.py, staff.py, tickets.py, voice.py
│   ├── scripts/
│   │   ├── provision_staff.py
│   │   └── import_tiruchengode_datasets.py
│   └── tests/
│       ├── conftest.py
│       ├── test_auth_rbac.py
│       ├── test_geography_reference.py
│       ├── test_health.py
│       ├── test_portal_workflows.py
│       └── test_staff_provisioning.py
└── frontend/
    ├── package.json
    ├── next.config.ts
    ├── tailwind.config.ts
    ├── tsconfig.json
    ├── .env.example
    └── src/
        ├── app/           # layout.tsx, globals.css, page.tsx, privacy/, track/, staff/, admin/
        ├── components/    # PortalHeader, HeroSection, MlaProfileCard, RequestTabs, Needs, Complaint, VoiceComplaint, PortalFooter, LanguageContext, TicketSuccessBanner
        └── lib/           # api.ts, audio.ts, i18n.ts
```

---

## 7. Database Architecture (`tvk_tiruchengode`)

Managed via SQLAlchemy 2.0 and non-destructive Alembic migrations (`0001` through `0004`):

| Table | Purpose |
| :--- | :--- |
| `roles`, `users` | RBAC roles (`citizen`, `staff`, `admin`) and `bcrypt`-hashed user accounts |
| `data_sources` | Provenance, source URLs, licenses, and verification timestamps |
| `constituencies` | `AC-096 Tiruchengode` (`Namakkal` district) |
| `local_bodies` | `Tiruchengode Municipality`, `Tiruchengode Panchayat Union`, `Mallasamudram Town Panchayat` |
| `wards` | 33 Tiruchengode municipal wards (`Ward 1`–`Ward 33`) + optional `boundary_geojson` |
| `villages` | 24 Gram Panchayats under `Tiruchengode Panchayat Union` |
| `streets` | OSM/verified streets with `is_verified`, `external_id`, coordinates, and `source_id` |
| `categories` | Bilingual Needs (`11`) and Complaint grievances (`12`) with JSON `sub_types` |
| `ticket_sequences` | Atomic yearly counter for `TVK-TCG-YEAR-SEQUENCE` |
| `complaints` | Core Needs, Complaints, and Voice requests with GPS, AI metadata, and status |
| `complaint_status_history` | Chronological status transitions (`is_internal` flag separates staff vs public notes) |
| `complaint_attachments` | Metadata for private files stored outside webroot |
| `audit_logs` | Immutable admin/staff action trail |

---

## 8. API Endpoints (`/api/v1`)

| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/health` | Public | API & database connectivity check |
| `POST` | `/auth/register`, `/auth/login` | Public | Citizen registration & JWT login (rate-limited) |
| `GET` | `/auth/me` | Authenticated | Current user profile |
| `GET` | `/geography/local-bodies`, `/geography/wards`, `/geography/villages`, `/geography/streets`, `/geography/sources` | Public | Verified AC-096 geography & data source provenance |
| `GET` | `/reference/need-categories`, `/reference/need-types`, `/reference/grievances`, `/reference/complaint-categories` | Public | Dynamic Needs & Complaint master categories |
| `POST` | `/tickets` | Public / Auth | Submit Need, Complaint, or Voice ticket (rate-limited) |
| `GET` | `/tickets/track` | Public | Mobile-verified ticket status & public timeline |
| `GET` | `/tickets/{id}/attachments/{att_id}` | Owner / Staff / Admin | RBAC-protected private attachment download |
| `POST` | `/voice/process` | Public | Audio storage + FFmpeg/Faster-Whisper transcription |
| `GET`/`PATCH` | `/staff/tickets*` | Staff / Admin | Queue filtering, detail inspection, status updates |
| `GET`/`POST`/`PATCH` | `/admin/*` | Admin | Assignment, staff invites, geography/category CRUD, reports, audit logs |

---

## 9. Setup, Configuration & Startup

### Prerequisites
- Node.js `24.x`, npm `11.x`
- Python `3.10+`
- MySQL `8.0` (`MySQL80` service running)

### Clone & Install
```bash
git clone https://github.com/Gowshick017/TVK-MAKKAL-SEVAI.git
cd TVK-MAKKAL-SEVAI
```

**Backend:**
```powershell
python -m venv .venv
.\.venv\Scripts\pip.exe install -r backend\requirements.txt
.\.venv\Scripts\pip.exe" install faster-whisper==1.1.1 requests==2.32.3 shapely==2.0.6 imageio-ffmpeg==0.5.1
```

**Frontend:**
```powershell
cd frontend
npm install
```

### MySQL & Environment Variables
1. Create the database in MySQL 8.0:
   ```sql
   CREATE DATABASE IF NOT EXISTS tvk_tiruchengode
     CHARACTER SET utf8mb4
     COLLATE utf8mb4_unicode_ci;
   ```
2. Copy `backend/.env.example` to `backend/.env` and set your own credentials (never commit `.env`):
   ```env
   DATABASE_URL=mysql+pymysql://<USER>:<PASSWORD>@127.0.0.1:3306/tvk_tiruchengode?charset=utf8mb4
   JWT_SECRET_KEY=<32_PLUS_CHAR_RANDOM_SECRET>
   CORS_ORIGINS=http://localhost:3000,http://127.0.0.1:3000
   ```
3. Copy `frontend/.env.example` to `frontend/.env.local`:
   ```env
   NEXT_PUBLIC_API_BASE_URL=http://127.0.0.1:8000/api/v1
   ```
4. Apply Alembic migrations & import verified datasets:
   ```powershell
   cd backend
   alembic upgrade head
   python scripts\import_tiruchengode_datasets.py
   ```

### Staff Account Provisioning
Provision an active `staff` or `admin` account interactively (uses `getpass`, never stores plaintext passwords):
```powershell
cd backend
python scripts\provision_staff.py --email your-staff@example.com --name "Staff Name" --role staff
```

### Local HTTP & HTTPS Startup
```powershell
# Backend (port 8000)
cd backend
uvicorn app.main:app --host 127.0.0.1 --port 8000

# Frontend production server (port 3000)
cd frontend
npm run build
npm run start -- -H 127.0.0.1 -p 3000
```
- **HTTPS (required for mobile GPS & Microphone on non-localhost devices):** Terminate TLS via a local reverse proxy (e.g., Caddy, Nginx, or `mkcert`) forwarding HTTPS `:443`/`:3443` to Next.js `:3000` and FastAPI `:8000`, and update `NEXT_PUBLIC_API_BASE_URL` and `CORS_ORIGINS` accordingly.
- **Android / iOS LAN Testing:** Bind servers to `0.0.0.0`, connect mobile device to the same Wi-Fi, allow ports `3000`/`8000` in Windows Firewall, and access via HTTPS reverse proxy for `navigator.geolocation` and `MediaRecorder`.

---

## 10. Verified Geographical Data Sources

| Dataset | Source | License / Notes | Current DB Count |
| :--- | :--- | :--- | :--- |
| Tiruchengode Municipality (33 Wards) | [tnurbantree.tn.gov.in](https://www.tnurbantree.tn.gov.in/thiruchengode/population-2/) | Public Government Portal | `33` wards |
| AC-096 Local Bodies & 24 Gram Panchayats | [namakkal.nic.in](https://namakkal.nic.in/elections-2026/) | Public Government Portal | `3` local bodies, `24` villages |
| Tiruchengode Named Roads (Bounded Overpass) | [openstreetmap.org](https://www.openstreetmap.org/) | `ODbL 1.0` (`© OpenStreetMap contributors`) | `12` streets (`is_verified=False` pending ward polygons) |
| GIS Reference Portal | [tngis.tn.gov.in](https://tngis.tn.gov.in/) | Public Government GIS Portal | Ward polygons pending import |

---

## 11. Security & Privacy Practices
- **Authentication & RBAC:** `bcrypt` password hashing, `HS256` JWTs, invitation-only staff/admin creation, and strict role checks (`citizen`, `staff`, `admin`).
- **Private Storage:** Uploaded attachments are stored outside webroot with UUID filenames and served only via authenticated owner/staff/admin endpoints.
- **Public Tracking Privacy:** `/tickets/track` requires ticket number + mobile verification and excludes `is_internal=True` staff remarks.
- **Rate Limiting:** Sliding-window per-IP limits on `/auth/login`, `/tickets`, `/tickets/track`, and `/voice/process`.

---

## 12. Testing & Verified Results

```powershell
# Backend test suite
cd backend
$env:PYTHONPATH="."; pytest -v

# Frontend typecheck & production build
cd frontend
npm run typecheck
npm run build
```

- **Backend (`pytest -v`):** **8/8 passed** (`test_auth_rbac.py`, `test_geography_reference.py`, `test_health.py`, `test_portal_workflows.py`, `test_staff_provisioning.py`).
- **Frontend (`tsc --noEmit` & `next build`):** **Passed** (0 errors, 9/9 static pages).
- **Responsive Chromium Audit:** **Passed** across 14 viewports (`320×568` to `3840×2160`) on `/`, `/track`, and `/staff/login`. *(Firefox, WebKit, and physical Android/iOS devices have not yet been tested locally.)*

---

## 13. Contributing & Maintainer
- **Repository:** [https://github.com/Gowshick017/TVK-MAKKAL-SEVAI](https://github.com/Gowshick017/TVK-MAKKAL-SEVAI)
- **Maintainer:** Gowshick (`gowshi017@gmail.com`)
- **Engineering Rules:** See [AGENTS.md](AGENTS.md), [IMPLEMENTATION_PLAN.md](IMPLEMENTATION_PLAN.md), and [PROGRESS.md](PROGRESS.md).
