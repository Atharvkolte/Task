# Taskly Backend (FastAPI + Postgres)

Production-leaning auth-only backend (for now) using:
- FastAPI
- PostgreSQL + SQLAlchemy 2.0 (async) + asyncpg
- Alembic migrations
- JWT auth stored in secure httpOnly cookies (access + refresh)
- Argon2 password hashing + PyJWT
- CSRF double-submit protection (`taskly_csrf` cookie + `X-CSRF-Token` header)

## Setup (local)

1. Create and activate a virtual env (Python 3.12), then install deps from `requirements.txt` (source of truth):

   ```powershell
   cd backend
   uv venv --python 3.12
   .venv\Scripts\Activate.ps1
   uv pip install -r requirements.txt
   ```

2. Create the Postgres database (local Postgres, no Docker):

   ```powershell
   psql -U postgres -h localhost -p 5432 -c "CREATE DATABASE taskly;"
   ```

   If `psql` is not on PATH, create the `taskly` DB using pgAdmin or your installed Postgres tools.

3. Configure environment:

   - Copy `.env.example` to `.env` (already done if you kept the generated one).
   - Set a strong `JWT_SECRET_KEY`.
   - Confirm `DATABASE_URL` points to your local Postgres `taskly` DB.

4. Run migrations:

   ```powershell
   cd backend
   alembic upgrade head
   ```

5. Start the API:

   ```powershell
   cd backend
   uvicorn backend.main:app --reload --host 127.0.0.1 --port 8000
   ```

API docs: `http://127.0.0.1:8000/docs`

## Auth endpoints (cookie-based)

- `GET /api/auth/csrf` – sets CSRF cookie and returns token
- `POST /api/auth/register` – register (sets auth cookies)
- `POST /api/auth/login` – login (sets auth cookies)
- `POST /api/auth/refresh` – rotates refresh token and issues new cookies
- `POST /api/auth/logout` – revokes refresh token and clears cookies
- `GET /api/auth/me` – current user

For state-changing requests (`POST`/etc.), send header `X-CSRF-Token` with the value of the `taskly_csrf` cookie.

## Notes
- Auth is implemented now (users + refresh token table).
- Todo/calendar/streak DB schema was designed in planning, but only auth tables are migrated/implemented in this pass.
