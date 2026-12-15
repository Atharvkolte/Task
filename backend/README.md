# Taskly Backend (FastAPI + Postgres)

Backend API using:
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

## Run backend integration tests

Install the test dependencies and create a dedicated local PostgreSQL database whose name ends in `_test` (for example, `taskly_test`). The test fixture runs `alembic upgrade head` against that database. It rejects non-local database hosts and database names without the `_test` suffix.

```powershell
cd backend
uv pip install -r requirements-test.txt
$env:TEST_DATABASE_URL = "postgresql+asyncpg://postgres:YOUR_PASSWORD@localhost:5432/taskly_test"
.venv\Scripts\python.exe -m pytest -q
```

The integration tests cover migrations, default list seeding, todo CRUD and filters, repeating tasks, calendar ranges, habit entries and notes, CSRF protection, and two-user data isolation.

## Auth endpoints (cookie-based)

- `GET /api/auth/csrf` – sets CSRF cookie and returns token
- `POST /api/auth/register` – register (sets auth cookies)
- `POST /api/auth/login` – login (sets auth cookies)
- `POST /api/auth/refresh` – rotates refresh token and issues new cookies
- `POST /api/auth/logout` – revokes refresh token and clears cookies
- `GET /api/auth/me` – current user

For state-changing requests (`POST`/etc.), send header `X-CSRF-Token` with the value of the `taskly_csrf` cookie.

## Todo endpoints

Every endpoint requires an authenticated session. State-changing requests also require the CSRF header.

- `GET/POST /api/lists` – list or create task lists
- `PATCH/DELETE /api/lists/{list_id}` – rename/reorder or delete a list (deleting it cascades to its tasks)
- `POST /api/lists/{list_id}/toggle-all` – toggle completion for all tasks in a list
- `GET/POST /api/tasks` – list or create tasks; list queries accept `list_id`, `completed`, `from`, and `to`
- `PATCH/DELETE /api/tasks/{task_id}` – update or delete a task
- `POST /api/tasks/{task_id}/toggle` – complete a task or advance a repeating task
- `DELETE /api/tasks/completed` – delete all of the current user's completed tasks
- `POST /api/tasks/{task_id}/subtasks` – add a subtask
- `PATCH /api/tasks/{task_id}/subtasks/{subtask_id}` – update a subtask

Task payloads use snake_case fields (`list_id`, `due_date`, `reminder_at`, and `duration_minutes`). `due_date` is a date; `reminder_at` must be an ISO datetime with a timezone offset. Requests for another user's list, task, or subtask return 404.

## Habit endpoints

Every endpoint requires an authenticated session. State-changing requests also require the CSRF header.

- `GET /api/habits?from=YYYY-MM-DD&to=YYYY-MM-DD` – list the current user's habits, including entries in the optional inclusive date window
- `POST /api/habits` – create a habit (`type` is `check`, `count`, or `timer`)
- `PATCH/DELETE /api/habits/{habit_id}` – update or delete a habit
- `PUT /api/habits/{habit_id}/entries/{date}` – set that day's non-negative integer `value` (upsert)
- `PUT /api/habits/{habit_id}/entries/{date}/note` – set or clear that day's `note` (creates an entry with value zero if needed)

Entry writes verify habit ownership. Requests for another user's habit return 404. Streak calculations remain a frontend responsibility for now.

## Calendar endpoint

- `GET /api/calendar?from=YYYY-MM-DD&to=YYYY-MM-DD` – return the current user's tasks whose `due_date` falls in the inclusive range. Both dates are required, and `from` must not be after `to`.
- Reschedule through the existing `PATCH /api/tasks/{task_id}` endpoint by updating `due_date` and, when needed, `reminder_at` and `duration_minutes`.

## Notes
- Todo and habit tables are in the migration chain, and the todo endpoints are available.
- Calendar queries are planned for the next backend phase. The frontend still uses local storage until frontend integration and testing are complete.
