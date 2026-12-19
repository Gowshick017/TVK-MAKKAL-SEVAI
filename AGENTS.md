# AGENTS.md — TVK Makkal Sevai (Tiruchengode Constituency 96)

Persistent project context and engineering rules for all AI agents and contributors working in this repository.

## Project Overview
- **Name:** TVK Makkal Sevai – Tiruchengode Constituency (96)
- **Objective:** Build a fresh, secure, scalable, AI-powered constituency grievance management platform with an original, modern, bilingual (Tamil / English) interface.
- **Functional Reference:** `https://tvkcm.com/`

## Core Engineering Rules
1. **Audit before modifying:** Inspect existing files, schemas, and tests before making changes.
2. **Preserve compatibility:** Maintain working features, database records, and API contracts.
3. **Reuse & modularity:** Follow Clean Architecture, SOLID, DRY, and modular design. Avoid unnecessary rewrites or blind dependency upgrades.
4. **Zero hardcoded secrets or unverified data:** Never hardcode credentials, API keys, or unverified constituency/ward/panchayat data.
5. **Non-destructive migrations:** Always use non-destructive Alembic migrations for schema changes.
6. **Human-in-the-loop AI:** Consequential AI decisions (routing overrides, escalations, official responses, closures) require explicit human approval.
7. **Phased execution:** Implement one phase at a time. Run relevant tests, builds, and validations after every phase, and update `PROGRESS.md`.

## Target Architecture Stack
- **Frontend:** Next.js, React, TypeScript, Tailwind CSS, shadcn/ui, Motion, TanStack Query, Zustand, Zod, `next-intl`
- **Backend:** FastAPI, Python, Pydantic, SQLAlchemy, Alembic
- **Databases:** MySQL 8.0 (primary + MySQL Spatial), Redis (cache/broker), Qdrant (vector search)
- **AI / ML:** LangGraph, Faster-Whisper, multilingual embeddings, RAG, configurable LLM provider
- **GIS:** MapLibre, OpenStreetMap, GeoJSON, MySQL Spatial
- **Async & Comms:** Celery, WebSockets, OTP, WhatsApp, SMS, Email, FCM
- **Storage:** Private S3-compatible object storage
- **DevOps & Observability:** Docker, Nginx, GitHub Actions, Cloudflare, Prometheus, Grafana
- **Testing:** Pytest, Playwright, Vitest, k6

## Environment Baseline (2026-12-19)
- **OS:** Windows (`C:\Users\gowshick\OneDrive\Desktop\Tiruchengode`)
- **Runtimes:** Node.js `v24.15.0`, npm `11.17.0`, Python `3.10.10`, pip `26.3`, Git `2.54.0`
- **Services:** `MySQL80` Windows service (`Running`), `MySQl84` (`Stopped`), Docker `29.7.2` (daemon currently stopped)
- **Blockers:** Workspace initialized empty (no existing source/DB config found); low disk space on `C:` (~235 MB free).
