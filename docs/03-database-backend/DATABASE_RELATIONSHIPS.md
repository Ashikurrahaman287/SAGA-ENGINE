# SAGA Engine — Database Relationships

**Document:** DATABASE_RELATIONSHIPS.md  
**Project:** SAGA Engine  
**Repository:** `Ashikurrahaman287/SAGA-ENGINE`  
**Database:** Supabase PostgreSQL  
**Status:** Architecture Specification  
**Version:** 1.0

---

## 1. Purpose

This document defines the relational architecture of SAGA Engine's PostgreSQL database.

It establishes:

- Relationships between database tables.
- One-to-one, one-to-many and many-to-many relationships.
- Foreign-key ownership.
- Referential integrity.
- Unique relationship constraints.
- Deletion and archival behavior.
- Campaign snapshot consistency.
- Worker ownership.
- Delivery-job integrity.
- Security implications of database relationships.

The database must preserve historical execution information and prevent unauthorized or inconsistent relationships.

## 2. Relationship Design Principles

The database must follow these principles:

1. Every application record has a clear owner.
2. Every foreign key references a valid parent record.
3. A child record must not be associated with an unrelated owner's data.
4. Many-to-many relationships must use dedicated junction tables.
5. Historical campaign records must remain traceable.
6. Approved campaign snapshots must be immutable.
7. Deletion must not silently destroy operational history.
8. Worker ownership must be explicit.
9. Telegram identifiers must remain distinct from application UUIDs.
10. Database constraints must enforce critical business rules.

## 3. Relationship Overview

The main relational model is:

```mermaid id="2afgk2"
erDiagram
    PROFILES ||--o{ TELEGRAM_ACCOUNTS : owns
    PROFILES ||--o{ TELEGRAM_GROUPS : manages
    PROFILES ||--o{ MESSAGE_TEMPLATES : creates
    PROFILES ||--o{ CAMPAIGNS : owns
    PROFILES ||--o{ WORKER_INSTANCES : owns
    PROFILES ||--o{ AUDIT_LOGS : generates

    TELEGRAM_ACCOUNTS ||--o{ ACCOUNT_GROUPS : has
    TELEGRAM_GROUPS ||--o{ ACCOUNT_GROUPS : accessible_through

    MESSAGE_TEMPLATES ||--o{ MESSAGE_VERSIONS : contains
    MESSAGE_VERSIONS ||--o{ CAMPAIGNS : selected_by

    CAMPAIGNS ||--o{ CAMPAIGN_TARGETS : snapshots
    CAMPAIGN_TARGETS ||--o{ DELIVERY_JOBS : generates

    TELEGRAM_ACCOUNTS ||--o{ DELIVERY_JOBS : executes
    TELEGRAM_GROUPS ||--o{ DELIVERY_JOBS : receives

    DELIVERY_JOBS ||--o{ DELIVERY_LOGS : records

    WORKER_INSTANCES ||--o{ TELEGRAM_AUTH_REQUESTS : handles
    WORKER_INSTANCES ||--o{ DELIVERY_JOBS : processes
```

## 4. Administrator Relationships

### 4.1 `profiles` → `telegram_accounts`

**Relationship:** One-to-many.

One administrator may register multiple Telegram accounts.

```text
profiles.id
    |
    └── telegram_accounts.owner_id
```

Rules:

- Every Telegram account must have an owner.
- An account cannot belong to an unrelated administrator.
- Account ownership must be checked during account operations.
- Deleting an administrator must not automatically destroy account execution history.

### 4.2 `profiles` → `telegram_groups`

**Relationship:** One-to-many.

One administrator may manage many discovered Telegram groups and channels.

Rules:

- Group ownership must match the account-management context.
- Groups must not become accessible to another administrator merely because a matching Telegram identifier exists.
- Historical campaign references must remain valid after group archival.

### 4.3 `profiles` → `campaigns`

**Relationship:** One-to-many.

One administrator may create multiple campaigns.

Rules:

- Every campaign must have an owner.
- Only authorized owners can approve or cancel their campaigns.
- Campaign ownership must be validated before creating delivery jobs.

### 4.4 `profiles` → `worker_instances`

**Relationship:** One-to-many.

One administrator may register multiple worker instances in the future.

Initial deployment will normally have one active local worker.

Rules:

- Every worker must have an assigned owner.
- Worker identity must be authenticated independently of the browser.
- Worker ownership must be checked before accessing account or campaign data.

## 5. Telegram Account and Group Relationships

### 5.1 `telegram_accounts` ↔ `telegram_groups`

**Relationship:** Many-to-many.

One Telegram account may access multiple groups, and one group may be accessible through multiple Telegram accounts.

This relationship is implemented using:

`account_groups`

```text
telegram_accounts
       |
       | 1
       |
       | many
account_groups
       | many
       |
       | 1
       |
telegram_groups
```

### 5.2 Why a junction table is necessary

A direct `group_id` column inside `telegram_accounts` would not support multiple groups.

A direct `account_id` column inside `telegram_groups` would not support multiple accounts.

The junction table solves both limitations.

### 5.3 Junction table constraints

Required uniqueness:

```sql
UNIQUE (account_id, group_id)
```

Required foreign keys:

```sql
account_groups.account_id
    REFERENCES telegram_accounts(id)

account_groups.group_id
    REFERENCES telegram_groups(id)
```

### 5.4 Relationship metadata

The relationship must store information specific to the account's access to the group.

Examples:

- Latest known viewing permission.
- Latest known sending permission.
- Last permission verification.
- Last synchronization.

These values belong in `account_groups`, not directly in the global group record.

### 5.5 Permission validation

A relationship record does not permanently guarantee permission.

Before execution:

1. Confirm account authorization.
2. Confirm the account can access the target.
3. Check available send permissions.
4. Respect Telegram restrictions.
5. Reject execution if permission cannot be established.

## 6. Authentication Request Relationships

### `profiles` → `telegram_auth_requests`

**Relationship:** One-to-many.

An administrator may create multiple Telegram authentication requests over time.

### `worker_instances` → `telegram_auth_requests`

**Relationship:** One-to-many.

A worker may process multiple authentication requests.

Rules:

- Authentication requests must have a defined owner.
- A request must have an expiry timestamp.
- An expired request must not be reused.
- Only an authorized worker may process the assigned request.
- Sensitive challenge values must not be stored as ordinary database fields.
- Completed requests must not remain usable for additional authentication.

An authentication request should be associated with the Telegram account created after successful authentication when practical, through an optional account reference or a clearly traceable completion event.

## 7. Message Template Relationships

### 7.1 `message_templates` → `message_versions`

**Relationship:** One-to-many.

A message template may contain multiple versions.

Example:

```text
Message Template: Semester Announcement
    |
    ├── Version 1
    ├── Version 2
    └── Version 3
```

### 7.2 Constraints

```sql
UNIQUE (template_id, version_number)
```

### 7.3 Rules

- Every message version belongs to one template.
- A version must not belong to an unrelated owner.
- New edits create new versions.
- Existing versions must not be silently overwritten.
- Campaigns reference a specific version.

### 7.4 Ownership integrity

A campaign must not reference a message version belonging to another administrator.

This must be enforced by an authorization-aware database operation and, where appropriate, composite foreign-key constraints.

## 8. Campaign Relationships

### 8.1 `campaigns` → `message_versions`

**Relationship:** Many-to-one.

Multiple campaigns may use the same message version.

Rules:

- Each campaign references the exact approved message version.
- The version must belong to the campaign owner.
- Updating a template must not change previously approved campaigns.

### 8.2 `campaigns` → `campaign_targets`

**Relationship:** One-to-many.

One campaign may contain multiple target snapshots.

Each target represents one approved account-to-group combination.

Example:

```text
Campaign A
    |
    ├── Account 1 → Group 1
    ├── Account 1 → Group 2
    ├── Account 2 → Group 1
    └── Account 3 → Group 3
```

### 8.3 Target uniqueness

The following combination must be unique:

```sql
UNIQUE (campaign_id, account_id, group_id)
```

This prevents accidental duplicate target combinations within a campaign.

### 8.4 Snapshot integrity

At approval time:

- Selected account IDs are frozen.
- Selected group IDs are frozen.
- Message version is frozen.
- Campaign configuration is frozen.
- Target relationships are frozen.

Later changes to account metadata or group information must not rewrite the approved campaign snapshot.

Execution must nevertheless validate current account and permission state.

## 9. Delivery Job Relationships

### 9.1 `campaign_targets` → `delivery_jobs`

**Relationship:** One-to-many.

A campaign target normally produces one delivery job.

The initial MVP should use a one-to-one operational mapping:

```sql
UNIQUE (campaign_target_id)
```

If future functionality requires multiple independently authorized delivery attempts or multiple message parts per target, that design must be explicitly revised.

### 9.2 `telegram_accounts` → `delivery_jobs`

**Relationship:** One-to-many.

An account may execute many jobs over time.

### 9.3 `telegram_groups` → `delivery_jobs`

**Relationship:** One-to-many.

A group may receive multiple campaign messages over time.

### 9.4 `worker_instances` → `delivery_jobs`

**Relationship:** One-to-many over execution history.

A worker may process multiple jobs.

A job may be associated with different workers across recovery or reassignment events, so the current `worker_id` field alone is not a complete historical record.

Use `delivery_logs` to preserve worker activity and execution history.

## 10. Delivery Job and Delivery Log Relationships

### `delivery_jobs` → `delivery_logs`

**Relationship:** One-to-many.

Every job may have multiple execution events.

Example:

```text
Delivery Job
    |
    ├── Job created
    ├── Job claimed
    ├── Execution started
    ├── Telegram response received
    └── Final status recorded
```

Rules:

- Logs must reference an existing job.
- Logs should be append-only.
- Logs must not contain session credentials.
- Every important status transition should produce a traceable event.
- Logs should identify the reporting worker when available.

A job's current status is stored in `delivery_jobs`.

Its historical transitions are stored in `delivery_logs`.

## 11. Worker Relationships

A worker interacts with:

- Telegram accounts.
- Authentication requests.
- Delivery jobs.
- Delivery logs.
- Worker monitoring records.

### Ownership rules

A worker must only access resources associated with its authorized owner and assigned scope.

A worker ID in a request payload is not proof of identity.

Worker authentication must be independently verified.

### Worker identity

Use a stable UUID for the logical worker identity.

Do not generate a new identity on every container restart unless the application intentionally registers a new worker instance.

The worker must have a secure identity mechanism and a restricted database interface.

## 12. Cross-Owner Relationship Integrity

This is a critical security requirement.

A foreign key confirms that a referenced record exists. It does not automatically confirm that the record belongs to the same administrator.

Example of an invalid relationship:

```text
Campaign Owner: Administrator A

Selected Telegram Account:
Owner: Administrator B
```

Even if the foreign-key references are valid, this relationship must be rejected.

### Required protections

- Validate ownership in secure database functions.
- Use RLS policies.
- Apply composite foreign keys where they provide useful structural protection.
- Validate ownership during campaign approval.
- Validate account and group relationships before creating jobs.
- Validate worker scope before execution.

### Recommended composite ownership pattern

For tables containing an owner and a referenced resource, consider a unique parent key such as:

```sql
UNIQUE (id, owner_id)
```

Then use a composite foreign key:

```sql
FOREIGN KEY (account_id, owner_id)
REFERENCES telegram_accounts (id, owner_id)
```

This approach can prevent cross-owner references at the database constraint level.

Apply it selectively where the table design supports it.

## 13. Foreign-Key Deletion Rules

Deletion behavior must be deliberate.

Recommended baseline:

| Parent | Child | Recommended behavior |
|---|---|---|
| `profiles` | `telegram_accounts` | Restrict or controlled archival |
| `profiles` | `telegram_groups` | Restrict or controlled archival |
| `profiles` | `campaigns` | Restrict |
| `telegram_accounts` | `account_groups` | Restrict or controlled removal |
| `telegram_groups` | `account_groups` | Restrict or controlled removal |
| `message_templates` | `message_versions` | Restrict |
| `message_versions` | `campaigns` | Restrict |
| `campaigns` | `campaign_targets` | Restrict |
| `campaign_targets` | `delivery_jobs` | Restrict |
| `delivery_jobs` | `delivery_logs` | Restrict |
| `worker_instances` | `delivery_jobs` | Set null where appropriate, preserve logs |

### Important

Do not use cascading deletion indiscriminately.

Deleting an account must not erase historical campaign results.

Deleting a group must not destroy delivery evidence.

Deleting a campaign must not silently remove its delivery logs.

## 14. Soft Deletion and Archival

For important operational entities, prefer explicit lifecycle fields.

Examples:

- `telegram_accounts.deleted_at`
- `telegram_groups.deleted_at`
- `message_templates.is_archived`

### Soft deletion behavior

A soft-deleted account:

- Does not appear in normal active account lists.
- Cannot be selected for new campaigns.
- Retains historical job relationships.
- Can be permanently removed only through a controlled deletion procedure.

A soft-deleted group:

- Does not appear as a normal active target.
- Retains historical campaign references.
- Cannot be newly selected unless restored and revalidated.

## 15. Campaign Snapshot and Referential Integrity

Approved campaign targets must preserve what the administrator approved.

However, there is an important distinction between:

**Historical identity:** Which account and group were selected?

**Current operational eligibility:** Can that account still access and send to that group?

These are separate concerns.

The snapshot preserves historical selection.

The worker checks current operational eligibility before execution.

Do not mutate a snapshot merely because account permissions later change.

## 16. Data Consistency During Campaign Approval

Campaign approval must be atomic.

Recommended transaction:

```mermaid id="5p7jhb"
flowchart TD
    A[Approval Request] --> B[Verify Administrator]
    B --> C[Lock Campaign]
    C --> D[Validate Message Version]
    D --> E[Validate Account Ownership]
    E --> F[Validate Group Relationships]
    F --> G[Create Target Snapshots]
    G --> H[Create Delivery Jobs]
    H --> I[Update Campaign State]
    I --> J[Write Audit Event]
    J --> K[Commit Transaction]
```

If a critical step fails, the transaction must roll back.

Do not leave a campaign marked approved when its target jobs were only partially created.

## 17. Database-Level Integrity Rules

The following constraints are mandatory or strongly recommended:

### Unique constraints

- One profile per Supabase Auth user.
- Unique active Telegram account per owner and Telegram user ID.
- One account-group relationship per account and group.
- One message version number per template.
- One account-group target combination per campaign.
- One initial delivery job per campaign target.

### Check constraints

- Valid status values.
- Positive attempt limits.
- Non-negative attempt counts.
- Valid expiry timestamps.
- Required ownership fields.
- Appropriate timestamp relationships.

### Foreign keys

All major relationships must have explicit foreign keys.

### Transactions

The following operations must be transaction-safe:

- Campaign approval.
- Delivery job creation.
- Atomic job claiming.
- Job state transitions.
- Account disconnection where multiple records require coordinated updates.

## 18. RLS and Relationship Security

RLS must be enabled on application tables exposed through Supabase APIs.

### Administrator policies

The administrator may only access records within the authorized ownership boundary.

### Worker policies

The worker must have only the permissions necessary for its operational responsibilities.

Prefer restricted database functions for:

- Claiming jobs.
- Completing jobs.
- Recording execution results.
- Managing authentication request states.

Never rely solely on an account ID, worker ID or campaign ID supplied by the frontend.

### Security validation

Every privileged operation must validate:

1. Actor identity.
2. Actor authorization.
3. Resource ownership.
4. Resource state.
5. Allowed transition.
6. Required relationship integrity.

## 19. Future Scalability Considerations

The relational design should support:

- Multiple administrator profiles if later required.
- Multiple worker instances.
- Multiple authorized Telegram accounts.
- Multiple groups and channels.
- Multiple campaigns.
- Historical reporting.
- Advanced execution analytics.

However, the initial implementation must remain simple.

Do not introduce tenant-management complexity or unnecessary abstraction without an actual product requirement.

## 20. Final Relationship Principles

The database relationship model must guarantee that:

- Every resource has an accountable owner.
- Accounts and groups are connected through explicit relationships.
- Campaigns reference immutable message versions.
- Approved targets remain traceable.
- Delivery jobs reference approved campaign targets.
- Worker actions remain attributable.
- Historical execution records survive archival.
- Cross-owner references are rejected.
- RLS and database constraints work together.

**A valid foreign key is not automatically a valid business relationship. SAGA Engine must enforce both referential integrity and ownership integrity.**