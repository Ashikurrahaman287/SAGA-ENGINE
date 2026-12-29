# SAGA Engine — Technology Stack

**Document:** TECH_STACK.md  
**Project:** SAGA Engine  
**Repository:** `Ashikurrahaman287/SAGA-ENGINE`  
**Status:** Architecture Specification  
**Version:** 1.0

---

## 1. Purpose

This document defines the official technology stack for SAGA Engine.

The objective is to establish a secure, maintainable and cost-conscious system that supports:

- A modern web-based administration dashboard.
- Multiple authorized Telegram user accounts.
- Telegram communication through MTProto.
- A locally hosted background worker.
- Cloud-hosted application data.
- Reliable job processing.
- Secure account session management.
- Future scalability without unnecessary infrastructure.

Technology choices must align with the system architecture and project requirements.

## 2. Technology Overview

| Layer | Technology | Responsibility |
|---|---|---|
| Frontend | Next.js | Admin dashboard |
| UI Language | TypeScript | Type safety |
| UI Library | React | Component-based interface |
| Styling | Tailwind CSS | Responsive styling |
| UI Components | shadcn/ui | Reusable interface components |
| Icons | Lucide React | Interface icons |
| Backend | Supabase | Application backend |
| Database | PostgreSQL | Persistent application data |
| Authentication | Supabase Auth | Administrator login |
| Database Security | PostgreSQL RLS | Data access control |
| Worker | Python | Background execution |
| Telegram Client | Telethon | Telegram MTProto integration |
| Worker Runtime | Docker | Isolated worker execution |
| Orchestration | Docker Compose | Local service management |
| Deployment | Vercel | Next.js hosting |
| Version Control | Git + GitHub | Source control |
| Development Assistant | GitHub Copilot | AI-assisted development |

## 3. Frontend Stack

### 3.1 Next.js

**Technology:** Next.js with App Router  
**Language:** TypeScript

Next.js will power the SAGA Engine administration dashboard.

Responsibilities:

- Application routing.
- Server-side rendering where appropriate.
- Dashboard page rendering.
- Authentication-aware application layouts.
- Server-side data access.
- Secure API endpoints when necessary.
- Frontend performance optimization.

Use the App Router architecture.

Avoid introducing a separate frontend framework.

### 3.2 React

React will be used for:

- Reusable components.
- Interactive dashboard elements.
- Forms.
- Tables.
- Modals and dialogs.
- Campaign creation workflows.
- Execution monitoring interfaces.

Prefer small, focused components over large components containing unrelated business logic.

### 3.3 TypeScript

TypeScript is mandatory for dashboard development.

Requirements:

- Enable strict type checking.
- Avoid unnecessary `any`.
- Define reusable interfaces and types.
- Validate external data at runtime.
- Use generated Supabase database types where practical.

### 3.4 Tailwind CSS

Tailwind CSS will handle application styling.

The interface should be:

- Responsive.
- Consistent.
- Accessible.
- Lightweight.
- Suitable for desktop-first administration with mobile support.

Use design tokens and reusable component patterns instead of scattered styling values.

### 3.5 shadcn/ui

Use shadcn/ui for common dashboard components.

Expected components include:

- Button
- Input
- Select
- Dialog
- Dropdown Menu
- Tabs
- Table
- Card
- Badge
- Tooltip
- Alert Dialog
- Toast / Sonner
- Sheet
- Sidebar
- Skeleton
- Command

Components should be customized to match the SAGA Engine design system.

### 3.6 Lucide React

Use Lucide React for interface icons.

Avoid mixing multiple icon libraries unless a documented requirement exists.

## 4. Backend Stack

### 4.1 Supabase

Supabase will serve as the managed backend platform.

It will provide:

- PostgreSQL database.
- Administrator authentication.
- Row Level Security.
- Secure database functions.
- Realtime subscriptions where useful.
- Database backups according to the selected plan.

Supabase will not execute the local Telegram worker.

### 4.2 PostgreSQL

PostgreSQL is the primary durable data store.

It will store:

- Administrator profile.
- Telegram account metadata.
- Telegram group metadata.
- Account-to-group relationships.
- Message templates and versions.
- Campaign definitions.
- Campaign target snapshots.
- Delivery jobs.
- Delivery logs.
- Worker heartbeat records.
- Audit events.

Database requirements:

- Foreign key constraints.
- Appropriate indexes.
- Unique constraints where needed.
- Transaction-safe operations.
- Explicit timestamps.
- Controlled state transitions.
- RLS on exposed application tables.

### 4.3 Supabase Auth

Supabase Auth will manage administrator authentication.

Initial system model:

- One administrator.
- No public registration.
- Protected dashboard routes.
- Secure session handling.
- Logout and session expiration.

Telegram account authentication is separate from dashboard authentication.

## 5. Telegram Integration Stack

### 5.1 Python

Python will power the local background worker.

Reasons:

- Mature Telegram MTProto ecosystem.
- Suitable asynchronous programming support.
- Strong Docker compatibility.
- Straightforward integration with PostgreSQL-backed services.
- Good testing and monitoring ecosystem.

Use a supported Python release and pin the exact runtime version in the worker configuration.

### 5.2 Telethon

Telethon will be the primary Telegram client library.

It will handle:

- Telegram account authentication.
- Authorized account connections.
- Group and channel information retrieval.
- Message sending.
- Telegram API responses.
- FloodWait handling.
- Account connection status.

Telegram integration must follow Telegram's platform requirements and respect account restrictions.

Do not implement mechanisms intended to bypass Telegram limits or account restrictions.

### 5.3 Asynchronous execution

Use Python's `asyncio` for concurrent worker operations.

Design principles:

- Reuse Telegram clients where appropriate.
- Avoid creating unnecessary connections.
- Limit concurrency per account.
- Respect Telegram rate limits.
- Handle cancellation safely.
- Avoid uncontrolled parallel sending.

Initial account concurrency must be conservative and configurable.

## 6. Worker Infrastructure

### 6.1 Docker

Docker will isolate the Telegram worker from the Windows host environment.

Responsibilities:

- Package the Python application.
- Install pinned dependencies.
- Run the worker.
- Mount persistent session storage.
- Load runtime configuration.
- Support health checks.

### 6.2 Docker Compose

Docker Compose will manage the local worker runtime.

Initial architecture should support a single worker service.

Example conceptual services:

| Service | Initial status |
|---|---|
| `telegram-worker` | Required |
| `redis` | Optional, disabled initially |

The worker should use an appropriate restart policy and persistent storage.

### 6.3 Redis

Redis is not mandatory for the MVP.

The initial queue architecture will use Supabase as the durable job ledger.

Redis may be introduced later for:

- High-volume transient queue operations.
- Caching.
- Rate-control coordination.
- Short-lived coordination state.

Do not introduce Redis merely because it is commonly used in background-processing systems.

## 7. Deployment Stack

### 7.1 Vercel

Vercel will host the Next.js dashboard.

Responsibilities:

- Build and deploy the frontend.
- Serve dashboard pages.
- Run supported server-side Next.js functions.
- Provide deployment previews.
- Manage environment variables.

The local Telegram worker must not depend on Vercel functions remaining alive.

### 7.2 Local Windows Environment

The Telegram worker will run on the administrator's Windows 11 Home laptop through Docker Desktop.

Requirements:

- Docker Desktop installed and operational.
- Docker Compose available.
- Reliable internet connection.
- Laptop configured to avoid sleep while plugged in during operation.
- Persistent protected session storage.
- Automatic container restart.
- Regular backups.

The dashboard can remain accessible while the worker is offline. However, Telegram jobs cannot execute until the worker reconnects.

### 7.3 Supabase Hosting

Supabase will provide the managed database and authentication services.

The worker will connect to Supabase using its dedicated restricted credentials.

The frontend must never receive worker-only credentials.

## 8. Data Validation

### Frontend

Use:

- Zod for runtime validation.
- React Hook Form for form state.
- `@hookform/resolvers` for validation integration.

Use schemas for:

- Account input.
- Group information.
- Message content.
- Campaign configuration.
- Application settings.

### Worker

Use Pydantic for Python-side data validation and configuration management.

Validate all job payloads received from Supabase before execution.

Validation must occur at both the frontend and worker boundaries. Frontend validation alone is not a security control.

## 9. Testing Stack

### Frontend

Recommended tools:

- Vitest for unit tests.
- React Testing Library for component tests.
- Playwright for end-to-end testing.

### Worker

Recommended tools:

- pytest for unit and integration tests.
- pytest-asyncio for asynchronous tests.
- Mock Telegram clients for isolated testing.

### Backend

Use Supabase local development and database testing where appropriate.

Test:

- RLS policies.
- Database constraints.
- Job claiming.
- State transitions.
- Worker authorization.
- Error handling.

Automated tests must not send real Telegram messages to production recipients.

## 10. Logging and Monitoring

### Frontend

Use structured application error handling.

Avoid exposing internal credentials or sensitive account information in browser logs.

### Worker

Use Python's standard logging infrastructure with structured output where practical.

Monitor:

- Worker startup and shutdown.
- Supabase connectivity.
- Telegram account connection status.
- Job claiming.
- Job execution.
- FloodWait responses.
- Delivery outcomes.
- Unexpected failures.

### Database

Store application-level operational logs and audit events with suitable retention controls.

Do not store Telegram session contents, authentication codes, API hashes or encryption keys in ordinary logs.

## 11. Dependency Management

### Frontend

Use npm as the initial package manager.

Requirements:

- Commit the lockfile.
- Use reproducible installs.
- Avoid duplicate dependencies.
- Review package updates.
- Run security audits periodically.

### Python

Use a pinned dependency configuration.

Requirements:

- Pin production dependencies.
- Maintain a reproducible worker environment.
- Review security advisories.
- Avoid unnecessary libraries.

### Version Policy

Exact dependency versions must be recorded in package manifests and lockfiles.

Before introducing or upgrading a major dependency:

1. Check compatibility.
2. Review migration requirements.
3. Run existing tests.
4. Update documentation if architecture changes.
5. Record important decisions in the changelog.

## 12. Technologies Not Required Initially

The following are intentionally excluded from the MVP unless a concrete requirement emerges:

| Technology | Reason |
|---|---|
| Railway | Worker runs locally |
| Render | No hosted worker required |
| Kubernetes | Excessive operational complexity |
| Kafka | Unnecessary for initial workload |
| Celery | Initial worker queue is simpler |
| Redis | Optional, not initially required |
| Separate Node.js backend | Next.js and Supabase cover initial needs |
| Microservices platform | One dashboard and one worker are sufficient |

The goal is not to use the largest possible technology stack. The goal is to build the smallest reliable architecture that satisfies the requirements.

## 13. Security Technology Requirements

The following controls are mandatory:

- Supabase RLS for protected application data.
- Server-only access to privileged credentials.
- Restricted worker credentials.
- Encrypted local Telegram session storage.
- Secure environment-variable management.
- No secrets in source control.
- Input validation on both runtimes.
- Audit logging for important administrative actions.
- Safe error handling.
- Controlled worker-to-database access.

Security implementation details are defined in the dedicated Security Policy document.

## 14. Cost Strategy

SAGA Engine should minimize recurring infrastructure expenses.

Initial infrastructure:

| Component | Cost strategy |
|---|---|
| GitHub | Use available free repository features |
| Vercel | Start with an eligible plan |
| Supabase | Start with an eligible plan |
| Docker Desktop | Local runtime |
| Windows laptop | Existing hardware |
| Telegram API | Use official API access |
| Redis | No initial hosted service |

Actual costs depend on account eligibility, plan limits, usage and future upgrades.

Do not assume that a free service plan provides unlimited usage or production-grade availability.

## 15. Technology Decision Rules

A new technology may be introduced only when:

1. An actual requirement cannot be handled appropriately by the existing stack.
2. The operational benefit justifies additional complexity.
3. Security implications are understood.
4. Deployment and maintenance costs are acceptable.
5. The architecture documentation is updated.

All significant technology changes must be recorded as Architecture Decision Records.

## 16. Final Approved Stack

The initial SAGA Engine stack is:

**Dashboard:** Next.js + React + TypeScript + Tailwind CSS + shadcn/ui.

**Backend:** Supabase + PostgreSQL + Supabase Auth + RLS.

**Telegram integration:** Python + Telethon + asyncio.

**Worker infrastructure:** Docker + Docker Compose on Windows 11 Home.

**Deployment:** Vercel for dashboard and Supabase for managed backend services.

**Testing:** Vitest + React Testing Library + Playwright + pytest.

**Validation:** Zod + React Hook Form + Pydantic.

**Version control:** Git + GitHub.

**Development assistant:** GitHub Copilot.

This stack is the approved baseline for the SAGA Engine MVP. Any deviation must have a documented technical reason.