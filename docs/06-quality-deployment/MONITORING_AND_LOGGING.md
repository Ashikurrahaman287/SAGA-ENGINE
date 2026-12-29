# SAGA Engine — Monitoring and Logging

**Document:** MONITORING_AND_LOGGING.md  
**Project:** SAGA Engine  
**Version:** 1.0  
**Status:** Operational Specification  
**Classification:** Internal

---

## 1. Purpose

This document establishes the monitoring, logging, alerting and observability requirements for SAGA Engine.

The system must provide the administrator with a reliable understanding of:

- Whether the dashboard is operational.
- Whether Supabase is reachable.
- Whether the local worker is running.
- Whether Telegram accounts are connected.
- Whether campaigns are executing.
- Whether delivery jobs are succeeding or failing.
- Whether system errors require attention.
- Whether suspicious or unauthorized activity is occurring.

Monitoring must be based on actual system events and database records.

The dashboard must never display fabricated operational statistics.

## 2. Monitoring Architecture

SAGA Engine uses a hybrid monitoring architecture.

```text
                  ADMIN DASHBOARD
                         |
                         v
                 NEXT.JS APPLICATION
                         |
                         v
                     SUPABASE
                         |
          +--------------+--------------+
          |              |              |
          v              v              v
      WORKER          JOB STATUS      AUDIT LOGS
      HEARTBEAT       & DELIVERY      & EVENTS
          |
          v
    LOCAL DOCKER WORKER
          |
          v
     TELEGRAM API
```

The worker periodically reports its operational status to Supabase.

The dashboard reads monitoring information from Supabase and displays it to the administrator.

The worker must not require the dashboard to remain open.

## 3. Monitoring Components

### 3.1 Dashboard monitoring

Monitor:

- Application availability.
- Route errors.
- Server-side exceptions.
- Authentication failures.
- API request failures.
- Supabase connectivity.
- Loading and response failures.

### 3.2 Supabase monitoring

Monitor:

- Database connectivity.
- Database query errors.
- Failed RPC calls.
- Database resource usage.
- Connection exhaustion.
- Authentication errors.
- RLS-related authorization failures.
- Backup availability.

Use Supabase's available project monitoring and logs.

### 3.3 Worker monitoring

Monitor:

- Worker process status.
- Worker identity.
- Heartbeat freshness.
- Worker version.
- Docker container status.
- Last successful database connection.
- Last successful Telegram connection.
- Active job count.
- Queue polling status.
- Processing errors.

### 3.4 Telegram account monitoring

Monitor each registered account independently.

Required information:

- Account display name.
- Masked phone number, if available.
- Account connection status.
- Last successful connection.
- Last successful health check.
- Authentication status.
- Current restriction or cooldown status, when known.
- Last error.
- Session availability status.

Do not expose session contents or authentication secrets.

## 4. Worker Heartbeat

The heartbeat is the primary indicator of worker availability.

### 4.1 Heartbeat behavior

The worker should send a heartbeat approximately every 30 seconds.

The heartbeat should contain:

- Worker ID.
- Worker version.
- Timestamp.
- Process status.
- Supported capabilities.
- Current workload summary.
- Health information.

The heartbeat must be authenticated.

### 4.2 Worker status calculation

Initial freshness thresholds:

| Heartbeat age | Dashboard status |
|---|---|
| 0–60 seconds | Online |
| Over 60–120 seconds | Stale |
| Over 120 seconds | Offline |

The dashboard must calculate status from heartbeat timestamps rather than relying only on a stored `online` boolean.

### 4.3 Worker heartbeat failure

If heartbeat reporting fails:

1. Retry according to a bounded backoff policy.
2. Preserve local operational logs.
3. Avoid accepting new jobs when worker authorization or database state cannot be verified.
4. Resume normal reporting after connectivity returns.
5. Allow the dashboard to identify the worker as stale or offline.

A missing heartbeat does not necessarily prove the worker process has crashed. It may indicate an internet or Supabase connection problem.

## 5. Telegram Account Health

Account health must be tracked separately from worker health.

A worker can be online while one or more Telegram accounts are disconnected.

### Account states

| Status | Meaning |
|---|---|
| Connected | Authenticated and usable |
| Connecting | Connection attempt in progress |
| Disconnected | No active connection |
| Authentication required | Re-authentication needed |
| Restricted | Telegram operation is restricted |
| Cooling down | Waiting before another permitted attempt |
| Error | Unexpected account-level problem |
| Revoked | Session is no longer authorized |
| Disabled | Administrator disabled the account |

### Health monitoring requirements

- Do not repeatedly reconnect accounts in aggressive loops.
- Respect Telegram FloodWait.
- Avoid unnecessary Telegram API requests.
- Distinguish temporary network problems from authentication failures.
- Do not claim an account is healthy based solely on a previous successful connection.
- Record the time of the latest successful health check.

## 6. Campaign Monitoring

Every campaign must expose its actual execution state.

Required campaign information:

- Campaign name.
- Campaign ID.
- Current status.
- Creation timestamp.
- Approval timestamp.
- Execution start time.
- Completion time.
- Total target count.
- Pending jobs.
- Processing jobs.
- Successful jobs.
- Failed jobs.
- Unknown-outcome jobs.
- Cancelled jobs.

### Campaign statuses

- Draft
- Pending approval
- Approved
- Queued
- Running
- Paused
- Completed
- Completed with errors
- Failed
- Cancelled

The campaign status must be derived from valid job and campaign state transitions.

## 7. Delivery Monitoring

Each delivery job must be individually observable.

Required fields:

- Job ID.
- Campaign ID.
- Account ID.
- Group ID.
- Current status.
- Attempt count.
- Created timestamp.
- Claimed timestamp.
- Execution timestamp.
- Completion timestamp.
- Last error category.
- Next eligible attempt, if applicable.

### Delivery status categories

- Pending
- Claimed
- Processing
- Succeeded
- Failed
- Retry scheduled
- Unknown outcome
- Cancelled

### Important rule

An unknown outcome must remain separate from success and failure.

Do not silently convert unknown delivery outcomes into failed jobs.

Do not automatically retry uncertain Telegram operations without reconciliation.

## 8. Logging Architecture

SAGA Engine uses structured logging.

The application should produce machine-readable logs where practical.

Recommended format: JSON.

Example:

```json
{
  "timestamp": "2026-12-29T12:00:00Z",
  "level": "INFO",
  "service": "telegram-worker",
  "event": "worker_heartbeat_sent",
  "worker_id": "worker-local-01",
  "correlation_id": "example-correlation-id"
}
```

The example values are illustrative.

Production logs must use real identifiers generated by the application.

## 9. Log Levels

Use consistent logging levels.

| Level | Purpose |
|---|---|
| DEBUG | Detailed development diagnostics |
| INFO | Normal operational events |
| WARNING | Recoverable abnormal conditions |
| ERROR | Failed operation requiring investigation |
| CRITICAL | Severe failure or security incident |

Production should normally use INFO or higher.

DEBUG logging should be enabled temporarily when required and must not expose sensitive data.

## 10. Logging Categories

### 10.1 Application logs

Record:

- Application startup.
- Application shutdown.
- Route failures.
- Unexpected exceptions.
- Configuration errors.
- Service initialization.

### 10.2 Worker logs

Record:

- Worker startup.
- Worker shutdown.
- Worker registration.
- Heartbeat attempts.
- Job polling.
- Job claims.
- Job completion.
- Recovery operations.
- Database connection failures.

### 10.3 Telegram integration logs

Record:

- Account connection events.
- Authentication state changes.
- Group synchronization events.
- Telegram API operation outcomes.
- FloodWait events.
- Session failures.
- Account disconnections.

Never log:

- Telegram API hash.
- Telegram session strings or file contents.
- Verification codes.
- Two-factor authentication passwords.
- Encryption keys.
- Worker tokens.
- Supabase service-role credentials.

### 10.4 Campaign logs

Record:

- Campaign creation.
- Target selection.
- Campaign approval.
- Job generation.
- Campaign start.
- Campaign pause.
- Campaign cancellation.
- Campaign completion.

### 10.5 Security logs

Record:

- Administrator authentication events.
- Failed login attempts.
- Authorization failures.
- Worker authentication failures.
- Credential rotation.
- Session revocation.
- Emergency stop activation.
- Administrative configuration changes.

## 11. Correlation IDs

Each important operation should have a correlation ID.

Correlation IDs allow the administrator to trace an event across multiple components.

Example:

```text
Campaign
   |
   v
Campaign ID
   |
   v
Delivery Job
   |
   v
Worker Execution
   |
   v
Telegram Operation
   |
   v
Delivery Result
```

Use:

- `campaign_id`
- `job_id`
- `worker_id`
- `account_id`
- `correlation_id`

Do not place sensitive credentials inside correlation IDs.

## 12. Centralized Log Storage

### 12.1 Supabase operational records

Supabase should store durable operational events required by the application.

Relevant tables:

- `delivery_logs`
- `audit_logs`
- `worker_instances`
- `delivery_jobs`

These records support dashboard reporting and operational investigation.

### 12.2 Local worker logs

The Docker worker should maintain local operational logs.

Requirements:

- Persistent log storage.
- Configurable rotation.
- Maximum file-size limits.
- Retention limits.
- Restricted file permissions.
- No secrets or session contents.

### 12.3 Log synchronization

Only relevant structured operational events should be sent to Supabase.

Do not upload unrestricted raw debug logs.

Use bounded retries and avoid allowing logging failures to crash the worker.

## 13. Alerting System

The dashboard should display actionable alerts.

### Critical alerts

- Worker offline.
- Database unavailable.
- Unauthorized worker authentication.
- Encryption or session integrity failure.
- Emergency stop activated.
- Suspicious administrator access.

### Warning alerts

- Worker heartbeat stale.
- Telegram account disconnected.
- Telegram FloodWait.
- Campaign has repeated failures.
- Delivery queue growing unexpectedly.
- Backup verification overdue.

### Informational alerts

- Campaign completed.
- Worker restarted.
- Account connected.
- Backup completed.
- Configuration updated.

Alerts must be based on actual events.

## 14. Alert Deduplication

Repeated identical errors must not create unlimited alerts.

Implement:

- Alert fingerprints.
- Deduplication windows.
- Alert severity.
- First occurrence timestamp.
- Latest occurrence timestamp.
- Occurrence count.
- Acknowledgement status.

Repeated worker heartbeat failures should update an existing incident rather than create a new alert every 30 seconds.

## 15. Dashboard Monitoring Interface

The dashboard should provide a clear operational overview.

### Overview page

Display:

- Worker health.
- Connected Telegram accounts.
- Disconnected accounts.
- Active campaigns.
- Pending jobs.
- Successful deliveries.
- Failed deliveries.
- Unknown outcomes.
- Recent system events.
- Active alerts.

### Execution Monitor

Display:

- Current campaign.
- Job progress.
- Account assignment.
- Target group.
- Delivery status.
- Error details.
- Retry eligibility.
- Execution timestamps.

### Worker page

Display:

- Worker identity.
- Online/stale/offline status.
- Last heartbeat.
- Worker version.
- Docker/process health, when reported.
- Last database connection.
- Last error.
- Current workload.

### Activity page

Display:

- Recent administrative actions.
- Campaign activity.
- Account activity.
- Worker activity.
- Security events.

## 16. Monitoring Refresh Strategy

The dashboard should use Supabase Realtime where appropriate.

Polling may be used as a fallback.

Suggested initial refresh behavior:

| Information | Refresh interval |
|---|---|
| Worker heartbeat display | 15–30 seconds |
| Campaign progress | 5–15 seconds |
| Delivery job updates | Realtime or 5–15 seconds |
| Account health | 30–60 seconds |
| Historical reports | On demand |

Avoid excessive database requests.

Refresh intervals must be configurable where practical.

## 17. Error Handling and Observability

Every significant failure should have:

- Error category.
- Human-readable summary.
- Timestamp.
- Related operation ID.
- Relevant component.
- Retry eligibility.
- Recommended action.

Example:

```text
Component: Telegram Worker
Category: DATABASE_CONNECTION_ERROR
Severity: ERROR
Operation: Job polling
Status: Temporarily unavailable
Action: Check internet connection and Supabase availability.
```

Do not expose stack traces or internal credentials to ordinary dashboard users.

Detailed diagnostics should remain restricted to authorized administrator access.

## 18. Performance Monitoring

Monitor system performance without collecting unnecessary data.

Potential metrics:

- Worker memory usage.
- Worker CPU usage.
- Docker container health.
- Job processing duration.
- Queue waiting time.
- Database query duration.
- API response time.
- Error frequency.
- Database connection failures.

Performance monitoring must not interfere with Telegram operation safety.

## 19. Security and Privacy Requirements

Monitoring must follow the SAGA Engine Security Policy and Privacy and Data Retention Policy.

Mandatory controls:

- Redact sensitive values.
- Restrict log access.
- Encrypt protected log storage.
- Use retention limits.
- Avoid logging message contents unless explicitly required for an approved operational purpose.
- Never log authentication secrets.
- Audit administrative access.
- Protect log exports.
- Prevent public access to internal logs.

A log file must never become an alternative storage location for Telegram session credentials.

## 20. Log Retention

Initial proposed retention:

| Log type | Proposed retention |
|---|---|
| Local worker logs | 14–30 days |
| Delivery logs | 12 months |
| Audit logs | 12 months |
| Security incident records | According to incident policy |
| Temporary diagnostics | Delete after investigation |

Retention must be configurable and aligned with the approved privacy policy.

## 21. Emergency Monitoring

The system must expose an emergency stop control.

When activated:

1. Prevent new campaign jobs from being claimed.
2. Stop unstarted execution where possible.
3. Signal active workers to stop safely.
4. Preserve operational logs.
5. Record the administrator action.
6. Display emergency-stop status.
7. Require an explicit authorized action to resume.

Messages already accepted by Telegram cannot be assumed reversible.

The emergency stop must not delete sessions or operational evidence.

## 22. Monitoring Failure Behavior

Monitoring failures must not silently create unsafe execution behavior.

Examples:

| Failure | Required behavior |
|---|---|
| Heartbeat cannot be sent | Retry with bounded backoff |
| Supabase unavailable | Stop claiming new jobs |
| Logging service unavailable | Keep bounded local logs |
| Telegram unavailable | Report account/network error |
| Dashboard unavailable | Worker continues according to approved policy |
| Monitoring query fails | Show unavailable state, not zero |

Never display zero active jobs simply because the database query failed.

## 23. Monitoring Tests

Required tests:

- [ ] Worker heartbeat is recorded.
- [ ] Stale heartbeat is detected.
- [ ] Offline worker is identified.
- [ ] Account connection state is correct.
- [ ] Campaign metrics match database records.
- [ ] Delivery outcomes are categorized correctly.
- [ ] Unknown outcomes remain separate.
- [ ] Duplicate alerts are suppressed.
- [ ] Sensitive data is redacted.
- [ ] Log rotation works.
- [ ] Retention cleanup works.
- [ ] Emergency stop is recorded.
- [ ] Monitoring failure produces an unavailable state.
- [ ] Dashboard refresh does not create excessive requests.

## 24. Acceptance Criteria

Monitoring and logging are ready for production when:

1. Worker availability is calculated from heartbeat freshness.
2. Account health is independent of worker health.
3. Campaign progress uses actual job records.
4. Delivery outcomes are accurately represented.
5. Unknown outcomes are not misreported.
6. Important operations produce structured logs.
7. Security-sensitive values are never logged.
8. Alerts are deduplicated.
9. Local worker logs persist across container restarts.
10. Log retention is enforced.
11. The emergency stop is observable and auditable.
12. Monitoring failures do not produce misleading dashboard metrics.

## 25. Final Principle

Monitoring must tell the administrator what is actually happening, not what the system assumes is happening.

SAGA Engine must make failures visible, preserve evidence, protect sensitive information and distinguish confirmed outcomes from uncertain ones.

**If the system cannot verify its health or an operation's outcome, it must communicate that uncertainty clearly.**