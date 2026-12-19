# IMPLEMENTATION_PLAN.md — TVK Makkal Sevai (Tiruchengode 96)

## Phased Delivery Roadmap

### Phase 0: Workspace & Environment Baseline (Completed)
- **Status:** Completed & Approved (2026-12-19)
- **Findings:** Workspace initialized greenfield; `MySQL80` running; `C:` has ~214 MB free while `D:` has ~200 GB free.

### Phase 1: Greenfield Monorepo, Backend Foundation, Database Integrity & Security
- Initialize Git and monorepo structure (`backend/`, `frontend/`, `docs/`).
- Scaffold FastAPI backend (Clean Architecture: `core/`, `domain/`, `infrastructure/`, `api/`, `schemas/`, `services/`).
- Configure Python virtual environment (stored on `D:\tvk-dev\venv` to preserve `C:` space) and SQLAlchemy + Alembic targeting MySQL 8.0 (`tvk_tiruchengode`).
- Implement JWT authentication, password hashing (`passlib`/`bcrypt`), and RBAC (`citizen`, `staff`, `admin`).
- Implement environment configuration (`pydantic-settings`), centralized error handling, health checks (`/api/v1/health`), and structured JSON logging.
- Create initial models & Alembic migration: `roles`, `users`, `constituencies`, `local_bodies`, `wards`, `villages`, `streets`, `categories`, `complaints`, `complaint_status_history`.
- Scaffold Next.js (App Router, TypeScript, Tailwind CSS) frontend with API client integration (`node_modules` junctioned to `D:\tvk-dev\node_modules`).
- Add Pytest automated backend tests and verify Next.js production build.

### Phase 2: Responsive Bilingual Frontend & Advanced UI/UX
- Upgrade Next.js with shadcn/ui, Motion, TanStack Query, Zustand, Zod, and `next-intl` (Tamil `ta` & English `en`).
- Implement accessible, mobile-first citizen and staff layouts with bilingual switching.
- Verify with TypeScript typecheck, Vitest, and Next.js production build.

### Phase 3: Verified Tiruchengode Constituency, Ward, Street, Panchayat & GIS Management
- Model constituency (AC 96), municipalities/town panchayats, wards, village panchayats, and streets with verified data ingestion scripts (no hardcoded unverified data).
- Integrate MySQL Spatial, GeoJSON, OpenStreetMap, and MapLibre interactive maps.
- Verify spatial queries and map rendering.

### Phase 4: Needs, Complaints, Voice Recording, Private Attachments, Ticket Generation & Citizen Tracking
- Implement citizen grievance/need submission (text, bilingual categories, voice recording upload, private S3-compatible pre-signed attachments).
- Generate unique tracking IDs and public/authenticated citizen status tracking timeline.

### Phase 5: Staff/Admin Dashboards, RBAC, Assignment, Escalation, Status History & Analytics
- Implement role-based access control (Citizen, Volunteer/Ward Coordinator, Staff, Admin/MLA Office).
- Build assignment, SLA-based escalation, immutable audit/status history, and constituency analytics dashboards.

### Phase 6: LangGraph AI Orchestrator & Human-in-the-Loop Governance
- Implement configurable LLM provider, Faster-Whisper voice transcription, multilingual embeddings, and Qdrant RAG.
- Build LangGraph agents: Voice, Classification, Translation (ta/en), Duplicate Detection, Routing, and Reporting.
- Enforce human-approval checkpoints before consequential state changes.

### Phase 7: Redis, Celery, Notification Automation & Real-Time Updates
- Integrate Redis + Celery workers for async AI pipelines, media processing, and scheduled digests.
- Implement WebSockets for live dashboard/ticket updates and multi-channel notifications (OTP, WhatsApp, SMS, Email, FCM).

### Phase 8: Functional, Integration, Security, Accessibility & Load Testing
- Execute full-stack test suite: Pytest, Vitest, Playwright (E2E + WCAG accessibility), security/OWASP checks, and k6 load tests.

### Phase 9: Production Deployment, Monitoring, Backups & Documentation
- Finalize Dockerfiles, Compose/orchestration, Nginx reverse proxy, Cloudflare config, GitHub Actions CI/CD, Prometheus/Grafana dashboards, automated MySQL/S3 backups, and operational runbooks.
