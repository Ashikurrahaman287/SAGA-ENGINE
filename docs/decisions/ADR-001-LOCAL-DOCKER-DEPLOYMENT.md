# ADR-001: Local Docker Deployment

- **Project:** SAGA Engine
- **Status:** Accepted
- **Decision Date:** 2026-12-29
- **Decision Owner:** Project Administrator
- **Decision Category:** Infrastructure and Deployment

---

## 1. Context

SAGA Engine requires a continuously running background worker to communicate with Telegram through MTProto using authorized Telegram user accounts.

The system needs to:

- Maintain authenticated Telegram account sessions.
- Poll Supabase for approved execution jobs.
- Process delivery jobs.
- Synchronize account and group metadata.
- Report worker health and execution results.
- Operate independently of the dashboard browser session.

The project initially targets approximately 10–20 Telegram accounts and one administrator.

The infrastructure should minimize recurring hosting costs while maintaining control over sensitive account-session material.

## 2. Decision

SAGA Engine will use a hybrid deployment architecture.

### Cloud infrastructure

- **Frontend:** Next.js deployed on Vercel.
- **Backend:** Supabase.
- **Database:** Supabase PostgreSQL.
- **Authentication:** Supabase Auth.
- **Realtime:** Supabase Realtime where useful.

### Local infrastructure

- **Host operating system:** Windows 11 Home.
- **Container runtime:** Docker Desktop.
- **Container environment:** Docker Compose.
- **Worker language:** Python.
- **Telegram client:** Telethon.
- **Persistent storage:** Docker volumes for protected worker data.

The local worker will initiate outbound connections to Supabase and Telegram.

No public inbound worker endpoint is required for the initial implementation.

## 3. Architecture

```mermaid
flowchart TD
    A[Administrator Browser] --> B[Vercel: Next.js]
    B --> C[Supabase]
    C --> D[(PostgreSQL)]
    C --> E[Auth and Realtime]

    F[Windows 11 Laptop] --> G[Docker Desktop]
    G --> H[Python Telegram Worker]
    H --> I[Encrypted Local Session Storage]
    H --> C
    H --> J[Telegram MTProto API]
```

## 4. Alternatives Considered

### Option A: Local Docker Worker

Run the Python worker on the administrator's Windows laptop.

Advantages:
- No additional worker-hosting subscription.
- Direct control over the local environment.
- Sensitive session storage remains under administrator control.
- Simple development and debugging.
- Docker provides a reproducible runtime.

Disadvantages:
- Worker availability depends on laptop uptime.
- Internet interruptions can pause execution.
- Windows updates and restarts may interrupt operations.
- Local hardware and power reliability become operational dependencies.

**Decision:** Selected.

### Option B: Railway or Render

Run the worker on a managed cloud-hosting platform.

Advantages:
- Independent of the administrator's laptop.
- Easier continuous operation.
- Managed infrastructure.

Disadvantages:
- Additional recurring cost.
- Session secrets must be managed in a cloud environment.
- Hosting requirements and resource limits must be evaluated.

**Decision:** Not selected for the initial MVP.

### Option C: Dedicated VPS

Run the worker on a privately managed virtual server.

Advantages:
- Independent uptime.
- Greater infrastructure control.
- More suitable for future continuous operation.

Disadvantages:
- Server administration responsibility.
- Recurring infrastructure cost.
- Additional security and maintenance requirements.

**Decision:** Deferred for future evaluation.

## 5. Operational Requirements

The local worker host must satisfy the following requirements:

1. Docker Desktop must be installed and configured.
2. Docker Desktop must start automatically after Windows login or startup, as supported by the configuration.
3. The worker container must use an appropriate restart policy.
4. Windows must not enter sleep while continuous worker operation is required.
5. The laptop must maintain a reliable internet connection.
6. Worker session storage must use persistent storage.
7. Worker secrets must be kept outside the Git repository.
8. Worker heartbeat must report actual operational health.
9. The dashboard must distinguish online, stale, and offline workers.
10. Worker shutdown must allow currently executing operations to reach a safe state where possible.

## 6. Availability Model

The worker is not guaranteed to be available 24/7.

Its availability depends on:

- Laptop power.
- Windows operating state.
- Docker Desktop availability.
- Internet connectivity.
- Supabase availability.
- Telegram service availability.

The dashboard and Supabase may remain available even when the worker is offline.

Campaign execution must pause or remain queued when no healthy worker is available.

## 7. Worker Restart Policy

The initial Docker Compose configuration should use:

```yaml
services:
  telegram-worker:
    restart: unless-stopped
```

This policy helps Docker restart the container after supported failure or daemon restart scenarios.

It does not guarantee that the Windows host itself will remain powered on or that Docker Desktop will always start successfully.

## 8. Storage Decision

The worker will use persistent local storage for:

- Encrypted Telegram session data.
- Session metadata.
- Local operational state where required.
- Worker logs subject to retention limits.

The encryption key must be stored separately from encrypted session data.

SQLite session databases, including WAL and journal files, must be handled consistently during encryption, shutdown, backup, and recovery.

Session files must never be committed to GitHub.

## 9. Security Considerations

The local deployment must follow these principles:

- No Telegram session credentials in the frontend.
- No service-role key in browser code.
- No public worker endpoint by default.
- Worker identity must be authenticated.
- Worker database permissions must be restricted.
- Job claims must be server-controlled and atomic.
- Sensitive authentication codes and passwords must not appear in logs.
- Local backups must be encrypted.
- The administrator must be able to stop the worker and revoke account sessions.

Local deployment does not automatically make the system secure. Host security, Docker configuration, encryption, and access controls remain mandatory.

## 10. Reliability and Recovery

The system must tolerate:

- Laptop restart.
- Docker restart.
- Worker process crash.
- Internet interruption.
- Supabase temporary unavailability.
- Telegram temporary unavailability.
- Account session expiration.

Jobs must remain durably recorded in Supabase.

The worker must not blindly retry an operation when Telegram may already have accepted the message but the result was not recorded.

Such operations must be marked as unknown and reconciled safely.

## 11. Cost Considerations

The initial deployment aims to avoid a separate paid worker-hosting service.

Expected infrastructure categories:

| Component | Initial hosting approach |
|---|---|
| Next.js | Vercel |
| Database and backend | Supabase |
| Worker | Existing Windows laptop |
| Container runtime | Docker Desktop |
| Queue | Supabase PostgreSQL |
| Optional Redis | Deferred |
| Power backup | Optional UPS |

Third-party service usage, Supabase limits, network costs, and hardware electricity consumption must still be considered.

No assumption is made that all infrastructure services will remain free indefinitely.

## 12. Consequences

### Positive consequences

- Lower initial infrastructure expenditure.
- Direct control over Telegram session storage.
- Simple initial architecture.
- No additional worker-hosting provider.
- Easy local debugging.

### Negative consequences

- Worker uptime depends on one laptop.
- No automatic failover to another worker host.
- Hardware failure can interrupt execution.
- Administrator must maintain Windows and Docker.
- Scaling beyond the initial workload may require infrastructure changes.

## 13. Future Migration Path

The worker architecture should remain containerized and portable.

If the project later requires higher availability, it may migrate to:

- A dedicated VPS.
- A privately managed server.
- A suitable managed container platform.

Migration must preserve:

- Worker authentication.
- Session encryption.
- Job integrity.
- Database permissions.
- Audit history.
- Safe delivery reconciliation.

A migration must not weaken Telegram platform compliance or security.

## 14. Acceptance Criteria

This decision is considered implemented only when:

- [ ] Docker Desktop runs successfully on Windows 11.
- [ ] Docker Compose starts the worker.
- [ ] The worker authenticates with Supabase securely.
- [ ] The worker connects to Telegram through Telethon.
- [ ] Session storage survives container recreation.
- [ ] Secrets are excluded from Git.
- [ ] Worker heartbeat accurately reflects availability.
- [ ] The dashboard detects offline workers.
- [ ] Jobs remain durable during worker downtime.
- [ ] Restart and recovery tests pass.

## 15. Final Decision Statement

SAGA Engine will initially use a hybrid cloud-and-local deployment model.

Vercel will host the dashboard, Supabase will provide backend services and durable application data, and the administrator's Windows 11 laptop will run the Telegram worker inside Docker.

This decision prioritizes cost control, local session custody, and implementation simplicity while preserving a migration path to dedicated hosting if future reliability requirements justify it.