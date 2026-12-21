# PROGRESS.md — TVK Makkal Sevai (Tiruchengode 96)

## Current Status
- **Active Phase:** Official Public Datasets, Open-Source Voice (FFmpeg + Faster-Whisper), Geography/Reference APIs & Provenance — Verified
- **Next Phase:** Phase 7 (Redis, Celery, Notifications) & Phase 8 (Full E2E/Load Testing)

---

## Verified Dataset Counts (`tvk_tiruchengode` MySQL 8.0)
- **Constituencies:** `1` (`AC-096 Tiruchengode`, Namakkal District)
- **Local Bodies:** `3` (`Tiruchengode Municipality`, `Tiruchengode Panchayat Union`, `Mallasamudram Town Panchayat`)
- **Municipal Wards:** `33` (`Ward 1`–`Ward 33` under `Tiruchengode Municipality`)
- **Rural Gram Panchayats (Villages):** `24` (under `Tiruchengode Panchayat Union`)
- **OSM Streets:** `12` unique named roads imported via bounded Overpass API (`11.355,77.875,11.405,77.925`) — retained with `is_verified=False` / `ward_id=None` for staff review because official ward boundary polygons are not yet imported.
- **Categories:** `11` active Needs categories + `12` active Complaint grievances (`54` total rows including legacy deactivated rows preserved for FK integrity).
- **Data Sources (`data_sources`):** `4`
  1. `Tamil Nadu Urban Tree — Tiruchengode Municipality` (`https://www.tnurbantree.tn.gov.in/thiruchengode/population-2/`, Public Government Portal)
  2. `Namakkal District Official Portal` (`https://namakkal.nic.in/elections-2026/`, Public Government Portal)
  3. `TNGIS Tamil Nadu` (`https://tngis.tn.gov.in/`, Public Government GIS Portal)
  4. `OpenStreetMap` (`https://www.openstreetmap.org/`, `ODbL 1.0` — `© OpenStreetMap contributors`)

## Missing / Pending Geographical & Media Records
- **Minister Portrait (`public/images/kg-arunraj.webp`):** Checked `https://commons.wikimedia.org/wiki/File:Kg_arunraj.png` and `K. G. Arunraj` Wikipedia page (`pageid: 83109845`) — file is missing (`-1: missing`), so no open-licensed portrait was downloaded. `HeroSection.tsx` displays verified bilingual minister profile (`Dr. K. G. Arunraj`, `Hon'ble Minister for Health, Medical Education and Family Welfare`, `Tiruchengode MLA (96)`, `Namakkal District`) with an accessible portrait frame ready for an authorized `public/images/kg-arunraj.webp`.
- **Municipal Ward Boundary Polygons:** `wards.boundary_geojson` is currently `NULL` (awaiting official TNGIS / municipal GeoJSON polygons). Until imported, OSM streets are not randomly assigned to wards and remain `is_verified=False`.
- **Town Panchayat Wards / Additional Blocks:** `Mallasamudram Town Panchayat` wards and neighboring Elachipalayam block villages can be added via Admin Geography or an updated verified dataset.

## Verification Results
- **Migrations:** `0004_data_sources_and_provenance (head)` applied cleanly to `tvk_tiruchengode`.
- **Backend (`pytest -v`):** **8 passed** (`test_auth_rbac.py`, `test_geography_reference.py`, `test_health.py`, `test_portal_workflows.py`, `test_staff_provisioning.py`).
- **Frontend (`npm run typecheck` & `npm run build`):** **Passed** (0 errors, 9/9 static pages generated).
- **Local Login Recovery (2026-12-21):** Applied Alembic migrations `0001`–`0004` to the local SQLite database and verified staff login successfully through both the backend and the Next.js `/api/v1` proxy.
- **Browser & Responsive Verification (`http://127.0.0.1:3000`):** **Passed** across all 14 viewports (`320×568`, `360×800`, `375×667`, `390×844`, `430×932`, `768×1024`, `820×1180`, `1024×768`, `1280×720`, `1366×768`, `1440×900`, `1920×1080`, `2560×1440`, `3840×2160`) on `/` and `320×568` / `1280×720` on `/track` and `/staff/login` (zero horizontal overflow, working mobile menu, `16px` mobile inputs, `44px` touch targets, `env(safe-area-inset-*)`, `prefers-reduced-motion`, dynamic `MediaRecorder` MIME detection).
- **Remaining Limitations:** Multi-viewport browser audit ran in Chromium; Firefox, WebKit, and physical Android/iOS devices were not tested in this local Windows environment.

## Startup Commands
```powershell
# Backend API (port 8000)
cd backend
& "D:\tvk-dev\venv\Scripts\uvicorn.exe" app.main:app --host 127.0.0.1 --port 8000

# Frontend Production Server (port 3000)
cd frontend
npm run start -- -H 127.0.0.1 -p 3000
```
