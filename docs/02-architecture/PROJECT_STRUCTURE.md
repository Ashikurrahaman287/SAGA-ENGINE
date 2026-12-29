# SAGA Engine — Project Structure

**Document:** PROJECT_STRUCTURE.md  
**Project:** SAGA Engine  
**Repository:** `Ashikurrahaman287/SAGA-ENGINE`  
**Status:** Architecture Specification  
**Version:** 1.0

---

## 1. Purpose

This document defines the official repository structure for SAGA Engine.

The structure is designed to:

- Separate the Next.js dashboard from the Telegram worker.
- Keep database migrations and backend policies organized.
- Protect Telegram credentials and session files.
- Make the project easy to maintain and extend.
- Give GitHub Copilot clear implementation boundaries.
- Support local Docker-based worker execution.

All developers and coding agents must follow this structure unless an approved architecture change is documented.

## 2. Root Directory Structure

```text
SAGA-ENGINE/
│
├── .github/
│   ├── copilot-instructions.md
│   └── instructions/
│       ├── frontend.instructions.md
│       ├── backend.instructions.md
│       ├── worker.instructions.md
│       └── security.instructions.md
│
├── apps/
│   └── dashboard/
│
├── services/
│   └── telegram-worker/
│
├── infrastructure/
│   ├── docker/
│   └── redis/
│
├── supabase/
│   ├── migrations/
│   ├── functions/
│   └── tests/
│
├── shared/
│   └── types/
│
├── docs/
│   ├── 01-project-foundation/
│   ├── 02-architecture/
│   ├── 03-database-backend/
│   ├── 04-security/
│   ├── 05-design/
│   ├── 06-quality-deployment/
│   └── decisions/
│
├── tests/
│   ├── integration/
│   ├── e2e/
│   └── fixtures/
│
├── scripts/
│
├── .env.example
├── .gitignore
├── AGENTS.md
├── CHANGELOG.md
├── CONTRIBUTING.md
└── README.md
```

## 3. GitHub Configuration

### `.github/`

Contains repository-level GitHub configuration and coding-agent instructions.

#### `copilot-instructions.md`

The primary instruction file for GitHub Copilot.

It must define:

- Project purpose and architecture.
- Technology stack.
- Coding standards.
- Security requirements.
- Folder structure.
- Development workflow.
- Testing expectations.
- Restrictions against changing unrelated modules.

#### `instructions/`

Contains path-specific Copilot instructions.

| File | Responsibility |
|---|---|
| `frontend.instructions.md` | Next.js, React, TypeScript and UI rules |
| `backend.instructions.md` | Supabase, SQL, RLS and backend rules |
| `worker.instructions.md` | Python, Telethon and job-processing rules |
| `security.instructions.md` | Credentials, sessions, secrets and security rules |

These instructions should complement the root Copilot instructions, not contradict them.

## 4. Frontend Application

### `apps/dashboard/`

This directory contains the complete Next.js dashboard application.

The dashboard is deployed to Vercel and is responsible for the administrator's browser experience.

Recommended structure:

```text
apps/dashboard/
│
├── app/
│   ├── (auth)/
│   │   └── login/
│   │
│   ├── (dashboard)/
│   │   ├── dashboard/
│   │   ├── accounts/
│   │   ├── groups/
│   │   ├── messages/
│   │   ├── campaigns/
│   │   ├── execution/
│   │   ├── reports/
│   │   └── settings/
│   │
│   ├── api/
│   │
│   ├── layout.tsx
│   ├── page.tsx
│   ├── loading.tsx
│   ├── error.tsx
│   └── not-found.tsx
│
├── components/
│   ├── ui/
│   ├── layout/
│   ├── dashboard/
│   ├── accounts/
│   ├── groups/
│   ├── messages/
│   ├── campaigns/
│   ├── execution/
│   └── shared/
│
├── hooks/
│
├── lib/
│   ├── supabase/
│   ├── auth/
│   ├── validations/
│   ├── constants/
│   └── utils/
│
├── types/
│
├── public/
│   ├── images/
│   ├── icons/
│   └── fonts/
│
├── styles/
│
├── tests/
│
├── next.config.ts
├── package.json
├── tsconfig.json
└── README.md
```

### 4.1 Route responsibilities

| Route | Purpose |
|---|---|
| `/login` | Administrator authentication |
| `/dashboard` | Overview and system status |
| `/accounts` | Telegram account management |
| `/groups` | Group discovery and management |
| `/messages` | Message creation and templates |
| `/campaigns` | Campaign creation and management |
| `/execution` | Delivery monitoring |
| `/reports` | Activity and delivery reports |
| `/settings` | Application and system settings |

### 4.2 Component rules

- `components/ui/` contains reusable interface primitives.
- `components/layout/` contains sidebar, header, navigation and page layout.
- Feature-specific components stay inside their corresponding feature directory.
- Components should not contain direct Telegram MTProto operations.
- Reusable business logic belongs in `lib/` or dedicated hooks.

### 4.3 Frontend security boundary

The dashboard must never:

- Read or store raw Telegram session files.
- Connect directly to Telegram using user-account session credentials.
- Expose Supabase service-role keys.
- Contain Telegram API hashes or worker secrets.
- Claim that a Telegram operation succeeded before receiving a trusted result.

The dashboard communicates through authorized Supabase operations and approved backend interfaces.

## 5. Telegram Worker

### `services/telegram-worker/`

This is the local Python service that connects to Telegram through Telethon.

It runs inside Docker on the administrator's Windows laptop.

Recommended structure:

```text
services/telegram-worker/
│
├── saga_worker/
│   ├── __init__.py
│   │
│   ├── main.py
│   │
│   ├── config/
│   │   ├── settings.py
│   │   └── logging_config.py
│   │
│   ├── authentication/
│   │   ├── auth_manager.py
│   │   ├── verification.py
│   │   └── session_manager.py
│   │
│   ├── accounts/
│   │   ├── account_manager.py
│   │   └── account_status.py
│   │
│   ├── telegram/
│   │   ├── client_factory.py
│   │   ├── connection_manager.py
│   │   ├── group_service.py
│   │   └── message_service.py
│   │
│   ├── queue/
│   │   ├── job_poller.py
│   │   ├── job_claim.py
│   │   ├── job_executor.py
│   │   └── retry_policy.py
│   │
│   ├── campaign/
│   │   └── campaign_validator.py
│   │
│   ├── monitoring/
│   │   ├── heartbeat.py
│   │   ├── health.py
│   │   └── metrics.py
│   │
│   ├── database/
│   │   ├── supabase_client.py
│   │   └── repositories/
│   │
│   └── security/
│       ├── encryption.py
│       ├── secret_manager.py
│       └── audit.py
│
├── tests/
│
├── requirements.txt
├── pyproject.toml
└── README.md
```

### 5.1 Worker module responsibilities

| Module | Responsibility |
|---|---|
| `authentication/` | Secure Telegram account authentication |
| `accounts/` | Local account lifecycle and status |
| `telegram/` | Telethon client and Telegram operations |
| `queue/` | Job polling, claiming and execution |
| `campaign/` | Campaign and target validation |
| `monitoring/` | Worker health and heartbeat |
| `database/` | Supabase communication |
| `security/` | Encryption, secrets and audit controls |

### 5.2 Worker rules

1. The worker must initiate outbound connections to Supabase and Telegram.
2. The worker must not require a publicly accessible inbound HTTP endpoint for the initial architecture.
3. Telegram sessions must remain in protected local storage.
4. Session files must never be committed to Git.
5. The worker must validate account and campaign authorization before executing jobs.
6. FloodWait and other Telegram restrictions must be handled safely.
7. Uncertain message-delivery outcomes must not trigger blind retries.
8. Every job must have a traceable execution result.

## 6. Infrastructure

### `infrastructure/`

Contains local runtime and supporting infrastructure configuration.

```text
infrastructure/
│
├── docker/
│   ├── Dockerfile
│   ├── docker-compose.yml
│   └── .dockerignore
│
└── redis/
    ├── redis.conf
    └── README.md
```

### Docker

The Docker configuration must:

- Build the Python worker.
- Mount protected persistent session storage.
- Load secrets through environment configuration.
- Restart the worker after unexpected container exits.
- Support health checks.
- Avoid exposing unnecessary ports.

### Redis

Redis is optional in the initial release.

Do not make Redis a mandatory dependency for the first working version. Supabase remains the durable job ledger.

## 7. Supabase Backend

### `supabase/`

Contains database and backend infrastructure definitions.

```text
supabase/
│
├── migrations/
│   ├── 0001_initial_schema.sql
│   ├── 0002_auth_and_profiles.sql
│   ├── 0003_telegram_accounts.sql
│   ├── 0004_groups.sql
│   ├── 0005_messages_and_campaigns.sql
│   ├── 0006_delivery_jobs.sql
│   └── 0007_security_policies.sql
│
├── functions/
│   └── README.md
│
├── tests/
│   ├── rls/
│   └── database/
│
├── seed.sql
└── config.toml
```

### Responsibilities

- Database schema and relationships.
- Row Level Security policies.
- Database indexes and constraints.
- Secure RPC functions.
- Worker job claiming.
- Campaign and delivery records.
- Database testing and seed data.

All schema modifications must be version-controlled through migrations.

Never modify production database structures manually without creating the corresponding migration.

## 8. Shared Types

### `shared/types/`

Contains shared data contracts used by the dashboard and worker where appropriate.

```text
shared/
└── types/
    ├── account.ts
    ├── group.ts
    ├── campaign.ts
    ├── message.ts
    ├── delivery.ts
    ├── worker.ts
    └── README.md
```

Shared types should define application-level data contracts, not expose credentials or private session information.

The Python worker may implement equivalent typed models using Pydantic. Do not assume TypeScript files can be imported directly by Python.

## 9. Documentation

### `docs/`

All technical and product documentation must be maintained here.

```text
docs/
│
├── 01-project-foundation/
│   ├── PROJECT_OVERVIEW.md
│   ├── PRODUCT_REQUIREMENTS.md
│   ├── FEATURE_SPECIFICATION.md
│   └── DEVELOPMENT_ROADMAP.md
│
├── 02-architecture/
│   ├── SYSTEM_ARCHITECTURE.md
│   ├── PROJECT_STRUCTURE.md
│   ├── TECH_STACK.md
│   ├── DATA_FLOW.md
│   └── DOCKER_ARCHITECTURE.md
│
├── 03-database-backend/
│   ├── DATABASE_SCHEMA.md
│   ├── DATABASE_RELATIONSHIPS.md
│   ├── API_SPECIFICATION.md
│   ├── WORKER_SPECIFICATION.md
│   └── QUEUE_AND_JOB_PROCESSING.md
│
├── 04-security/
│   ├── SECURITY_POLICY.md
│   ├── AUTHENTICATION_SPECIFICATION.md
│   ├── TELEGRAM_INTEGRATION.md
│   └── PRIVACY_AND_DATA_RETENTION.md
│
├── 05-design/
│   ├── UI_UX_GUIDELINES.md
│   ├── DESIGN_SYSTEM.md
│   ├── NAVIGATION_STRUCTURE.md
│   └── DASHBOARD_SPECIFICATION.md
│
├── 06-quality-deployment/
│   ├── TESTING_STRATEGY.md
│   ├── DEPLOYMENT_GUIDE.md
│   ├── BACKUP_AND_RECOVERY.md
│   └── MONITORING_AND_LOGGING.md
│
└── decisions/
    ├── ADR-001-LOCAL-DOCKER-DEPLOYMENT.md
    ├── ADR-002-SUPABASE-AS-BACKEND.md
    ├── ADR-003-TELEGRAM-MTPROTO.md
    ├── ADR-004-WORKER-COMMUNICATION.md
    ├── ADR-005-SESSION-SECURITY.md
    └── ADR-006-QUEUE-ARCHITECTURE.md
```

Documentation must be updated whenever an architectural decision changes.

## 10. Testing Structure

### Root `tests/`

Contains cross-component and end-to-end tests.

```text
tests/
│
├── integration/
│   ├── dashboard_supabase/
│   └── worker_supabase/
│
├── e2e/
│   ├── authentication/
│   ├── accounts/
│   └── campaigns/
│
└── fixtures/
```

Component-specific unit tests should remain close to the code they test.

Testing must use controlled test accounts and groups. Never use real production recipients for automated delivery tests without explicit authorization.

## 11. Root-Level Files

| File | Responsibility |
|---|---|
| `README.md` | Project introduction and setup |
| `AGENTS.md` | General coding-agent instructions |
| `.env.example` | Required environment-variable names and safe placeholders |
| `.gitignore` | Excludes secrets, sessions and generated files |
| `CHANGELOG.md` | Tracks meaningful changes |
| `CONTRIBUTING.md` | Development and contribution standards |

## 12. Naming Conventions

### TypeScript and Next.js

- Components: `PascalCase.tsx`
- Hooks: `useSomething.ts`
- Utilities: `camelCase.ts`
- Constants: descriptive `UPPER_SNAKE_CASE` names where appropriate.
- Database-generated types: clearly identify generated files.

### Python

- Modules and files: `snake_case.py`
- Classes: `PascalCase`
- Functions: `snake_case`
- Constants: `UPPER_SNAKE_CASE`

### SQL

- Tables and columns: `snake_case`
- Migration files: sequential numeric prefix.
- Policies: descriptive names that identify table and access purpose.
- RPC functions: descriptive names indicating the operation.

## 13. Environment and Secret Management

Environment configuration must be separated by runtime.

### Dashboard environment

Only browser-safe public configuration may use the `NEXT_PUBLIC_` prefix.

Private server-side credentials must remain server-side.

### Worker environment

The worker must use its own environment configuration.

Sensitive values include:

- Supabase worker credentials.
- Telegram API ID and API hash.
- Session encryption keys.
- Other authentication secrets.

### Local session storage

A persistent Docker volume or protected host directory must store encrypted Telegram sessions.

Example conceptual location:

```text
local-data/
└── telegram-sessions/
```

This directory must never be tracked by Git or included in public backups without appropriate encryption.

## 14. Architectural Boundaries

The following boundaries are mandatory:

| Component | Allowed responsibility | Must not do |
|---|---|---|
| Dashboard | Admin UI and authorized application operations | Direct MTProto session access |
| Supabase | Durable data, authorization and job coordination | Store plaintext Telegram sessions |
| Worker | Telegram operations and job execution | Serve public dashboard pages |
| Docker | Worker runtime and persistence | Contain committed production secrets |
| Shared types | Data contracts | Store credentials |
| Documentation | Specifications and decisions | Contain real secrets |

## 15. Repository Hygiene

The following must never be committed:

- `.env` files containing real credentials.
- Telegram session files.
- Encryption keys.
- Supabase service-role keys.
- Telegram API hashes.
- Private authentication tokens.
- Personal account verification codes.
- Production database dumps containing private information.

The following should be committed:

- Source code.
- Database migrations.
- Tests.
- Documentation.
- Safe environment templates.
- Docker configuration without embedded secrets.

## 16. Implementation Rule

GitHub Copilot must follow this sequence when creating new functionality:

1. Read the relevant project documentation.
2. Identify the correct module and directory.
3. Check existing implementations before creating duplicates.
4. Implement the smallest necessary change.
5. Add or update tests.
6. Validate type checking, linting and relevant tests.
7. Update documentation when behavior or architecture changes.
8. Report files changed and validation results.

Do not create a second implementation of an existing service simply because a different folder appears convenient.

## 17. Final Principle

The SAGA Engine repository must remain modular, secure and understandable.

The Next.js dashboard, Supabase backend and local Telegram worker are separate runtime components with clearly defined responsibilities.

**Every file must have a clear purpose, every module must have a defined boundary, and every sensitive operation must have an explicit security boundary.**