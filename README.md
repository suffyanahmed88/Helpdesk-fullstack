# Helpdesk — Customer Support SaaS (MVP)

A production-quality customer support / helpdesk platform: customers open tickets, agents work a shared inbox, admins manage the team and watch analytics. Built as a portfolio-grade MVP — real business logic (SLA tracking, RBAC, customer data isolation, notifications, activity timelines), clean layered architecture, and a premium SaaS UI.

> No Docker, Redis, Celery, WebSockets, or Kubernetes. Everything runs directly on your machine: FastAPI + PostgreSQL for the API, Next.js for the UI. Notifications and "real-time" updates are database-backed and polled, not pushed.

---

## Table of contents

- [Feature overview](#feature-overview)
- [Architecture](#architecture)
- [Tech stack](#tech-stack)
- [Database design](#database-design)
- [API reference](#api-reference)
- [Local setup](#local-setup)
- [Environment variables](#environment-variables)
- [Seed data & demo accounts](#seed-data--demo-accounts)
- [Testing](#testing)
- [Security](#security)
- [Design decisions](#design-decisions)
- [Future improvements](#future-improvements)

---

## Feature overview

- **Auth & RBAC** — JWT auth, bcrypt password hashing, three roles (`ADMIN`, `AGENT`, `CUSTOMER`), enforced server-side on every route.
- **Tickets** — full lifecycle `OPEN → IN_PROGRESS → WAITING_CUSTOMER → RESOLVED → CLOSED`, priority (`LOW`/`MEDIUM`/`HIGH`/`URGENT`), category, tags, assignment.
- **Inbox** — search, status/priority/category/agent filters, sorting, pagination.
- **Conversation** — customer/agent replies plus **internal notes** that are never returned to customer accounts (enforced in the service layer, not just the UI).
- **SLA** — deadline computed at creation from priority (`LOW` 48h / `MEDIUM` 24h / `HIGH` 8h / `URGENT` 2h), live badges for on-track / due-soon / overdue.
- **Customers & Agents** — customer profiles with ticket counts, agent directory with live open-ticket workload, admin can create/deactivate agents.
- **Dashboard** — KPIs (total/open/pending/resolved/overdue, avg first-response & resolution time) plus Recharts visualizations (tickets over time, by status, by priority, agent workload).
- **Notifications** — DB-backed, generated on assignment, customer reply, agent reply, status change, and SLA breach; unread badge, mark-as-read.
- **Activity timeline** — every state change (created, assigned, status/priority changed, reply, note, tag, resolved) recorded per ticket.
- **Global search** — `⌘K` / `Ctrl+K` command palette across tickets, customers, and agents (backend-driven, role-scoped).
- **Premium UI** — shadcn/ui, Tailwind, dark/light mode, skeleton loaders, empty states, toasts, tooltips, fully responsive.

---

## Architecture

```mermaid
flowchart LR
    subgraph Client["Browser"]
        UI["Next.js App Router UI\nTanStack Query + shadcn/ui"]
    end

    subgraph API["FastAPI backend"]
        Routes["API routes\n(app/api/v1)"]
        Services["Services\n(business logic, SLA, RBAC)"]
        Repos["Repositories\n(SQLAlchemy queries)"]
    end

    DB[("PostgreSQL")]

    UI -- "JWT bearer auth\nJSON over HTTPS" --> Routes
    Routes --> Services
    Services --> Repos
    Repos --> DB

    Services -. "writes" .-> Notif["notifications table"]
    Services -. "writes" .-> Activity["activity_logs table"]
```

**Backend layering** — routes never touch the database directly:

```
app/api/v1/*      → request/response handling, auth dependency injection
app/services/*    → business rules: SLA math, RBAC checks, notification/activity side-effects
app/repositories/* → SQLAlchemy queries, no business logic
app/models/*      → ORM models
app/schemas/*     → Pydantic v2 request/response contracts
```

**Frontend** — Next.js App Router, client components with TanStack Query for server state (no server actions/RSC data fetching, since the backend is a separate FastAPI service). Auth token + user are persisted to `localStorage` and attached as a Bearer header by a small fetch wrapper (`lib/api-client.ts`); a 401 anywhere clears the session and redirects to `/login`.

---

## Tech stack

| Layer | Choice |
|---|---|
| Frontend | Next.js 16 (App Router), TypeScript, Tailwind CSS v4, shadcn/ui (Base UI primitives), TanStack Query, React Hook Form + Zod, Recharts |
| Backend | Python 3.12+, FastAPI, Pydantic v2, SQLAlchemy 2 (typed models), Alembic, PostgreSQL |
| Auth | JWT (python-jose), bcrypt (passlib) |
| Testing | pytest + FastAPI `TestClient` |

---

## Database design

Tables: `users`, `customers`, `tickets`, `ticket_messages`, `tags`, `ticket_tags`, `notifications`, `activity_logs` — all UUID primary keys, `created_at`/`updated_at` timestamps, foreign keys with sensible `ON DELETE` behavior, and indexes on frequently-filtered columns (`status`, `priority`, `category`, `assigned_agent_id`, `customer_id`, `is_read`).

```mermaid
erDiagram
    USERS ||--o| CUSTOMERS : "has profile"
    USERS ||--o{ TICKETS : "assigned to"
    CUSTOMERS ||--o{ TICKETS : "owns"
    TICKETS ||--o{ TICKET_MESSAGES : "has"
    TICKETS ||--o{ ACTIVITY_LOGS : "has"
    TICKETS }o--o{ TAGS : "tagged with"
    USERS ||--o{ NOTIFICATIONS : "receives"
    USERS ||--o{ TICKET_MESSAGES : "authors"
```

`users` holds every login (admin/agent/customer share one table + `role` enum); `customers` is a 1:1 extension row for customer-only profile data (company). This keeps auth simple while letting the customer profile grow independently.

---

## API reference

Base path: `/api/v1`. All routes except `/auth/*` and `/health` require `Authorization: Bearer <token>`.

| Method | Path | Access | Notes |
|---|---|---|---|
| POST | `/auth/register` | public | creates a `CUSTOMER` account |
| POST | `/auth/login` | public | |
| GET | `/tickets` | all (scoped) | filters: `status`, `priority`, `category`, `assigned_agent_id`, `customer_id`, `q`, pagination, sort |
| POST | `/tickets` | customer | |
| GET | `/tickets/{id}` | owner / staff | |
| PATCH | `/tickets/{id}` | staff | status/priority/category/assignment/tags |
| GET/POST | `/tickets/{id}/messages` | owner / staff | `is_internal` notes hidden from customers |
| GET | `/tickets/{id}/activity` | owner / staff | |
| GET | `/customers`, `/customers/{id}` | staff | |
| GET/POST | `/agents` | staff read / admin write | |
| PATCH | `/agents/{id}/deactivate` | admin | |
| GET | `/notifications`, `/notifications/unread-count` | self | |
| PATCH | `/notifications/{id}/read` | self | |
| GET | `/activity` | staff | recent activity across all tickets |
| GET | `/analytics` | staff | dashboard KPIs + chart series |
| GET | `/search?q=` | all (scoped) | tickets/customers/agents |
| GET | `/health` | public | |

Interactive docs: `http://localhost:8000/docs` once the backend is running.

---

## Local setup

No Docker. Two processes: PostgreSQL (already running as a service in this environment), the FastAPI backend, and the Next.js frontend.

### 1. Database

Create a database and update the connection string:

```sql
CREATE DATABASE helpdesk;
```

### 2. Backend

```bash
cd backend
python -m venv .venv
.venv\Scripts\activate        # Windows
# source .venv/bin/activate   # macOS/Linux

pip install -r requirements.txt

copy ..\.env.example .env     # then edit DATABASE_URL / JWT_SECRET_KEY
alembic upgrade head
python -m app.seed            # optional but recommended — populates demo data
uvicorn app.main:app --reload
```

Backend runs at `http://localhost:8000` (docs at `/docs`).

### 3. Frontend

```bash
cd frontend
npm install
npm run dev
```

Frontend runs at `http://localhost:3000`.

> **Note on this build**: the code was written and compiled/type-checked (`npm run build` passes, backend imports and non-DB test suite pass) without a live database connection available in this environment. Running `alembic upgrade head` and `python -m app.seed` against your own PostgreSQL instance is required before first use — see [Seed data](#seed-data--demo-accounts) below.

---

## Environment variables

See `.env.example` at the repo root. Copy the backend values into `backend/.env` and the frontend value into `frontend/.env.local`.

| Variable | Used by | Description |
|---|---|---|
| `DATABASE_URL` | backend | SQLAlchemy/psycopg connection string |
| `JWT_SECRET_KEY` | backend | sign/verify JWTs — set a long random value in production |
| `JWT_ALGORITHM` | backend | default `HS256` |
| `ACCESS_TOKEN_EXPIRE_MINUTES` | backend | default 1440 (24h) |
| `CORS_ORIGINS` | backend | comma-separated allowed origins |
| `NEXT_PUBLIC_API_URL` | frontend | e.g. `http://localhost:8000/api/v1` |

---

## Seed data & demo accounts

`python -m app.seed` (run from `backend/`) creates 1 admin, 3 agents, 5 customers, 18+ tickets across every status/priority/category with realistic conversations, tags, notifications, and activity history — the dashboard looks populated immediately.

All seeded accounts use the password **`Password123!`**:

- Admin — `admin@helpdesk.io`
- Agents — `agent1@helpdesk.io`, `agent2@helpdesk.io`, `agent3@helpdesk.io`
- Customers — `elena@brightpath.io`, `sam@nimbuscloud.com`, `wei@forgeworks.dev`, `nadia@lumenretail.com`, `tom@haloenergy.co`

---

## Testing

```bash
cd backend
# tests run against DATABASE_URL / TEST_DATABASE_URL (defaults to helpdesk_test on localhost)
pytest
```

22 tests cover: registration/login, inactive-account rejection, RBAC on every write route, customer ticket isolation (a customer cannot read/list another customer's ticket), ticket CRUD, status/priority transitions with activity logging, assignment + notification side-effects, internal notes being hidden from customers, `WAITING_CUSTOMER → IN_PROGRESS` auto-transition on customer reply, SLA deadline math for all four priorities, and search result scoping by role.

Each test run drops and recreates the schema against a real Postgres database (`Base.metadata.create_all`), so no separate migration step is needed for tests.

---

## Security

- Passwords hashed with bcrypt (`passlib`), never logged or returned.
- JWT bearer auth; tokens carry `sub` (user id) and `role`, verified on every request via a FastAPI dependency.
- RBAC enforced in the **service layer** (not just route decorators), so a bug in one route can't silently bypass authorization for the underlying operation.
- Customer data isolation: a `CUSTOMER` role can only ever query/mutate tickets tied to their own `customer_id` — enforced both in the list-filter path and the single-ticket access check, so a customer cannot list *or* directly fetch another customer's ticket by guessing its ID.
- Internal notes are filtered out of the messages query for customer roles at the repository level, not hidden client-side.
- CORS restricted to configured origins.
- Global exception handler returns a generic `Internal server error` for unhandled exceptions — no stack traces or internals leak to clients; the real trace is logged server-side.
- Secrets (`JWT_SECRET_KEY`, `DATABASE_URL`) come from environment variables, never hardcoded; `.env` is git-ignored.

---

## Design decisions

- **Users vs. customers as separate tables** — one `users` table handles auth/identity for all three roles; `customers` is a thin 1:1 extension for customer-only fields (company). Keeps auth logic uniform while letting the customer profile evolve independently.
- **Shared agent inbox, not per-agent silos** — any agent or admin can see and act on any ticket (matching how Zendesk/Intercom's default queue works), with `assigned_agent_id` as an ownership hint rather than a hard access boundary. Only customers are hard-isolated to their own data.
- **SLA overdue notifications without a scheduler** — since Celery/cron-style workers are out of scope, SLA breaches are detected lazily: whenever a ticket is fetched or the inbox is listed by staff, the service checks the deadline and fires a one-time `SLA_OVERDUE` notification if it hasn't already been sent for that ticket. This avoids a background worker while still surfacing breaches promptly in normal usage.
- **Notifications & activity are polled, not pushed** — no WebSockets per the constraints; the unread-count badge polls every 30s, which is more than sufficient for a support inbox's actual update cadence.
- **Ticket detail is a dedicated route, not a split pane** — simpler routing/back-button behavior and works cleanly on mobile, at the cost of one extra navigation compared to a 3-pane Zendesk-style layout.

---

## Future improvements

- Email notifications (would need an outbound mail provider) alongside in-app ones.
- File attachments on ticket messages.
- Per-agent ticket visibility scoping (teams/queues) instead of a fully shared inbox.
- Saved views / custom filters for the inbox.
- Optimistic UI updates for status/priority changes instead of refetch-on-mutate.
- Rate limiting on auth endpoints.
