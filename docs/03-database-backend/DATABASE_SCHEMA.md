# SAGA Engine — Database Schema

**Document:** DATABASE_SCHEMA.md  
**Project:** SAGA Engine  
**Repository:** `Ashikurrahaman287/SAGA-ENGINE`  
**Database:** Supabase PostgreSQL  
**Status:** Architecture Specification  
**Version:** 1.0

---

## 1. Purpose

This document defines the initial database schema for SAGA Engine.

It establishes:

- Database tables.
- Column names and data types.
- Primary and foreign keys.
- Relationships.
- Constraints.
- Indexes.
- Job lifecycle fields.
- Account and group relationships.
- Worker coordination.
- Security boundaries.
- Data retention considerations.

All database implementations must follow this specification.

Any significant schema change must be implemented through a version-controlled Supabase migration.

## 2. Database Design Principles

The database must follow these principles:

1. PostgreSQL is the source of truth for application data.
2. Every important record must have a stable identifier.
3. Relationships must use foreign keys.
4. Sensitive operations must be protected by authorization checks.
5. RLS must protect application tables.
6. Job claiming must be atomic.
7. Campaign approval must create an immutable execution snapshot.
8. Delivery attempts must be traceable.
9. Telegram session credentials must remain outside the database.
10. Database migrations must be reproducible.

## 3. Database Architecture

### Task 05 implemented foundation

Task 05 implements one foundational table:

| Table | Responsibility | Status |
|---|---|---|
| `profiles` | Supabase Auth-linked profile metadata | Implemented by migration foundation |

Organization, audit, Telegram, worker, campaign, message, queue, delivery, and session tables remain planned or deferred.

### Planned and deferred schema

The following table list is architectural planning only and must not be treated as implemented:

| Table | Responsibility |
|---|---|
| `profiles` | Administrator/profile metadata; one implemented foundation table |
| `telegram_accounts` | Connected Telegram account metadata |
| `telegram_groups` | Telegram group and channel metadata |
| `account_groups` | Account-to-group relationships |
| `telegram_auth_requests` | Temporary account authentication coordination |
| `message_templates` | Saved message templates |
| `message_versions` | Versioned message content |
| `campaigns` | Campaign information |
| `campaign_targets` | Immutable campaign target snapshot |
| `delivery_jobs` | Individual execution jobs |
| `delivery_logs` | Execution attempt history |
| `worker_instances` | Worker registration and heartbeat |
| `audit_logs` | Administrative and security events |

Additional supporting tables may be introduced when an actual requirement exists.

## 4. Common Database Conventions

### 4.1 Primary keys

Use UUID primary keys for application entities.

Example:

```sql
id UUID PRIMARY KEY DEFAULT gen_random_uuid()
```

Telegram account IDs and group IDs must be stored separately as Telegram-provided identifiers.

Do not use Telegram identifiers as application primary keys.

### 4.2 Timestamps

Use `TIMESTAMPTZ` for timestamps.

Common fields:

```sql
created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
```

Use UTC for stored timestamps.

### 4.3 JSONB

Use JSONB only when a field genuinely requires flexible structured data.

Core business relationships and frequently queried fields must use normal relational columns.

### 4.4 Deletion strategy

Use explicit deletion and archival policies.

- Avoid deleting historical campaign execution records.
- Preserve delivery history when an account is disconnected.
- Use foreign-key restrictions where deleting a parent could destroy important records.
- Use soft deletion for entities where historical references must remain available.

## 5. Table: `profiles`

Stores the administrator's application profile.

Supabase Auth remains responsible for authentication credentials.

### Columns

| Column | Type | Constraints | Description |
|---|---|---|---|
| `id` | UUID | PK, references `auth.users.id` | Profile owner ID |
| `display_name` | TEXT | Nullable, max 100 characters | Optional display name |
| `created_at` | TIMESTAMPTZ | Not null | Creation time |
| `updated_at` | TIMESTAMPTZ | Not null | Last update |

### Task 05 implementation rules

- RLS is enabled.
- Authenticated users may select and update only the profile matching `auth.uid()`.
- Anonymous access is revoked.
- Insert/delete permissions are intentionally not granted.
- No administrator allowlist or role column is implemented.
- Profile creation and full authentication lifecycle remain deferred.

### General rules

- No public registration.
- Only explicitly authorized administrators may access the dashboard.
- The role must be validated server-side.
- Profile creation must not grant administrator access automatically.

The initial deployment has one administrator, but the schema should not depend on a hardcoded user ID.

## 6. Table: `telegram_accounts`

Stores metadata about connected Telegram accounts.

### Columns

| Column | Type | Constraints | Description |
|---|---|---|---|
| `id` | UUID | PK | Application account ID |
| `owner_id` | UUID | FK → profiles.id | Account owner |
| `telegram_user_id` | BIGINT | Not null | Telegram user identifier |
| `username` | TEXT | Nullable | Telegram username |
| `display_name` | TEXT | Nullable | Account display name |
| `phone_masked` | TEXT | Nullable | Masked phone number |
| `status` | TEXT | Not null | Account status |
| `worker_id` | UUID | Nullable, FK → worker_instances.id | Associated worker |
| `last_connected_at` | TIMESTAMPTZ | Nullable | Last connection time |
| `last_synced_at` | TIMESTAMPTZ | Nullable | Last synchronization |
| `last_error_code` | TEXT | Nullable | Safe error classification |
| `created_at` | TIMESTAMPTZ | Not null | Creation time |
| `updated_at` | TIMESTAMPTZ | Not null | Last update |
| `deleted_at` | TIMESTAMPTZ | Nullable | Soft deletion time |

### Suggested statuses

- `pending`
- `connected`
- `disconnected`
- `reauth_required`
- `restricted`
- `error`
- `disabled`

### Constraints

- Telegram user ID must be valid.
- Account ownership must be explicit.
- Prevent duplicate active account registrations for the same owner and Telegram user.
- Disconnected accounts must not automatically become eligible for new jobs.

### Important

This table must never contain:

- Telegram session strings.
- Session files.
- API hashes.
- Authentication codes.
- Two-step verification passwords.
- Encryption keys.

## 7. Table: `telegram_groups`

Stores metadata about groups and channels discovered through authorized Telegram accounts.

### Columns

| Column | Type | Constraints | Description |
|---|---|---|---|
| `id` | UUID | PK | Application group ID |
| `owner_id` | UUID | FK → profiles.id | Owner |
| `telegram_chat_id` | BIGINT | Not null | Telegram chat identifier |
| `title` | TEXT | Not null | Group or channel title |
| `username` | TEXT | Nullable | Public username |
| `chat_type` | TEXT | Not null | Group, supergroup or channel |
| `is_accessible` | BOOLEAN | Default true | Latest accessibility information |
| `last_synced_at` | TIMESTAMPTZ | Nullable | Last synchronization |
| `created_at` | TIMESTAMPTZ | Not null | Creation time |
| `updated_at` | TIMESTAMPTZ | Not null | Last update |
| `deleted_at` | TIMESTAMPTZ | Nullable | Soft deletion time |

### Suggested chat types

- `group`
- `supergroup`
- `channel`

### Rules

- A group record represents a logical Telegram conversation.
- Multiple Telegram accounts may have access to the same group.
- Access must not be assumed from group existence.
- Group metadata must be refreshed when appropriate.
- Deleted or inaccessible conversations must not be silently treated as sendable targets.

## 8. Table: `account_groups`

Represents the many-to-many relationship between Telegram accounts and groups.

### Columns

| Column | Type | Constraints | Description |
|---|---|---|---|
| `id` | UUID | PK | Relationship ID |
| `account_id` | UUID | FK → telegram_accounts.id | Telegram account |
| `group_id` | UUID | FK → telegram_groups.id | Telegram group |
| `can_view` | BOOLEAN | Default false | Latest known view permission |
| `can_send` | BOOLEAN | Default false | Latest known send permission |
| `last_verified_at` | TIMESTAMPTZ | Nullable | Permission check time |
| `created_at` | TIMESTAMPTZ | Not null | Creation time |
| `updated_at` | TIMESTAMPTZ | Not null | Last update |

### Constraints

```sql
UNIQUE (account_id, group_id)
```

### Rules

- An account must have a relationship record before being selected for a campaign.
- Permissions must be verified using current available Telegram information before execution.
- Cached permission fields are not permanent authorization guarantees.
- Only the account that has the necessary access may execute a job for that target.

## 9. Table: `telegram_auth_requests`

Coordinates temporary Telegram account authentication between the dashboard and local worker.

### Columns

| Column | Type | Constraints | Description |
|---|---|---|---|
| `id` | UUID | PK | Authentication request ID |
| `owner_id` | UUID | FK → profiles.id | Administrator |
| `worker_id` | UUID | FK → worker_instances.id | Assigned worker |
| `status` | TEXT | Not null | Authentication state |
| `phone_masked` | TEXT | Nullable | Masked phone number |
| `challenge_type` | TEXT | Nullable | Verification method |
| `expires_at` | TIMESTAMPTZ | Not null | Request expiry |
| `completed_at` | TIMESTAMPTZ | Nullable | Completion time |
| `created_at` | TIMESTAMPTZ | Not null | Creation time |
| `updated_at` | TIMESTAMPTZ | Not null | Last update |

### Suggested statuses

- `pending`
- `waiting_for_code`
- `waiting_for_password`
- `processing`
- `completed`
- `failed`
- `expired`
- `cancelled`

### Security requirements

The actual verification code and two-step verification password must not be stored as ordinary table columns.

Preferred implementation:

- Use a short-lived, authenticated challenge exchange.
- Keep sensitive challenge material in worker memory whenever possible.
- If temporary cloud coordination is unavoidable, use a separately designed encrypted, tightly restricted, short-lived mechanism.
- Delete temporary challenge material immediately after use or expiry.
- Never expose authentication secrets through ordinary dashboard queries.

The dashboard should display only safe authentication status and challenge instructions.

## 10. Table: `message_templates`

Stores reusable message definitions.

### Columns

| Column | Type | Constraints | Description |
|---|---|---|---|
| `id` | UUID | PK | Template ID |
| `owner_id` | UUID | FK → profiles.id | Owner |
| `title` | TEXT | Not null | Template title |
| `description` | TEXT | Nullable | Description |
| `is_archived` | BOOLEAN | Default false | Archive status |
| `created_at` | TIMESTAMPTZ | Not null | Creation time |
| `updated_at` | TIMESTAMPTZ | Not null | Last update |

## 11. Table: `message_versions`

Stores individual versions of a message template.

### Columns

| Column | Type | Constraints | Description |
|---|---|---|---|
| `id` | UUID | PK | Version ID |
| `template_id` | UUID | FK → message_templates.id | Parent template |
| `version_number` | INTEGER | Not null | Version number |
| `message_text` | TEXT | Not null | Message content |
| `format_type` | TEXT | Default `plain` | Formatting mode |
| `format_metadata` | JSONB | Nullable | Supported formatting metadata |
| `created_at` | TIMESTAMPTZ | Not null | Creation time |

### Constraints

```sql
UNIQUE (template_id, version_number)
```

### Rules

- Published versions must be immutable.
- Editing a message creates a new version.
- Approved campaigns reference a specific version.
- Message content must be validated before execution.

## 12. Table: `campaigns`

Stores campaign-level information.

### Columns

| Column | Type | Constraints | Description |
|---|---|---|---|
| `id` | UUID | PK | Campaign ID |
| `owner_id` | UUID | FK → profiles.id | Campaign owner |
| `title` | TEXT | Not null | Campaign title |
| `description` | TEXT | Nullable | Campaign description |
| `message_version_id` | UUID | FK → message_versions.id | Selected message version |
| `status` | TEXT | Not null | Campaign status |
| `approved_at` | TIMESTAMPTZ | Nullable | Approval time |
| `started_at` | TIMESTAMPTZ | Nullable | Execution start |
| `completed_at` | TIMESTAMPTZ | Nullable | Completion time |
| `cancelled_at` | TIMESTAMPTZ | Nullable | Cancellation time |
| `created_at` | TIMESTAMPTZ | Not null | Creation time |
| `updated_at` | TIMESTAMPTZ | Not null | Last update |

### Suggested statuses

- `draft`
- `ready`
- `approved`
- `queued`
- `running`
- `completed`
- `partially_completed`
- `failed`
- `cancelling`
- `cancelled`

### Rules

- A campaign must be explicitly approved before job creation.
- Campaign approval must be an authorized operation.
- Approved campaign content and targets must not be silently changed.
- Cancellation must not imply that already submitted Telegram messages were withdrawn.

## 13. Table: `campaign_targets`

Stores the immutable target snapshot created when a campaign is approved.

### Columns

| Column | Type | Constraints | Description |
|---|---|---|---|
| `id` | UUID | PK | Target snapshot ID |
| `campaign_id` | UUID | FK → campaigns.id | Parent campaign |
| `account_id` | UUID | FK → telegram_accounts.id | Selected account |
| `group_id` | UUID | FK → telegram_groups.id | Selected group |
| `target_snapshot` | JSONB | Not null | Approved target metadata |
| `created_at` | TIMESTAMPTZ | Not null | Snapshot creation time |

### Constraints

```sql
UNIQUE (campaign_id, account_id, group_id)
```

### Rules

- The target snapshot must be created during approval.
- Target records must not be edited after approval.
- Current permission and account status must still be validated at execution time.
- The snapshot preserves what the administrator approved, not a guarantee of future Telegram access.

## 14. Table: `delivery_jobs`

The central execution table.

Each job represents one approved account-to-group delivery operation.

### Columns

| Column | Type | Constraints | Description |
|---|---|---|---|
| `id` | UUID | PK | Job ID |
| `campaign_id` | UUID | FK → campaigns.id | Parent campaign |
| `campaign_target_id` | UUID | FK → campaign_targets.id | Approved target |
| `account_id` | UUID | FK → telegram_accounts.id | Executing account |
| `group_id` | UUID | FK → telegram_groups.id | Target group |
| `worker_id` | UUID | Nullable, FK → worker_instances.id | Current worker |
| `status` | TEXT | Not null | Job status |
| `priority` | INTEGER | Default 0 | Job priority |
| `attempt_count` | INTEGER | Default 0 | Execution attempts |
| `max_attempts` | INTEGER | Default 1 | Maximum automatic attempts |
| `available_at` | TIMESTAMPTZ | Default now | Earliest execution time |
| `claimed_at` | TIMESTAMPTZ | Nullable | Claim time |
| `lease_expires_at` | TIMESTAMPTZ | Nullable | Claim expiry |
| `started_at` | TIMESTAMPTZ | Nullable | Processing start |
| `completed_at` | TIMESTAMPTZ | Nullable | Completion time |
| `telegram_message_id` | BIGINT | Nullable | Telegram message ID, when available |
| `last_error_code` | TEXT | Nullable | Safe error code |
| `last_error_message` | TEXT | Nullable | Sanitized error description |
| `created_at` | TIMESTAMPTZ | Not null | Creation time |
| `updated_at` | TIMESTAMPTZ | Not null | Last update |

### Suggested statuses

- `pending`
- `claimed`
- `processing`
- `succeeded`
- `failed`
- `flood_wait`
- `unknown`
- `cancelled`
- `reconciled`

### Important execution rules

- Job creation must be transaction-safe.
- A job can be claimed by only one active worker lease.
- Claims must be performed through a restricted atomic database function.
- Expired leases must not automatically authorize a message resend.
- An uncertain send outcome must be preserved for reconciliation.
- Only eligible jobs may be executed.

### Attempt policy

Do not configure unlimited retries.

The initial system should favor safe manual recovery over aggressive automatic retries.

## 15. Table: `delivery_logs`

Stores individual execution events and attempt history.

### Columns

| Column | Type | Constraints | Description |
|---|---|---|---|
| `id` | UUID | PK | Log ID |
| `job_id` | UUID | FK → delivery_jobs.id | Related job |
| `worker_id` | UUID | Nullable, FK → worker_instances.id | Reporting worker |
| `event_type` | TEXT | Not null | Event category |
| `previous_status` | TEXT | Nullable | Previous job state |
| `new_status` | TEXT | Nullable | New job state |
| `error_code` | TEXT | Nullable | Safe error classification |
| `message` | TEXT | Nullable | Sanitized event description |
| `metadata` | JSONB | Nullable | Non-sensitive diagnostic metadata |
| `created_at` | TIMESTAMPTZ | Not null | Event time |

### Example event types

- `job_claimed`
- `execution_started`
- `telegram_submission_confirmed`
- `execution_failed`
- `flood_wait_detected`
- `execution_uncertain`
- `job_reconciled`
- `job_cancelled`

### Rules

- Logs should be append-only for application roles.
- Sensitive authentication data must never be recorded.
- Error messages must be sanitized.
- Avoid storing full private Telegram message contents unnecessarily.

## 16. Table: `worker_instances`

Stores worker registration and health information.

### Columns

| Column | Type | Constraints | Description |
|---|---|---|---|
| `id` | UUID | PK | Worker ID |
| `owner_id` | UUID | FK → profiles.id | Owner |
| `worker_name` | TEXT | Not null | Display name |
| `worker_version` | TEXT | Nullable | Worker version |
| `status` | TEXT | Not null | Reported status |
| `last_heartbeat_at` | TIMESTAMPTZ | Nullable | Latest heartbeat |
| `started_at` | TIMESTAMPTZ | Nullable | Worker startup |
| `stopped_at` | TIMESTAMPTZ | Nullable | Last known shutdown |
| `created_at` | TIMESTAMPTZ | Not null | Registration |
| `updated_at` | TIMESTAMPTZ | Not null | Last update |

### Suggested statuses

- `starting`
- `healthy`
- `degraded`
- `stopping`

The dashboard should derive `offline` from stale heartbeat information rather than depending on a worker successfully updating a status field during an unexpected shutdown.

### Rules

- A worker must authenticate before updating its heartbeat.
- Worker identity must be validated.
- A worker must only update its own authorized status.
- Worker registration must not grant unrestricted database access.

## 17. Table: `audit_logs`

Stores important administrative and security events.

### Columns

| Column | Type | Constraints | Description |
|---|---|---|---|
| `id` | UUID | PK | Audit event ID |
| `owner_id` | UUID | Nullable, FK → profiles.id | Related administrator |
| `actor_type` | TEXT | Not null | Actor category |
| `actor_id` | UUID | Nullable | Actor identifier |
| `action` | TEXT | Not null | Action name |
| `resource_type` | TEXT | Nullable | Resource category |
| `resource_id` | UUID | Nullable | Resource identifier |
| `result` | TEXT | Not null | Outcome |
| `ip_address` | INET | Nullable | Source IP when appropriately collected |
| `metadata` | JSONB | Nullable | Safe contextual information |
| `created_at` | TIMESTAMPTZ | Not null | Event time |

### Example actions

- `admin_login`
- `admin_logout`
- `telegram_account_added`
- `telegram_account_disconnected`
- `group_sync_requested`
- `message_created`
- `campaign_approved`
- `campaign_cancelled`
- `worker_registered`
- `security_setting_changed`

Audit records must not contain credentials, session contents, verification codes or other authentication secrets.

## 18. Database Relationships

The principal relationships are:

```mermaid
erDiagram
    PROFILES ||--o{ TELEGRAM_ACCOUNTS : owns
    PROFILES ||--o{ TELEGRAM_GROUPS : manages
    PROFILES ||--o{ CAMPAIGNS : creates
    PROFILES ||--o{ WORKER_INSTANCES : owns

    TELEGRAM_ACCOUNTS ||--o{ ACCOUNT_GROUPS : accesses
    TELEGRAM_GROUPS ||--o{ ACCOUNT_GROUPS : available_to

    PROFILES ||--o{ MESSAGE_TEMPLATES : creates
    MESSAGE_TEMPLATES ||--o{ MESSAGE_VERSIONS : contains

    MESSAGE_VERSIONS ||--o{ CAMPAIGNS : used_by
    CAMPAIGNS ||--o{ CAMPAIGN_TARGETS : snapshots
    CAMPAIGN_TARGETS ||--o{ DELIVERY_JOBS : creates

    TELEGRAM_ACCOUNTS ||--o{ DELIVERY_JOBS : executes
    TELEGRAM_GROUPS ||--o{ DELIVERY_JOBS : receives

    DELIVERY_JOBS ||--o{ DELIVERY_LOGS : records

    WORKER_INSTANCES ||--o{ DELIVERY_JOBS : processes
    WORKER_INSTANCES ||--o{ TELEGRAM_AUTH_REQUESTS : handles

    PROFILES ||--o{ AUDIT_LOGS : generates
```

## 19. Recommended Indexes

Indexes must support frequent dashboard queries and worker operations.

Initial recommended indexes:

| Table | Index | Purpose |
|---|---|---|
| `telegram_accounts` | `(owner_id, status)` | Account filtering |
| `telegram_groups` | `(owner_id, chat_type)` | Group filtering |
| `account_groups` | `(account_id, group_id)` unique | Relationship lookup |
| `message_versions` | `(template_id, version_number)` unique | Version lookup |
| `campaigns` | `(owner_id, status, created_at DESC)` | Campaign listing |
| `campaign_targets` | `(campaign_id)` | Target lookup |
| `delivery_jobs` | `(status, available_at, priority DESC)` | Worker job selection |
| `delivery_jobs` | `(worker_id, lease_expires_at)` | Worker lease management |
| `delivery_jobs` | `(campaign_id, status)` | Campaign progress |
| `delivery_logs` | `(job_id, created_at DESC)` | Job history |
| `worker_instances` | `(owner_id, last_heartbeat_at DESC)` | Worker monitoring |
| `audit_logs` | `(owner_id, created_at DESC)` | Audit history |

Additional indexes should be introduced based on actual query patterns.

Avoid excessive indexing on frequently updated tables.

## 20. Database Constraints and Integrity

The database must enforce important business rules.

### Required constraints

- Valid foreign-key relationships.
- Unique Telegram account registration per owner where applicable.
- Unique account-group relationship.
- Unique message version per template.
- Unique campaign target combination.
- Non-negative attempt counts.
- Positive maximum attempt limits.
- Valid campaign and job status values.
- Required campaign ownership.
- Valid timestamps and expiry relationships.

Use CHECK constraints or PostgreSQL enums for controlled status values.

If statuses are expected to evolve frequently, CHECK constraints may be easier to maintain through migrations.

### State transitions

The application must not permit arbitrary status changes.

Important transitions should be implemented through restricted database functions or controlled transactions.

For example, a job must not jump directly from `pending` to `succeeded` without a valid execution process.

## 21. Row Level Security

Enable RLS on all tables accessible through Supabase's exposed APIs.

### Administrator access

The administrator may access only records they own or are explicitly authorized to manage.

### Worker access

The worker must use a restricted identity.

It may perform only the operations required for:

- Reading eligible authentication requests.
- Updating authorized authentication request states.
- Reading authorized account metadata.
- Updating account synchronization status.
- Reading eligible campaign and job data.
- Claiming eligible jobs through a secure RPC.
- Updating its own heartbeat.
- Recording execution results.

### Important

Do not grant the worker unrestricted access to all database tables.

Use carefully scoped RPC functions for sensitive operations.

Do not rely on frontend route protection as a substitute for RLS.

## 22. Atomic Job Claiming

Job claiming is a critical database operation.

The worker must not claim jobs using an unsafe sequence of separate SELECT and UPDATE statements.

Implement a PostgreSQL function that:

1. Authenticates the worker identity.
2. Validates worker authorization.
3. Selects an eligible pending job.
4. Locks the selected row safely.
5. Updates the job to `claimed`.
6. Assigns the worker ID.
7. Creates a claim timestamp.
8. Sets a lease expiration.
9. Returns the claimed job.

Use transaction-safe row locking, such as `FOR UPDATE SKIP LOCKED`, where appropriate.

The claim function must prevent multiple workers from claiming the same active job.

Lease expiry must trigger recovery evaluation, not automatic message resending.

## 23. Campaign Snapshot Integrity

Campaign approval must execute as a controlled database transaction.

The operation should:

1. Verify administrator authorization.
2. Verify the campaign is eligible for approval.
3. Verify the selected message version.
4. Validate selected accounts and groups.
5. Create immutable campaign target snapshots.
6. Create delivery jobs.
7. Record the approval timestamp.
8. Update campaign state.
9. Record an audit event.

If any critical step fails, the transaction must roll back.

Approved campaign snapshots must not be silently edited.

## 24. Data Retention and Deletion

The following policies must be defined before production:

| Data | Retention consideration |
|---|---|
| Administrator profile | While account remains active |
| Telegram account metadata | Until disconnected or deleted under policy |
| Group metadata | Until no longer needed |
| Authentication requests | Short-lived; delete after expiry |
| Message templates | Until archived or deleted |
| Campaigns | Retain according to business requirements |
| Delivery jobs | Retain for operational traceability |
| Delivery logs | Apply a defined retention period |
| Worker records | Retain useful operational history |
| Audit logs | Apply a security retention policy |

Account disconnection must not automatically delete historical campaign and delivery records.

A separate account-deletion workflow must consider foreign keys and audit requirements.

## 25. Migration Strategy

All schema changes must be stored under:

`supabase/migrations/`

Example migration sequence:

```text
0001_initial_schema.sql
0002_auth_and_profiles.sql
0003_telegram_accounts.sql
0004_groups_and_relationships.sql
0005_authentication_requests.sql
0006_message_templates.sql
0007_campaigns_and_targets.sql
0008_delivery_jobs.sql
0009_worker_monitoring.sql
0010_audit_logs.sql
0011_rls_policies.sql
0012_database_functions.sql
0013_indexes_and_constraints.sql
```

The final migration sequence may differ depending on implementation dependencies.

Requirements:

- Never rewrite an already applied production migration.
- Create a new migration for changes.
- Test migrations locally.
- Test rollback or recovery procedures where feasible.
- Review RLS changes carefully.
- Regenerate application database types after schema changes.

## 26. Initial MVP Database Scope

The first implementation should prioritize:

1. `profiles`
2. `worker_instances`
3. `telegram_accounts`
4. `telegram_auth_requests`
5. `telegram_groups`
6. `account_groups`
7. `message_templates`
8. `message_versions`
9. `campaigns`
10. `campaign_targets`
11. `delivery_jobs`
12. `delivery_logs`
13. `audit_logs`

Do not implement every advanced reporting or retention feature before the core account and campaign workflow is functional.

However, the foundational security boundaries and job consistency requirements must be established from the beginning.

## 27. Final Database Principle

Supabase is the durable source of truth for SAGA Engine's application data and execution coordination.

The local worker owns Telegram session material and performs authorized Telegram operations.

The database records what should happen, who authorized it, which worker executed it, and what result was observed.

**The database must never pretend that a message was sent simply because a job was created or claimed.**