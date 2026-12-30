# SAGA Engine — Worker Specification

**Document:** WORKER_SPECIFICATION.md  
**Project:** SAGA Engine  
**Repository:** `Ashikurrahaman287/SAGA-ENGINE`  
**Runtime:** Python  
**Telegram Library:** Telethon  
**Deployment:** Local Docker Container  
**Backend:** Supabase  
**Status:** Architecture Specification  
**Version:** 1.0

---

## 1. Purpose

This document defines the internal architecture and operational behavior of the SAGA Engine Telegram worker.

It establishes:

- Worker responsibilities.
- Python application structure.
- Worker startup and shutdown.
- Telegram client management.
- Account authentication.
- Session storage.
- Supabase communication.
- Job polling and execution.
- Execution concurrency.
- Error handling.
- Recovery mechanisms.
- Worker health monitoring.
- Security requirements.
- Testing requirements.

The worker must execute only explicitly authorized operations.

## 2. Worker Architecture Overview

The worker is a standalone Python application running inside Docker.

It operates independently of the Next.js dashboard.

### Core responsibilities

1. Authenticate with Supabase using a restricted worker identity.
2. Register itself with the backend.
3. Maintain a heartbeat.
4. Manage authorized Telegram account sessions.
5. Synchronize accessible groups and channels.
6. Poll for approved delivery jobs.
7. Claim jobs atomically.
8. Validate execution eligibility.
9. Execute approved operations through Telethon.
10. Report results to Supabase.
11. Handle failures safely.
12. Recover after restarts.

### High-level architecture

```mermaid
flowchart TD
    A[Worker Entry Point]
    A --> B[Configuration Manager]
    A --> C[Worker Identity]
    A --> D[Health Monitor]

    A --> E[Worker Orchestrator]

    E --> F[Account Manager]
    E --> G[Authentication Manager]
    E --> H[Group Synchronizer]
    E --> I[Job Processor]

    I --> J[Job Claim Manager]
    I --> K[Execution Engine]

    K --> L[Telegram Client Manager]
    L --> M[Telethon]

    F --> N[Encrypted Session Storage]
    G --> N
    L --> N

    E --> O[Supabase Client]
    D --> O
    I --> O
```

## 3. Worker Technology Stack

| Component | Technology |
|---|---|
| Programming language | Python |
| Telegram integration | Telethon |
| Backend communication | Supabase Python client / authenticated HTTPS |
| Configuration | Pydantic Settings |
| Data validation | Pydantic |
| Logging | Python logging |
| Async execution | asyncio |
| Containerization | Docker |
| Orchestration | Docker Compose |
| Testing | pytest |
| Async testing | pytest-asyncio |

Pin compatible dependency versions.

Do not install dependencies dynamically during production execution.

## 4. Internal Project Structure

Worker source location:

`services/telegram-worker/`

Recommended structure:

```text
services/
└── telegram-worker/
    ├── main.py
    ├── requirements.txt
    ├── pyproject.toml
    │
    ├── config/
    │   ├── settings.py
    │   └── validation.py
    │
    ├── accounts/
    │   ├── account_manager.py
    │   ├── account_repository.py
    │   └── account_state.py
    │
    ├── authentication/
    │   ├── auth_manager.py
    │   ├── challenge_handler.py
    │   └── auth_state.py
    │
    ├── telegram/
    │   ├── client_manager.py
    │   ├── session_manager.py
    │   ├── connection_manager.py
    │   ├── permission_checker.py
    │   └── exception_mapper.py
    │
    ├── groups/
    │   ├── group_sync.py
    │   └── group_repository.py
    │
    ├── campaign/
    │   ├── campaign_executor.py
    │   ├── message_builder.py
    │   └── execution_validator.py
    │
    ├── queue/
    │   ├── job_poller.py
    │   ├── job_claim.py
    │   ├── job_processor.py
    │   ├── job_state.py
    │   └── recovery_manager.py
    │
    ├── monitoring/
    │   ├── heartbeat.py
    │   ├── health_check.py
    │   └── metrics.py
    │
    ├── security/
    │   ├── encryption.py
    │   ├── secret_manager.py
    │   └── sanitization.py
    │
    ├── backend/
    │   ├── supabase_client.py
    │   ├── worker_auth.py
    │   ├── rpc_client.py
    │   └── repositories.py
    │
    ├── utils/
    │   ├── clock.py
    │   ├── retry.py
    │   └── exceptions.py
    │
    └── tests/
        ├── test_accounts.py
        ├── test_authentication.py
        ├── test_job_processing.py
        ├── test_session_security.py
        ├── test_recovery.py
        └── test_monitoring.py
```

This is the intended logical structure. The implementation may consolidate small modules when doing so improves maintainability.

## 5. Worker Startup Lifecycle

The worker must use a controlled startup sequence.

```mermaid
flowchart TD
    A[Container Starts]
    A --> B[Load Configuration]
    B --> C[Validate Secrets]
    C --> D[Initialize Logging]
    D --> E[Authenticate Worker]
    E --> F[Register Worker]
    F --> G[Initialize Session Storage]
    G --> H[Load Authorized Accounts]
    H --> I[Initialize Telegram Clients]
    I --> J[Start Heartbeat]
    J --> K[Start Polling]
    K --> L[Worker Operational]
```

### Startup requirements

- Invalid configuration must prevent execution.
- Encryption configuration must be validated before loading sessions.
- Worker identity must be authenticated.
- Account ownership must be verified.
- Telegram clients must be initialized safely.
- A failed Telegram account must not crash unrelated account operations.
- The worker must report degraded health when necessary.

### Proposed identity and credential startup model

**Status:** Proposed by Task 00.3; implementation not authorized.

Before polling or processing work, the worker must complete the proposed identity sequence in `../04-security/WORKER_IDENTITY_AND_CREDENTIAL_SECURITY.md`:

1. Load the active Ed25519 signing private key from protected local storage.
2. Load the active X25519 HPKE private key from separate protected storage.
3. Authenticate the worker with a signed Supabase RPC request.
4. Verify that the server-derived worker ID, signing key, worker status, and key fingerprint are active.
5. Reject startup when signing or worker status is suspended, revoked, expired, or ambiguous.
6. Start heartbeat and challenge/job polling only after signed authentication succeeds.

The worker must not use a caller-supplied worker ID as identity proof. It must not use a Supabase service-role key or administrator browser token as its normal credential.

Every privileged worker request must use the canonical Ed25519 request signature, timestamp, unique nonce, canonical path, and body hash specified in the proposed security document.

The worker identity key and HPKE encryption key are separate. Registration of an HPKE public key is permitted only after the Ed25519 identity key is active and verified.

## 6. Worker Orchestrator

The orchestrator coordinates worker modules.

Responsibilities:

- Initialize services.
- Manage background tasks.
- Start and stop execution loops.
- Coordinate account clients.
- Monitor task failures.
- Prevent duplicate background processes.
- Trigger controlled shutdown.

The orchestrator must not contain all business logic directly.

Each functional module should have a clearly defined responsibility.

## 7. Telegram Account Manager

The account manager handles authorized Telegram account lifecycle operations.

### Responsibilities

- Load account metadata from Supabase.
- Initialize available account sessions.
- Connect and disconnect Telegram clients.
- Monitor account status.
- Handle reauthentication requirements.
- Update account synchronization information.
- Disconnect disabled accounts.
- Prevent duplicate client initialization.

### Account states

```text
pending
connected
disconnected
reauth_required
restricted
error
disabled
```

### Account isolation

Each Telegram account must have an independent client and session context.

A failure in one account must not automatically terminate all other account connections.

## 8. Telegram Authentication Manager

The authentication manager coordinates the initial login process.

### Supported flow

1. Administrator requests account connection.
2. Dashboard creates an authentication request.
3. Worker receives the request.
4. Worker initializes the Telegram authentication process.
5. Telegram issues the applicable verification challenge.
6. Dashboard displays a safe challenge status.
7. Administrator submits the required verification input.
8. Worker processes the challenge.
9. Two-step verification is handled if required.
10. Worker confirms successful authentication.
11. Session is securely persisted locally.
12. Account metadata is synchronized to Supabase.

### Security rules

- Authentication codes must not appear in logs.
- Two-step verification passwords must not appear in logs.
- Session strings must never be returned to the browser.
- Authentication challenges must expire.
- Cancelled challenges must become unusable.
- The worker must not store plaintext authentication material unnecessarily.
- Session files must be encrypted at rest.

### Authentication failure handling

Possible outcomes:

- Invalid verification code.
- Expired verification code.
- Two-step verification required.
- Incorrect two-step password.
- Network failure.
- Telegram authentication restriction.
- Session persistence failure.

Each outcome must map to a safe application status.

## 9. Telegram Client Manager

The client manager is responsible for Telethon client lifecycle.

### Responsibilities

- Create clients for authorized accounts.
- Load protected session data.
- Connect and disconnect clients.
- Validate authorization.
- Track connection state.
- Handle reconnection.
- Avoid duplicate clients.
- Close resources during shutdown.

### Design requirements

- Reuse initialized clients where appropriate.
- Do not create a new client for every delivery job.
- Maintain account isolation.
- Use controlled reconnection.
- Do not reconnect indefinitely without backoff.
- Never bypass Telegram account restrictions.

### Connection health

A connected client must not automatically be considered fully operational.

The worker must distinguish:

- Client initialized.
- Network connection established.
- Telegram authorization valid.
- Account eligible for the requested operation.

## 10. Session Manager

The session manager controls local Telegram session storage.

### Storage location

Use a Docker persistent volume mounted to a protected application directory.

Example:

```text
/app/local-data/sessions/
```

### Responsibilities

- Create session storage.
- Load authorized sessions.
- Protect session files.
- Persist session updates.
- Detect corrupted sessions.
- Remove revoked sessions.
- Prevent unauthorized file access.

### Encryption

Session data must be encrypted at rest using an established, reviewed encryption approach.

Requirements:

- Use authenticated encryption.
- Protect encryption keys separately from session files.
- Never hardcode encryption keys.
- Never commit session files.
- Restrict filesystem permissions.
- Ensure backups preserve confidentiality.
- Test restoration before relying on backups.

If the chosen Telethon session backend does not support transparent encryption, implement a secure storage adapter or an encrypted database-backed session approach. Do not assume that encrypting a filename or directory alone protects session contents.

## 11. Group Synchronization Manager

The group synchronizer retrieves group and channel metadata through authorized accounts.

### Responsibilities

- Retrieve accessible conversations.
- Identify group and channel types.
- Synchronize titles and usernames.
- Update account-group relationships.
- Record permission information.
- Report synchronization results.

### Synchronization rules

- Only synchronize conversations accessible through the authorized account.
- Avoid duplicate group records.
- Preserve account-to-group relationships.
- Do not assume every accessible conversation permits sending.
- Update the last synchronization timestamp.
- Report inaccessible conversations appropriately.

Group synchronization must not send messages or initiate unsolicited conversations.

## 12. Supabase Communication Layer

The backend module centralizes all worker database communication.

### Responsibilities

- Authenticate worker identity.
- Retrieve authorized account metadata.
- Register worker status.
- Publish heartbeat.
- Retrieve eligible work.
- Claim jobs through restricted RPC.
- Update job states.
- Record execution events.
- Report safe errors.

### Architectural rule

Business modules must not independently create arbitrary database connections.

They should use the shared backend communication layer.

### Security

- Use TLS.
- Use restricted credentials.
- Validate worker ownership.
- Avoid unrestricted database access.
- Never expose privileged credentials in logs.
- Rotate credentials when necessary.

## 13. Job Polling Manager

The polling manager retrieves available jobs from Supabase.

### Responsibilities

- Poll at a configurable interval.
- Request only eligible jobs.
- Avoid excessive requests.
- Handle backend outages.
- Claim work atomically.
- Respect concurrency limits.
- Stop polling during shutdown.

### Initial polling configuration

```text
JOB_POLL_INTERVAL_SECONDS=5
JOB_BATCH_SIZE=5
```

These are initial configuration suggestions, not guaranteed optimal values.

Polling should use backoff during backend outages.

The worker must not poll aggressively when no work is available.

## 14. Job Claim Manager

Job claiming must be implemented through a restricted PostgreSQL function.

### Required behavior

1. Authenticate the worker.
2. Validate worker scope.
3. Identify eligible jobs.
4. Atomically lock selected records.
5. Assign the worker.
6. Set claim timestamp.
7. Set lease expiration.
8. Return the claimed jobs.

### Important

The worker must never implement claiming using an unsafe SELECT followed by UPDATE.

The database is responsible for preventing simultaneous claims.

## 15. Job Processor

The job processor manages individual delivery jobs.

### Processing sequence

```mermaid
flowchart TD
    A[Receive Claimed Job]
    A --> B[Validate Job]
    B --> C[Validate Campaign Approval]
    C --> D[Validate Account]
    D --> E[Validate Group Access]
    E --> F[Validate Current Permissions]
    F --> G[Load Approved Message]
    G --> H[Begin Execution]
    H --> I[Submit Telegram Operation]
    I --> J{Confirmed Result?}
    J -->|Yes| K[Record Success]
    J -->|Definite Failure| L[Record Failure]
    J -->|Uncertain| M[Mark Unknown]
    K --> N[Finish]
    L --> N
    M --> N
```

### Validation requirements

Before execution:

- Campaign must be approved.
- Job must be eligible.
- Worker must own the active lease.
- Account must be authorized.
- Account must not be disabled.
- Group must be accessible.
- Required send permission must be available.
- Message content must match the approved snapshot.

If any validation fails, execution must be rejected safely.

## 16. Campaign Execution Engine

The execution engine performs approved campaign operations.

### Responsibilities

- Retrieve the approved message.
- Validate execution inputs.
- Select the correct Telegram client.
- Resolve the target conversation.
- Submit the approved operation.
- Capture the Telegram result.
- Report success or failure.

### Execution restrictions

- No unsolicited recipient discovery.
- No automatic joining of groups.
- No unauthorized messaging.
- No automatic bypass of restrictions.
- No aggressive concurrent sending.
- No modification of approved message content during execution.

Execution must respect Telegram's current platform rules and account restrictions.

## 17. Concurrency Management

Initial scale: approximately 10–20 authorized Telegram accounts.

The worker must use controlled concurrency.

### Initial principles

- Limit concurrent jobs globally.
- Limit concurrent operations per account.
- Avoid simultaneous conflicting operations for one account.
- Respect Telegram FloodWait.
- Avoid unnecessary simultaneous connection attempts.
- Make concurrency configurable.

Do not assume that 20 accounts require 20 simultaneous execution tasks.

Start conservatively and measure actual performance.

## 18. Error Handling

The worker must classify errors before reporting them.

### Error categories

| Category | Example | Expected behavior |
|---|---|---|
| Authentication | Invalid session | Mark account reauthentication required |
| Connectivity | Network unavailable | Retry connection with backoff |
| Permission | No send permission | Fail job safely |
| FloodWait | Telegram waiting period | Respect requested wait |
| Account restriction | Restricted account | Suspend affected execution |
| Invalid target | Conversation unavailable | Record failure |
| Backend | Supabase unavailable | Pause new claims |
| Storage | Session corruption | Stop affected account |
| Unknown outcome | Submission uncertain | Preserve unknown state |

### Retry policy

Retries must depend on the operation's actual outcome.

Safe examples:

- Retry a failed read request.
- Retry a connection attempt after backoff.
- Retry an unclaimed job that has not started.

Unsafe example:

- Automatically resend a message after a network interruption when Telegram may already have accepted it.

## 19. Recovery Manager

The recovery manager handles interruptions and incomplete operations.

### Recovery scenarios

**Scenario A: Worker crashes before claiming a job**

The job remains pending and can be claimed later.

**Scenario B: Worker crashes after claiming but before execution begins**

The lease may expire. Reassignment is allowed only after confirming that execution did not begin.

**Scenario C: Worker crashes during execution**

The job requires outcome evaluation.

**Scenario D: Telegram accepts a message but database update fails**

The job must enter an uncertain state.

**Scenario E: Session becomes invalid**

The affected account must require reauthentication.

### Recovery principles

- Never assume that a failed process means a failed Telegram submission.
- Never blindly repeat an uncertain external side effect.
- Preserve execution history.
- Reconcile before retrying.
- Keep recovery operations auditable.

## 20. Heartbeat and Monitoring

The heartbeat manager periodically reports worker health.

Suggested initial interval:

`30 seconds`

### Reported information

- Worker identity.
- Worker version.
- Operational status.
- Active job count.
- Connected account count.
- Last heartbeat timestamp.

### Health states

- `starting`
- `healthy`
- `degraded`
- `stopping`

The dashboard derives `offline` when heartbeat freshness exceeds the configured threshold.

Heartbeat failures must not be treated as proof that Telegram execution stopped immediately.

## 21. Logging

Use structured application logs.

Recommended fields:

```json
{
  "timestamp": "2026-12-29T13:00:00Z",
  "level": "INFO",
  "component": "job_processor",
  "event": "job_completed",
  "job_id": "job-uuid",
  "worker_id": "worker-uuid"
}
```

### Logging rules

- Never log authentication codes.
- Never log two-step verification passwords.
- Never log session strings.
- Never log encryption keys.
- Avoid full phone numbers.
- Avoid unnecessary private message contents.
- Sanitize exception messages.
- Include useful correlation IDs.

## 22. Graceful Shutdown

When the container receives a termination signal:

1. Stop claiming new jobs.
2. Stop polling.
3. Stop accepting new authentication requests.
4. Allow safe in-flight operations to finish within the shutdown grace period.
5. Record known execution outcomes.
6. Preserve uncertain outcomes.
7. Disconnect Telegram clients.
8. Flush logs.
9. Exit cleanly.

Do not force a job to `failed` merely because shutdown interrupted its process.

## 23. Worker Configuration

Suggested initial settings:

```env
APP_ENV=development

WORKER_ID=saga-local-worker

JOB_POLL_INTERVAL_SECONDS=5
JOB_BATCH_SIZE=5

HEARTBEAT_INTERVAL_SECONDS=30

MAX_GLOBAL_CONCURRENCY=2
MAX_PER_ACCOUNT_CONCURRENCY=1

LOG_LEVEL=INFO
```

Configuration must be validated at startup.

Production secrets must be provided through protected runtime configuration.

Never commit real values.

## 24. Testing Requirements

### Unit tests

- Configuration validation.
- Account state transitions.
- Job state transitions.
- Error classification.
- Session encryption.
- Message validation.
- Retry decisions.

### Integration tests

- Supabase worker authentication.
- Worker registration.
- Atomic job claiming.
- Lease expiration.
- Job completion.
- Account authentication.
- Group synchronization.
- Telegram connection recovery.

### Failure tests

- Network outage.
- Supabase outage.
- Docker restart.
- Session corruption.
- Telegram disconnection.
- FloodWait.
- Uncertain delivery outcome.
- Graceful shutdown.

### Safety tests

- Unauthorized account access.
- Cross-owner job access.
- Duplicate job claiming.
- Invalid campaign approval.
- Attempted execution of unapproved jobs.
- Exposure of session material in logs.

## 25. Acceptance Criteria

The worker is considered MVP-ready when:

- It starts reliably in Docker.
- It authenticates securely with Supabase.
- It registers and reports health.
- It manages authorized Telegram sessions.
- It synchronizes accessible groups.
- It claims jobs atomically.
- It validates account and group permissions.
- It executes approved jobs.
- It reports actual execution results.
- It handles FloodWait and restrictions safely.
- It preserves uncertain outcomes.
- It restarts without losing persistent sessions.
- It shuts down gracefully.
- It passes the required automated tests.

## 26. Final Worker Principle

The SAGA Engine worker is not a simple message-sending script.

It is a controlled execution service responsible for account security, job consistency, platform compliance and operational reliability.

**Every operation must be authorized, validated, observable and recoverable without blindly repeating uncertain external actions.**