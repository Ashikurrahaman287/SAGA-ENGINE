# ADR-002: Supabase as Backend

- **Project:** SAGA Engine
- **Status:** Accepted
- **Decision Date:** 2026-12-29
- **Decision Owner:** Project Administrator
- **Decision Category:** Backend Architecture

---

## 1. Context

SAGA Engine requires a backend capable of managing:

- Administrator authentication.
- Telegram account metadata.
- Telegram group metadata.
- Campaigns and message templates.
- Durable delivery jobs.
- Worker registration and authentication.
- Job claiming and execution status.
- Delivery logs and audit records.
- Dashboard data synchronization.

The initial project targets one administrator and approximately 10–20 Telegram accounts.

The backend must integrate naturally with Next.js while supporting a separate Python worker running locally through Docker.

It must also enforce authorization and database integrity independently of frontend behavior.

## 2. Decision

SAGA Engine will use Supabase as its primary backend platform.

Supabase will provide:

1. PostgreSQL database.
2. Supabase Auth.
3. Row Level Security (RLS).
4. Restricted PostgreSQL functions and RPC operations.
5. Realtime updates where appropriate.
6. Managed database infrastructure.
7. Database migration management.

The Next.js dashboard and Python worker will communicate with Supabase through their respective authorized interfaces.

## 3. Selected Technology

| Component | Selected technology |
|---|---|
| Backend platform | Supabase |
| Database | PostgreSQL |
| Authentication | Supabase Auth |
| Authorization | PostgreSQL RLS |
| Database operations | SQL and restricted RPC |
| Dashboard integration | Supabase JavaScript client |
| Server-side integration | Supabase server client |
| Worker integration | Python Supabase client or authenticated REST/RPC |
| Live updates | Supabase Realtime |

## 4. Architecture

```mermaid id="s9d4kw"
flowchart TD
    A[Administrator Browser] --> B[Next.js Dashboard]
    B --> C[Supabase Auth]
    B --> D[Authorized Database Operations]

    C --> E[PostgreSQL]
    D --> E

    F[Python Telegram Worker] --> G[Worker Authentication]
    G --> H[Restricted RPC Functions]
    H --> E

    E --> I[Realtime Updates]
    I --> B

    E --> J[Audit Logs and Delivery Records]
```

## 5. Responsibilities of Supabase

### 5.1 Authentication

Supabase Auth will handle administrator login and session management.

Requirements:

- Initial deployment supports one authorized administrator.
- Public account registration must remain disabled.
- Protected dashboard routes must require a valid authenticated session.
- Server-side authorization must be enforced.
- Authentication failures must not expose internal secrets.

### 5.2 Database

PostgreSQL will store the application's durable business data.

Initial tables:

- `profiles`
- `telegram_accounts`
- `telegram_groups`
- `account_groups`
- `telegram_auth_requests`
- `message_templates`
- `message_versions`
- `campaigns`
- `campaign_targets`
- `delivery_jobs`
- `delivery_logs`
- `worker_instances`
- `audit_logs`

The database schema and relationships are defined in the corresponding database documentation.

### 5.3 Authorization

Row Level Security must be enabled on exposed application tables.

Authorization must be enforced at the database boundary, not merely through hidden frontend buttons or protected routes.

Requirements:

- Administrators can access only authorized application data.
- Worker operations must use a restricted worker identity.
- Worker operations must not receive unrestricted administrative access.
- Sensitive session material must not be exposed through ordinary dashboard queries.
- Database functions must validate caller identity and permissions.

### 5.4 Durable Job Management

Supabase PostgreSQL will serve as the initial durable job ledger and queue.

It will store:

- Job identifiers.
- Campaign references.
- Target account and group references.
- Job status.
- Claim ownership.
- Lease expiration.
- Attempt information.
- Execution timestamps.
- Delivery outcome.
- Error information.

The worker will claim jobs through a restricted server-controlled database function.

Atomic claiming should use PostgreSQL transaction locking, such as `FOR UPDATE SKIP LOCKED`, where appropriate.

The dashboard must not be allowed to bypass server-enforced job state transitions.

### 5.5 Worker Coordination

Supabase will coordinate the dashboard and local worker.

It will support:

- Worker registration.
- Worker authentication.
- Heartbeat updates.
- Job claiming.
- Job result reporting.
- Worker status visibility.
- Operational audit events.

The worker initiates outbound connections to Supabase.

No publicly accessible worker API server is required for the initial architecture.

### 5.6 Realtime

Supabase Realtime may be used for:

- Delivery progress.
- Campaign status changes.
- Worker heartbeat updates.
- Account status changes.
- Recent activity.

Realtime is a presentation and notification mechanism.

It must not replace PostgreSQL as the durable source of truth.

If a realtime event is missed, the dashboard must be able to retrieve the latest state from the database.

## 6. Responsibilities Outside Supabase

Supabase will not perform every operation.

| Responsibility | Assigned component |
|---|---|
| User interface | Next.js |
| Dashboard rendering | Next.js |
| Administrator login interface | Next.js + Supabase Auth |
| Business data persistence | Supabase PostgreSQL |
| Job ledger | Supabase PostgreSQL |
| Worker execution | Python worker |
| Telegram authentication | Telethon |
| Telegram API communication | Telethon |
| Telegram session storage | Protected local worker storage |
| Session encryption | Worker security layer |
| Job scheduling and execution | Python worker + PostgreSQL |
| Dashboard live updates | Supabase Realtime |

Telegram account sessions will not be stored as plaintext in Supabase.

## 7. Security Requirements

### 7.1 Key separation

The following credentials have different security boundaries:

- Supabase publishable key: may be used by the browser with correct RLS.
- Supabase secret/service-role key: server-only, where strictly required.
- Worker token: worker-only.
- Telegram API hash: worker-only.
- Session encryption key: protected worker-side secret.

The service-role key must never be included in browser bundles.

### 7.2 Worker authorization

The worker must not use an unrestricted service-role key as its normal operating identity.

It must authenticate through a restricted mechanism and access only the database operations required for its assigned tasks.

Worker identity must be validated server-side.

### 7.3 RLS and RPC

All security-sensitive operations must enforce authorization in trusted server-side code or PostgreSQL functions.

Examples:

- Claiming a delivery job.
- Updating a job's execution state.
- Registering a worker.
- Recording delivery events.
- Managing account authorization requests.

A client must not be able to claim another worker's jobs or arbitrarily mark jobs as successful.

### 7.4 Secret management

Secrets must be stored in appropriate environment-variable or secret-management systems.

They must never be:

- Committed to Git.
- Returned to browser code.
- Written into ordinary application logs.
- Included in error responses.
- Exposed in public API responses.

## 8. Database Design Principles

The database must follow these principles:

1. Use UUID primary keys where appropriate.
2. Define foreign-key relationships explicitly.
3. Use indexes for frequently queried columns.
4. Use timestamps for important lifecycle events.
5. Enforce valid state transitions.
6. Use transactions for multi-step approval and job-creation operations.
7. Prevent cross-owner or cross-account relationship inconsistencies.
8. Use soft deletion where historical auditability is required.
9. Keep campaign execution snapshots immutable after approval.
10. Avoid unnecessary duplication of sensitive information.

## 9. Reliability Requirements

Supabase must be treated as an external dependency that can temporarily become unavailable.

The system must handle:

- Database connection failures.
- Authentication service interruptions.
- Realtime disconnections.
- Query timeouts.
- Temporary network failures.
- Worker reconnection.
- Interrupted job claims.

The worker must use bounded retries with backoff.

The application must not create duplicate jobs when an approval request is repeated.

If a Telegram operation has an ambiguous outcome, the job must be reconciled instead of blindly resent.

## 10. Performance and Scalability

The initial database workload is expected to be modest.

The architecture must nevertheless support:

- Efficient pagination.
- Indexed campaign and job queries.
- Efficient worker polling.
- Batched status updates where safe.
- Limited Realtime subscriptions.
- Appropriate connection management.
- Query monitoring.

Redis is not mandatory for the MVP.

It may be introduced later for additional caching or coordination needs, but PostgreSQL remains the authoritative job ledger.

## 11. Alternatives Considered

### Option A: Supabase

Advantages:

- Managed PostgreSQL.
- Integrated authentication.
- Built-in RLS.
- Realtime capabilities.
- Strong Next.js integration.
- Supports direct Python integration.
- Suitable for the initial scale.

Disadvantages:

- Service limits and pricing must be monitored.
- Security configuration requires careful implementation.
- Database functions and RLS policies need thorough testing.

**Decision:** Selected.

### Option B: Custom Node.js Backend

Advantages:

- Full control over API behavior.
- Custom middleware and business logic.
- Flexible integration.

Disadvantages:

- Additional backend deployment.
- More infrastructure maintenance.
- Separate authentication and database integration work.

**Decision:** Not selected for the initial MVP.

### Option C: Firebase

Advantages:

- Managed backend services.
- Integrated authentication.
- Realtime capabilities.

Disadvantages:

- PostgreSQL relational modeling is a better fit for campaign, target, job and audit relationships.
- Complex transactional job coordination would require careful additional design.

**Decision:** Not selected.

## 12. Cost Considerations

The initial implementation should use the smallest suitable Supabase configuration.

The project must monitor:

- Database storage.
- Database compute.
- API request volume.
- Realtime usage.
- Authentication usage.
- Backup availability.
- Service-plan limits.

No permanent free-tier assumption should be built into the architecture.

## 13. Consequences

### Positive consequences

- Centralized backend.
- Relational data integrity.
- Integrated authentication.
- Database-enforced authorization.
- Durable job coordination.
- Reduced infrastructure complexity.
- Straightforward integration with Next.js and Python.

### Negative consequences

- Dependence on Supabase availability.
- RLS and RPC implementation complexity.
- Potential plan and resource limitations.
- Need for disciplined database migrations.

## 14. Migration and Portability

The application must avoid unnecessary dependence on proprietary application logic.

Business rules should be documented and kept separate from provider-specific integrations where practical.

Database migrations must be version-controlled.

The system should preserve the ability to migrate to another PostgreSQL-compatible backend if future requirements justify it.

## 15. Acceptance Criteria

This decision is considered implemented only when:

- [ ] Supabase project is configured.
- [ ] Database migrations are version-controlled.
- [ ] Required tables and relationships exist.
- [ ] RLS is enabled and tested.
- [ ] Administrator authentication works.
- [ ] Public registration is disabled.
- [ ] Worker authentication is restricted.
- [ ] Worker RPC functions enforce identity and permissions.
- [ ] Job claiming is atomic.
- [ ] Delivery history is persisted.
- [ ] Realtime updates work without becoming the source of truth.
- [ ] Sensitive Telegram sessions are excluded from Supabase plaintext storage.
- [ ] Backup and recovery procedures are tested.

## 16. Final Decision Statement

Supabase will serve as SAGA Engine's central backend platform.

PostgreSQL will be the authoritative source of application data and durable job state. Supabase Auth will manage administrator authentication, RLS will enforce database authorization, and restricted database functions will coordinate worker operations.

The Next.js dashboard will provide the administrative interface, while the local Python worker will perform Telegram operations through Telethon.

This architecture keeps the backend centralized without placing Telegram session credentials or execution responsibilities inside the browser or Supabase database.