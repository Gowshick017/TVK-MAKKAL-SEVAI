# Development Setup — TVK Makkal Sevai (Tiruchengode 96)

## Monorepo Layout
- `backend/` — FastAPI, SQLAlchemy 2.0, Alembic, Pydantic v2, Pytest
- `frontend/` — Next.js 15, React 19, TypeScript, Tailwind CSS
- `docs/` — Architecture and operational documentation

## Disk Space & Environment Paths
Because drive `C:` has limited free space, local caches and dependencies are stored on `D:\tvk-dev\`:
- Python virtual environment: `D:\tvk-dev\venv`
- Frontend `node_modules`: junctioned from `frontend\node_modules` to `D:\tvk-dev\node_modules`

## Backend Setup (`MySQL80` -> `tvk_tiruchengode`)
1. Copy `backend/.env.example` to `backend/.env` and set your `DATABASE_URL` and `JWT_SECRET_KEY`.
2. Create the database in `MySQL80` (preserving all existing databases):
   ```sql
   CREATE DATABASE IF NOT EXISTS tvk_tiruchengode
     CHARACTER SET utf8mb4
     COLLATE utf8mb4_unicode_ci;
   ```
3. Run Alembic migrations from `backend/`:
   ```powershell
   & "D:\tvk-dev\venv\Scripts\alembic.exe" upgrade head
   ```
4. Run the API server:
   ```powershell
   & "D:\tvk-dev\venv\Scripts\uvicorn.exe" app.main:app --reload --port 8000
   ```
5. Run backend tests:
   ```powershell
   & "D:\tvk-dev\venv\Scripts\pytest.exe" -v
   ```

## Frontend Setup
1. Copy `frontend/.env.example` to `frontend/.env.local`.
2. Install dependencies (if not already installed):
   ```powershell
   cd frontend
   npm install
   ```
3. Run typecheck, production build, or dev server:
   ```powershell
   npm run typecheck
   npm run build
   npm run dev
   ```
