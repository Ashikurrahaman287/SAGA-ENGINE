# SAGA Engine — Deployment Guide

**Document:** DEPLOYMENT_GUIDE.md  
**Project:** SAGA Engine  
**Version:** 1.0  
**Status:** Deployment Specification  
**Classification:** Internal

---

## 1. Purpose

This document defines the deployment procedures for SAGA Engine.

It covers:

- Production architecture.
- Supabase setup.
- Vercel deployment.
- Windows 11 worker setup.
- Docker configuration.
- Environment variables.
- Database migrations.
- Telegram integration.
- Worker registration.
- Health verification.
- Production launch.
- Rollback procedures.

The deployment must follow a controlled process.

## 2. Production Architecture

SAGA Engine uses a hybrid cloud and local deployment architecture.

```text
                 ADMINISTRATOR
                       |
                       v
              VERCEL HOSTING
               Next.js Dashboard
                       |
                       v
                 SUPABASE
          Authentication + PostgreSQL
                       |
              Worker RPC / HTTPS
                       |
                       v
             WINDOWS 11 LAPTOP
                Docker Desktop
                       |
                Docker Compose
                       |
                       v
               Python Worker
                       |
                       v
                TELEGRAM
                 MTProto
```

### Component responsibilities

| Component | Deployment |
|---|---|
| Dashboard | Vercel |
| Authentication | Supabase |
| Database | Supabase |
| Backend operations | Supabase + Next.js server |
| Telegram worker | Local Docker container |
| Telegram sessions | Encrypted local storage |
| Queue | Supabase PostgreSQL |
| Redis | Optional future component |

## 3. Deployment Prerequisites

### 3.1 Accounts

Prepare:

- GitHub account.
- Vercel account.
- Supabase account.
- Telegram developer credentials.
- Domain name, if using a custom domain.

### 3.2 Local computer

Required environment:

- Windows 11 Home.
- Docker Desktop.
- WSL2 backend.
- Git.
- Internet connection.
- Sufficient disk space.
- Stable power supply.

### 3.3 Software

Recommended:

- Current supported Node.js LTS release.
- Current supported Python version compatible with the pinned Telethon dependency.
- Docker Desktop.
- Git.
- VS Code or another development editor.

Exact versions must be pinned and documented in the repository before production.

## 4. GitHub Repository Preparation

Repository:

`https://github.com/Ashikurrahaman287/SAGA-ENGINE`

Before deployment, verify:

- Project structure is complete.
- Documentation is committed.
- `.gitignore` is configured.
- `.env.example` exists.
- No real credentials are committed.
- No Telegram session files are tracked.
- No local database or backup files are tracked.
- Main branch contains a tested build.

### Recommended branch strategy

```text
main
 |
 ├── development
 |
 ├── feature/dashboard
 ├── feature/accounts
 ├── feature/campaigns
 └── fix/worker-recovery
```

Use pull requests or controlled merges for production changes.

## 5. Supabase Production Setup

### 5.1 Create the project

Create a dedicated Supabase project for production.

Configure:

- Project name.
- Database region.
- Database password.
- Authentication settings.
- Security settings.

Choose a region based on application latency, provider availability and operational requirements.

### 5.2 Configure authentication

Enable the administrator authentication method defined in `AUTHENTICATION_SPECIFICATION.md`.

The initial system is single-administrator.

Disable public registration unless a future approved requirement introduces it.

### 5.3 Configure database schema

Use version-controlled SQL migrations.

Recommended process:

1. Review migration files.
2. Apply migrations to staging.
3. Run schema tests.
4. Run RLS tests.
5. Review database indexes.
6. Apply approved migrations to production.
7. Verify resulting schema.

Do not manually modify production tables without recording the corresponding migration.

### 5.4 Configure RLS

Enable RLS on every protected application table.

Verify:

- Administrator access.
- Worker access.
- RPC authorization.
- Ownership checks.
- Cross-resource integrity.
- Unauthorized access denial.

Never rely on frontend checks as the database security boundary.

### 5.5 Configure database functions

Deploy restricted functions required by the worker.

Examples:

- Worker registration.
- Worker heartbeat.
- Job claiming.
- Job status updates.
- Delivery event recording.

Each function must validate the calling identity and permitted operation.

### 5.6 Database backups

Enable and review the available Supabase backup features.

Document:

- Backup frequency.
- Retention.
- Recovery procedure.
- Restore testing.
- Session-data backup separation.

Database backups do not automatically protect the local Telegram session files.

## 6. Vercel Production Deployment

### 6.1 Import repository

1. Open Vercel.
2. Import the SAGA-ENGINE GitHub repository.
3. Configure the project.
4. Select the Next.js application directory.

If the Next.js application is inside `apps/dashboard`, configure that as the project root directory.

### 6.2 Build configuration

Configure:

- Framework: Next.js.
- Root directory: `apps/dashboard`.
- Install command: appropriate for the repository package manager and workspace configuration.
- Build command: Next.js production build.
- Output directory: managed by Next.js.

Use the package manager lockfile committed to Git.

### 6.3 Environment variables

Configure production environment variables in Vercel.

Example categories:

```env
NEXT_PUBLIC_SITE_URL=https://your-domain.example

NEXT_PUBLIC_SUPABASE_URL=YOUR_SUPABASE_PROJECT_URL

NEXT_PUBLIC_SUPABASE_ANON_KEY=YOUR_SUPABASE_PUBLISHABLE_KEY
```

The actual application may use the newer Supabase publishable-key naming convention.

Server-only secrets must never use the `NEXT_PUBLIC_` prefix.

If the application requires server-side privileged credentials, keep them exclusively in protected server environment variables and use them only where explicitly required.

Never expose the Supabase service-role key to browser code.

### 6.4 Domain configuration

Configure the production domain in Vercel.

Verify:

- DNS records.
- HTTPS.
- Canonical site URL.
- Supabase authentication redirect URLs.
- Allowed application origins.

### 6.5 Deployment verification

After deployment:

- Open the production URL.
- Verify the login page.
- Test authentication.
- Open protected routes.
- Verify dashboard loading.
- Test database connectivity.
- Inspect deployment logs for errors.

Do not assume a successful build means the entire application works.

## 7. Local Windows Worker Deployment

The Telegram worker runs locally on the administrator's Windows 11 laptop.

The worker must not depend on the browser dashboard remaining open.

### 7.1 Install Docker Desktop

Install Docker Desktop for Windows.

Configure:

- WSL2 backend.
- Linux container support.
- Docker startup.
- Appropriate resource limits.

Verify Docker is operational:

```powershell
docker --version
docker compose version
docker info
```

### 7.2 Clone the repository

```powershell
git clone https://github.com/Ashikurrahaman287/SAGA-ENGINE.git

cd SAGA-ENGINE
```

### 7.3 Prepare worker environment

Create the worker environment file from the documented example.

Example:

```powershell
Copy-Item .env.worker.example .env.worker
```

Use the actual filename established by the repository.

Configure required variables:

```env
SAGA_ENV=production

SUPABASE_URL=YOUR_SUPABASE_PROJECT_URL

WORKER_ID=YOUR_UNIQUE_WORKER_ID

WORKER_TOKEN=YOUR_RESTRICTED_WORKER_CREDENTIAL

TELEGRAM_API_ID=YOUR_TELEGRAM_API_ID

TELEGRAM_API_HASH=YOUR_TELEGRAM_API_HASH

SESSION_STORAGE_PATH=/app/data/sessions

LOG_LEVEL=INFO
```

These names are illustrative. The final implementation must follow the worker configuration schema.

Never commit `.env.worker`.

### 7.4 Prepare session storage

Create persistent directories for protected session material.

Example:

```powershell
New-Item -ItemType Directory -Force `
  infrastructure\docker\data\sessions
```

The actual directory must match the Docker Compose volume configuration.

Requirements:

- Restrict Windows filesystem permissions.
- Encrypt session data at rest.
- Protect encryption keys separately.
- Do not expose session files through public directories.
- Do not mount the session directory into the dashboard container.

### 7.5 Configure Docker Compose

Build the worker:

```powershell
docker compose -f infrastructure/docker/docker-compose.yml build
```

Start the worker:

```powershell
docker compose -f infrastructure/docker/docker-compose.yml up -d
```

Check container status:

```powershell
docker compose -f infrastructure/docker/docker-compose.yml ps
```

Inspect logs:

```powershell
docker compose -f infrastructure/docker/docker-compose.yml logs -f telegram-worker
```

The worker must not log secrets or session material.

## 8. Worker Registration

After initial startup, the worker must register with Supabase using the approved authentication mechanism.

### Registration process

1. Worker loads protected configuration.
2. Worker establishes an outbound connection to Supabase.
3. Worker authenticates.
4. Worker registers its identity.
5. Supabase validates the worker.
6. Worker receives authorized operational access.
7. Worker begins sending heartbeats.

The worker must not be trusted simply because it has a valid worker ID.

Identity verification and credential validation are mandatory.

## 9. Telegram Account Connection

Telegram account authentication should be performed through the approved secure authentication workflow.

### Requirements

- Dashboard initiates an authentication request.
- Worker handles the Telegram connection.
- Verification inputs are transmitted through the protected challenge mechanism.
- Worker creates the authorized session.
- Session material is encrypted locally.
- Supabase stores safe account metadata only.

After authentication:

- Verify connection status.
- Verify session persistence.
- Verify account metadata.
- Verify worker heartbeat.

Do not manually upload Telegram session files to Supabase.

## 10. Worker Network Configuration

The local worker initiates outbound connections to:

- Supabase.
- Telegram.

No public inbound worker endpoint is required for the initial deployment.

### Network requirements

- Outbound HTTPS access to Supabase.
- Outbound connectivity required by Telegram MTProto.
- DNS resolution.
- Stable internet connectivity.

Avoid exposing unnecessary Docker ports.

The worker must not require public port forwarding.

## 11. Windows Reliability Configuration

Because the worker runs on a local laptop, Windows power management is part of deployment.

### Recommended configuration

When connected to power:

- Disable automatic sleep during operational hours.
- Prevent unintended hibernation.
- Allow Docker Desktop to start automatically.
- Maintain stable internet connectivity.
- Keep adequate free disk space.

### Important limitation

The worker cannot operate when:

- Laptop is powered off.
- Laptop is sleeping.
- Docker Desktop is stopped.
- Internet connectivity is unavailable.
- The worker container has failed.

The dashboard should reflect the actual worker state.

### Additional recommendation

Consider a UPS if uninterrupted operation is important.

## 12. Production Environment Separation

Maintain separate environments.

| Setting | Development | Production |
|---|---|---|
| Supabase project | Development | Production |
| Dashboard URL | Localhost | Production domain |
| Worker credentials | Development | Production |
| Telegram accounts | Test accounts | Authorized operational accounts |
| Logs | Development | Protected production |
| Database records | Test data | Real operational data |

Never reuse production credentials in local test fixtures.

## 13. Deployment Sequence

Follow this order for the initial launch.

### Phase 1 — Infrastructure

- Prepare Supabase production project.
- Configure database.
- Apply migrations.
- Verify RLS.
- Configure backups.

### Phase 2 — Dashboard

- Configure Vercel.
- Add environment variables.
- Deploy Next.js.
- Configure domain.
- Verify administrator authentication.

### Phase 3 — Worker

- Prepare Windows environment.
- Install Docker Desktop.
- Configure environment variables.
- Build worker container.
- Start worker.
- Verify registration and heartbeat.

### Phase 4 — Telegram

- Connect a controlled Telegram account.
- Verify encrypted session persistence.
- Synchronize authorized groups.
- Verify permissions.

### Phase 5 — Operational validation

- Create a test message.
- Create a test campaign.
- Review selected targets.
- Approve controlled execution.
- Verify delivery outcome.
- Verify logs and monitoring.

### Phase 6 — Production readiness

- Review security.
- Verify backups.
- Verify restart behavior.
- Confirm emergency stop.
- Review operational documentation.

Only after all required checks pass should normal operations begin.

## 14. Health Verification

### Dashboard

Verify:

- Production page loads.
- Authentication works.
- Database queries work.
- Protected routes remain protected.

### Supabase

Verify:

- Database connectivity.
- Migration state.
- RLS behavior.
- RPC permissions.

### Worker

Verify:

- Container is running.
- Worker is registered.
- Heartbeat is recent.
- Worker can claim an authorized test job.

### Telegram

Verify:

- Account is connected.
- Session remains valid.
- Group metadata is available.
- Controlled test operation behaves correctly.

## 15. Deployment and Update Strategy

### Dashboard updates

1. Complete development.
2. Run tests.
3. Merge approved changes.
4. Deploy through Vercel.
5. Verify production functionality.

### Worker updates

1. Stop or safely drain active worker jobs.
2. Pull the approved repository version.
3. Build the new image.
4. Restart the worker.
5. Verify session persistence.
6. Verify heartbeat.
7. Confirm job processing.

Do not interrupt an in-flight Telegram operation without accounting for its possible delivery outcome.

### Database updates

Apply backward-compatible migrations where possible.

For breaking changes, use a controlled migration plan.

Do not deploy incompatible dashboard and worker versions simultaneously.

## 16. Rollback Procedure

If a deployment causes serious problems:

### Dashboard rollback

- Restore the previous stable Vercel deployment.
- Verify authentication.
- Verify database compatibility.

### Worker rollback

- Stop the affected worker.
- Restore the previous stable image.
- Preserve protected session data.
- Verify worker identity.
- Resume processing only after health checks.

### Database rollback

Database rollback requires special care.

Do not automatically reverse migrations that may have modified or deleted production data.

Use reviewed corrective migrations and verified backups where necessary.

## 17. Emergency Shutdown

If suspicious activity or a serious security incident occurs:

1. Stop campaign approval.
2. Disable new job claiming.
3. Stop the worker safely.
4. Revoke compromised worker credentials.
5. Revoke affected Telegram sessions when necessary.
6. Investigate audit records.
7. Restore trusted configuration.
8. Resume only after security verification.

The system should have a database-enforced emergency stop mechanism so that stopping job claims does not depend solely on the dashboard.

## 18. Backup and Recovery

Maintain separate recovery procedures for:

- Supabase database.
- Telegram session data.
- Worker configuration.
- Encryption keys.
- Application configuration.

### Recovery requirements

- Database backups must be restorable.
- Session backups must remain encrypted.
- Encryption keys must be recoverable through a separate protected process.
- Recovery procedures must be tested.
- Restored worker credentials must be validated.

Never store an encryption key beside its encrypted session backup without independent protection.

## 19. Deployment Security Checklist

Before production deployment:

- [ ] All real secrets are outside Git.
- [ ] `.env` files are ignored.
- [ ] Telegram sessions are encrypted locally.
- [ ] Supabase RLS is enabled.
- [ ] Worker credentials are restricted.
- [ ] Service-role keys remain server-side.
- [ ] Public registration is disabled.
- [ ] HTTPS is enabled.
- [ ] No unnecessary worker ports are exposed.
- [ ] Docker volumes are persistent.
- [ ] Logs are sanitized.
- [ ] Backups are protected.
- [ ] Emergency stop is tested.
- [ ] Account revocation is tested.
- [ ] Worker restart is tested.

## 20. Deployment Acceptance Criteria

Deployment is considered successful when:

- Vercel dashboard is accessible.
- Administrator authentication works.
- Supabase database is operational.
- Migrations are applied.
- RLS is verified.
- Worker container runs locally.
- Worker registration succeeds.
- Heartbeat updates correctly.
- Telegram session protection is verified.
- Authorized groups synchronize.
- Controlled campaign execution succeeds.
- Delivery results are recorded.
- Recovery and shutdown procedures work.

## 21. Known Operational Limitations

The initial deployment has several deliberate limitations.

### Local worker dependency

Worker execution depends on the administrator's laptop.

### Internet dependency

A network outage interrupts worker operations.

### Local session storage

Telegram session recovery depends on protected local storage and its backup process.

### Single worker

The initial architecture uses one primary worker.

### No guaranteed exactly-once delivery

An ambiguous Telegram operation may require administrator review.

These limitations must be communicated accurately in the dashboard and operational documentation.

## 22. Final Deployment Principle

SAGA Engine must be deployed as a secure hybrid system.

The cloud dashboard provides administration and visibility. Supabase provides the durable backend. The local Docker worker performs authorized Telegram operations.

**Production readiness means that all three components work together securely, recover predictably and report their real operational state.**