# SAGA Engine — Queue and Job Processing Specification

**Document:** QUEUE_AND_JOB_PROCESSING.md  
**Project:** SAGA Engine  
**Architecture:** Supabase PostgreSQL + Local Python Worker  
**Queue Model:** Database-backed durable job queue  
**Redis:** Optional future enhancement  
**Status:** Architecture Specification  
**Version:** 1.0

---

## 1. Purpose

This document defines the job queue and execution lifecycle of SAGA Engine.

The queue system is responsible for:

- Creating delivery jobs from approved campaigns.
- Persisting jobs reliably.
- Assigning jobs to workers.
- Preventing duplicate claims.
- Managing job execution.
- Tracking delivery outcomes.
- Handling failures.
- Managing retries.
- Supporting cancellation.
- Recovering interrupted jobs.
- Maintaining an auditable execution history.

The initial implementation will use Supabase PostgreSQL as the durable job queue.

Redis is not required for the MVP.

## 2. Queue Architecture

### 2.1 Architecture overview

```mermaid
flowchart TD
    A[Admin Dashboard]
    A --> B[Campaign Approval]
    B --> C[Supabase Transaction]
    C --> D[Campaign Snapshot]
    C --> E[Delivery Jobs]

    E --> F[PostgreSQL Job Queue]

    F --> G[Local Python Worker]
    G --> H[Atomic Job Claim RPC]
    H --> I[Job Validation]
    I --> J[Telegram Execution]
    J --> K[Result Processing]
    K --> L[Supabase Job Update]
    L --> M[Dashboard Monitoring]
```

### 2.2 Core principle

Supabase PostgreSQL is the source of truth for job state.

The worker may maintain temporary in-memory execution information, but permanent job state must be stored in PostgreSQL.

A worker restart must not erase job history.

## 3. Job Creation

Jobs are created when an administrator confirms an approved campaign.

### Job creation sequence

1. Administrator creates a campaign.
2. Administrator selects authorized Telegram accounts.
3. Administrator selects target groups.
4. Administrator selects approved message content.
5. Administrator reviews the campaign.
6. Administrator confirms execution.
7. Backend validates campaign eligibility.
8. Backend creates an immutable campaign execution snapshot.
9. Backend generates delivery jobs.
10. Jobs are inserted into Supabase in one database transaction.

### Job granularity

Each delivery job represents one intended operation:

**One Telegram account + one target conversation + one approved campaign message.**

Example:

- Campaign: University Announcement.
- Account A: Group 1 and Group 2.
- Account B: Group 1.

The system creates three independent delivery jobs.

### Idempotency

Campaign approval must be idempotent.

If the administrator double-clicks the approval button or a network retry occurs, the backend must not generate duplicate jobs.

Use a unique campaign execution identifier and database constraints.

## 4. Job Data Structure

Each delivery job should contain the following logical fields.

| Field | Purpose |
|---|---|
| id | Unique job identifier |
| campaign_id | Parent campaign |
| campaign_target_id | Intended target |
| account_id | Telegram account |
| group_id | Telegram group/channel |
| worker_id | Current assigned worker |
| status | Current job state |
| priority | Scheduling priority |
| attempts | Execution attempts |
| max_attempts | Configured retry ceiling |
| available_at | Earliest eligible execution time |
| claimed_at | Claim timestamp |
| lease_expires_at | Claim lease expiration |
| started_at | Execution start |
| completed_at | Terminal timestamp |
| last_error_code | Classified error |
| last_error_message | Sanitized error |
| telegram_message_id | Confirmed Telegram message identifier, when available |
| created_at | Creation timestamp |
| updated_at | Last update timestamp |

Use database-generated timestamps where possible.

Do not trust timestamps supplied by the browser.

## 5. Job Status Lifecycle

### 5.1 Supported states

| State | Meaning |
|---|---|
| pending | Created and waiting |
| queued | Eligible for execution |
| claimed | Assigned to a worker |
| running | Execution started |
| succeeded | Telegram confirmed successful operation |
| failed | Definite unsuccessful outcome |
| retry_wait | Eligible for a future retry |
| cancelled | Cancelled before execution |
| unknown | Outcome cannot be confirmed |
| blocked | Execution prevented by policy or permissions |

### 5.2 State transition diagram

```mermaid
stateDiagram-v2
    [*] --> pending
    pending --> queued

    queued --> claimed
    queued --> cancelled

    claimed --> running
    claimed --> queued: Safe lease recovery
    claimed --> cancelled

    running --> succeeded
    running --> failed
    running --> retry_wait
    running --> unknown
    running --> blocked

    retry_wait --> queued
    retry_wait --> cancelled

    unknown --> succeeded: Reconciliation confirms delivery
    unknown --> failed: Reconciliation confirms no delivery
    unknown --> queued: Safe retry explicitly approved

    succeeded --> [*]
    failed --> [*]
    cancelled --> [*]
    blocked --> [*]
```

### 5.3 State transition rules

- Every transition must be validated.
- The backend must enforce allowed transitions.
- Workers cannot arbitrarily modify job ownership.
- Terminal states must not be silently overwritten.
- Unknown outcomes require reconciliation.
- All meaningful transitions must be recorded.

## 6. Atomic Job Claiming

Atomic claiming is one of the most important parts of the queue architecture.

Two workers must never claim the same active job simultaneously.

Even if the MVP uses only one worker, the database must enforce this property.

### 6.1 Claiming process

The worker calls a restricted database function:

`claim_delivery_jobs`

The function:

1. Authenticates the worker.
2. Verifies worker authorization.
3. Finds eligible jobs.
4. Locks eligible records.
5. Uses `FOR UPDATE SKIP LOCKED`.
6. Assigns selected jobs to the worker.
7. Sets claim timestamps.
8. Sets lease expiration.
9. Returns claimed records.

### 6.2 Conceptual SQL example

The following is an architectural illustration. Production SQL must be implemented and tested through Supabase migrations.

```sql
WITH eligible_jobs AS (
    SELECT id
    FROM delivery_jobs
    WHERE status = 'queued'
      AND available_at <= NOW()
    ORDER BY priority DESC, created_at ASC
    FOR UPDATE SKIP LOCKED
    LIMIT 5
)
UPDATE delivery_jobs AS jobs
SET
    status = 'claimed',
    worker_id = authenticated_worker_id(),
    claimed_at = NOW(),
    lease_expires_at = NOW() + INTERVAL '2 minutes',
    updated_at = NOW()
FROM eligible_jobs
WHERE jobs.id = eligible_jobs.id
RETURNING jobs.*;
```

The production implementation must derive the authenticated worker identity from trusted server-side authentication context, not from a caller-supplied worker ID.

### 6.3 Claiming requirements

- Claiming must happen inside one database transaction.
- Worker identity must be verified.
- Claim limits must be enforced.
- Only eligible jobs may be claimed.
- Expired leases must be handled separately.
- Claim operations must be auditable.

## 7. Job Leases

A lease represents temporary ownership of a claimed job.

It prevents abandoned jobs from remaining permanently locked.

### Initial lease configuration

```text
JOB_LEASE_DURATION_SECONDS=120
JOB_LEASE_RENEW_INTERVAL_SECONDS=30
```

These are initial engineering defaults and should be tuned after integration testing.

### Lease renewal

While processing a job, the worker periodically renews its lease.

Renewal must verify:

- The job is still assigned to that worker.
- The lease is still valid.
- The job remains in an eligible active state.

### Lease expiration

When a lease expires:

- The database marks the job as eligible for recovery.
- The recovery process evaluates its execution state.
- Jobs that definitely never started may return to the queue.
- Jobs with possible external side effects must enter reconciliation or unknown state.

**Lease expiration does not prove that Telegram did not receive a message.**

## 8. Job Execution Lifecycle

### Detailed execution process

1. Worker polls the queue.
2. Worker claims eligible jobs.
3. Worker receives job identifiers and approved execution data.
4. Worker validates campaign status.
5. Worker validates account status.
6. Worker validates group access.
7. Worker validates execution permissions.
8. Worker checks cancellation state.
9. Worker records execution start.
10. Worker submits the Telegram operation.
11. Worker evaluates the response.
12. Worker records the result.
13. Worker releases local execution resources.

### Execution boundary

The worker must distinguish:

- Job claimed.
- Job execution started.
- External request submitted.
- External request confirmed.
- External request outcome uncertain.

This distinction is essential for safe recovery.

## 9. Delivery Reliability

### 9.1 Exactly-once limitations

SAGA Engine cannot guarantee exactly-once Telegram message delivery through a normal database transaction.

PostgreSQL and Telegram do not participate in one shared atomic transaction.

For example:

1. Worker submits a message.
2. Telegram accepts the message.
3. Network connection fails.
4. Worker cannot persist the successful result.

The database may still show an unfinished job.

Blindly retrying could send the same message twice.

### 9.2 Delivery outcome classification

| Outcome | Job state |
|---|---|
| Confirmed success | succeeded |
| Confirmed rejection | failed |
| Temporary failure before submission | retry_wait |
| Uncertain submission result | unknown |
| Permission denied | blocked or failed |
| Telegram restriction | blocked or failed |

### 9.3 Unknown outcome policy

When the outcome is uncertain:

1. Stop automatic retries.
2. Record the last known execution stage.
3. Preserve account and target identifiers.
4. Store safe diagnostic information.
5. Attempt reconciliation where reliable evidence exists.
6. Require explicit resolution when evidence is insufficient.

Do not assume that the absence of a local success record means no Telegram message was sent.

## 10. Retry Policy

Retries must be controlled and error-specific.

### Retryable situations

- Supabase connection interruption before job execution.
- Temporary connection failure before external submission.
- Worker startup failure before execution begins.
- Clearly identified transient backend failure.

### Non-retryable situations

- Invalid Telegram session.
- Missing group permissions.
- Disabled account.
- Invalid target.
- Explicitly blocked operation.
- Campaign cancellation.
- Unresolved delivery outcome.

### Backoff strategy

For eligible retryable failures, use exponential backoff with jitter.

Conceptual formula:

```text
delay = min(
    base_delay * (2 ** attempt_number),
    maximum_delay
) + random_jitter
```

Suggested starting values:

```text
RETRY_BASE_DELAY_SECONDS=15
RETRY_MAX_DELAY_SECONDS=900
DEFAULT_MAX_ATTEMPTS=3
```

These values are not universal Telegram limits.

### Retry rules

- Retry decisions must be recorded.
- Attempts must be incremented consistently.
- Maximum attempts must be enforced by the backend.
- A retry must never bypass Telegram FloodWait.
- Unknown outcomes must not enter ordinary automatic retry logic.

## 11. Telegram FloodWait Handling

When Telegram returns a FloodWait response:

1. Identify the affected account.
2. Read the requested wait duration.
3. Stop the affected operation.
4. Record the restriction event.
5. Set the account's next eligible operation time.
6. Schedule eligible work only after the required waiting period.
7. Continue unrelated account operations when safe.

Do not repeatedly submit operations during a FloodWait period.

Do not attempt to evade Telegram restrictions by switching accounts, rotating identities or distributing restricted activity.

## 12. Concurrency Control

Concurrency must be controlled at several levels.

### Global concurrency

Controls the number of jobs processed by the worker simultaneously.

### Per-account concurrency

Controls the number of simultaneous operations using one Telegram account.

### Target-level controls

Avoid conflicting concurrent operations against the same conversation where ordering or consistency matters.

### Initial configuration

```text
MAX_GLOBAL_CONCURRENCY=2
MAX_PER_ACCOUNT_CONCURRENCY=1
```

The initial implementation should favor reliability over maximum throughput.

### Requirements

- Account-level execution locks.
- Safe task cancellation.
- Bounded queues.
- No uncontrolled background task creation.
- No concurrent execution beyond configured limits.

## 13. Job Cancellation

The administrator must be able to cancel eligible campaign work.

### Cancellation behavior

| Job state | Expected behavior |
|---|---|
| pending | Cancel |
| queued | Cancel |
| claimed | Cancel if execution has not started |
| running | Request cooperative cancellation |
| succeeded | Cannot undo delivery through queue cancellation |
| failed | Preserve failure history |
| unknown | Reconciliation required |

### Important

Cancellation is not message deletion.

Once Telegram accepts an operation, cancelling the job cannot guarantee that the message will be removed.

### Campaign cancellation

When a campaign is cancelled:

- Prevent new jobs from being claimed.
- Cancel eligible queued jobs.
- Request cancellation for running jobs where safe.
- Preserve already completed operations.
- Mark uncertain operations for reconciliation.
- Record the administrator's action.

## 14. Job Priority and Scheduling

The queue should support a priority field.

Initial priority levels:

| Priority | Meaning |
|---|---|
| 1 | Low |
| 2 | Normal |
| 3 | High |

Normal campaign jobs should use priority 2.

Priority must never override account restrictions, campaign approval or permission validation.

Scheduling should also consider `available_at`.

The worker must not execute a job before its scheduled eligibility time.

## 15. Job Recovery

The recovery manager identifies incomplete jobs.

### Recovery scenarios

**Scenario A — Unclaimed job**

The job remains queued.

**Scenario B — Claimed, execution not started**

The job can be safely released after verifying that no external operation was submitted.

**Scenario C — Execution started, no confirmed submission**

The system must evaluate whether submission could have occurred.

**Scenario D — Telegram may have accepted the operation**

Move the job into unknown state.

**Scenario E — Confirmed success, database update failed**

Reconciliation should recover the result where reliable evidence is available.

### Recovery rules

- Recovery must be idempotent.
- Recovery must not overwrite terminal success.
- Recovery must not automatically resend uncertain messages.
- Recovery actions must be logged.
- Lease ownership must be verified.

## 16. Queue Monitoring

The dashboard should display:

- Total jobs.
- Pending jobs.
- Queued jobs.
- Claimed jobs.
- Running jobs.
- Successful jobs.
- Failed jobs.
- Retry-wait jobs.
- Unknown jobs.
- Cancelled jobs.
- Blocked jobs.

### Performance indicators

- Average execution duration.
- Average queue waiting time.
- Success rate.
- Failure rate.
- Unknown outcome count.
- Retry count.
- Last successful job timestamp.

Metrics must be calculated from actual stored records.

Do not generate fabricated operational statistics.

## 17. Database Functions

The following restricted PostgreSQL functions are recommended.

| Function | Responsibility |
|---|---|
| approve_campaign_and_create_jobs | Approve campaign and create jobs atomically |
| claim_delivery_jobs | Atomically claim eligible jobs |
| renew_delivery_job_lease | Renew an active lease |
| mark_delivery_job_started | Record execution start |
| update_delivery_job | Apply an allowed state transition |
| record_delivery_event | Append execution history |
| request_campaign_cancellation | Cancel eligible campaign work |
| recover_expired_delivery_jobs | Evaluate expired leases |
| reconcile_unknown_delivery_job | Resolve uncertain outcomes |

### Database function requirements

- Validate authenticated worker identity.
- Validate job ownership.
- Validate state transitions.
- Use transaction-safe updates.
- Prevent cross-owner access.
- Use consistent timestamps.
- Preserve audit history.
- Restrict function execution privileges.

Do not expose unrestricted table updates to the worker.

## 18. Delivery Logs and Audit History

Every significant job event should be recorded.

Suggested events:

```text
job_created
job_queued
job_claimed
job_started
job_lease_renewed
telegram_submission_started
telegram_submission_confirmed
job_succeeded
job_failed
job_retry_scheduled
job_cancel_requested
job_cancelled
job_marked_unknown
job_reconciled
job_blocked
```

Each event should include:

- Event identifier.
- Job identifier.
- Campaign identifier.
- Account identifier.
- Worker identifier, when applicable.
- Event type.
- Timestamp.
- Sanitized metadata.

Avoid recording full message content or secret authentication material in event logs.

## 19. Optional Redis Integration

Redis is not required for the initial implementation.

PostgreSQL remains the durable source of truth.

Redis may be introduced later for:

- High-volume scheduling.
- Distributed rate limiting.
- Temporary coordination.
- Performance optimization.
- Short-lived operational caching.

If Redis is introduced:

- Do not make Redis the only record of job state.
- Preserve PostgreSQL as the durable source of truth.
- Define recovery behavior for Redis outages.
- Avoid duplicate execution during queue synchronization.
- Maintain consistent job identity.

## 20. Security Requirements

The queue system must enforce:

1. Only approved campaigns create executable jobs.
2. Only authenticated workers claim jobs.
3. Workers can access only authorized job scopes.
4. Workers cannot claim arbitrary account jobs.
5. Job ownership must be verified on updates.
6. Campaign snapshots cannot be silently modified.
7. Message contents must be validated before execution.
8. Job operations must be auditable.
9. Database credentials must remain protected.
10. Unknown outcomes must not trigger blind retries.

## 21. Testing Requirements

### Unit tests

- Job state transitions.
- Retry calculations.
- Priority ordering.
- Cancellation rules.
- Lease calculations.
- Error classification.
- Unknown outcome handling.

### Database integration tests

- Atomic claims.
- Concurrent claim prevention.
- Lease renewal.
- Lease expiration.
- Ownership validation.
- Campaign approval transaction.
- Idempotent job creation.
- Recovery operations.

### Worker integration tests

- Job polling.
- Job execution.
- Telegram success response.
- Definite Telegram failure.
- FloodWait.
- Backend interruption.
- Worker crash.
- Cancellation.
- Unknown delivery outcome.

### Concurrency tests

Simulate multiple workers claiming jobs simultaneously.

Verify that no active job is assigned to multiple workers.

## 22. MVP Acceptance Criteria

The queue system is ready for MVP when:

- Campaign approval creates jobs transactionally.
- Duplicate approval cannot create duplicate jobs.
- Jobs persist across worker restarts.
- Claims are atomic.
- Worker ownership is verified.
- Leases can be renewed.
- Expired leases are recovered safely.
- Execution states are recorded accurately.
- Retries follow classified error rules.
- FloodWait is respected.
- Cancellation behaves predictably.
- Unknown delivery outcomes are preserved.
- Job history is auditable.
- Dashboard metrics reflect real database records.
- Automated queue and recovery tests pass.

## 23. Final Architecture Principle

The SAGA Engine queue must prioritize correctness over throughput.

**A job must never be considered successfully delivered without reliable confirmation, and an uncertain operation must never be blindly repeated.**

PostgreSQL provides durable state, the worker performs controlled execution, and Telegram remains the external authority for actual message submission.