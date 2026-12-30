# SAGA Engine — Data Flow Architecture

**Document:** DATA_FLOW.md  
**Project:** SAGA Engine  
**Repository:** `Ashikurrahaman287/SAGA-ENGINE`  
**Status:** Architecture Specification  
**Version:** 1.0

---

## 1. Purpose

This document defines the data-flow architecture of SAGA Engine.

It explains:

- How the administrator interacts with the application.
- How the dashboard communicates with Supabase.
- How Telegram accounts are authenticated.
- How account and group information is synchronized.
- How campaigns become delivery jobs.
- How the local worker receives and processes jobs.
- How Telegram execution results return to the dashboard.
- How errors, retries and uncertain outcomes are handled.

The objective is to ensure that every important data movement is secure, traceable and predictable.

## 2. System Participants

SAGA Engine has five primary data-flow participants.

| Participant | Responsibility |
|---|---|
| Administrator | Initiates and approves application operations |
| Next.js Dashboard | Provides the administrative interface |
| Supabase | Stores application data and coordinates operations |
| Local Telegram Worker | Performs background Telegram operations |
| Telegram MTProto API | Processes authorized Telegram requests |

The worker runs independently of the dashboard browser session.

Closing the browser must not interrupt an already running worker.

## 3. High-Level Data Flow

```mermaid
flowchart TD
    A[Administrator] --> B[Next.js Dashboard]
    B --> C[Supabase Auth]
    B --> D[Supabase Database]

    D --> E[Job Ledger]
    E --> F[Local Docker Worker]

    F --> G[Encrypted Local Sessions]
    G --> H[Telegram MTProto API]

    H --> F
    F --> D
    D --> B
    B --> A
```

### Main principle

The dashboard manages operations and displays results.

Supabase coordinates application data and job state.

The local worker performs actual Telegram operations.

Telegram remains the external communication platform.

## 4. Data Classification

Not all data has the same sensitivity.

| Data category | Examples | Storage location |
|---|---|---|
| Public application configuration | Theme and UI settings | Dashboard configuration |
| Administrator data | Profile and authentication metadata | Supabase |
| Account metadata | Telegram account ID, status, display name | Supabase |
| Group metadata | Group ID, title, username | Supabase |
| Campaign data | Message, target selection, schedule | Supabase |
| Delivery data | Job status and timestamps | Supabase |
| Telegram session credentials | Authorized session material | Protected local storage |
| Telegram API secrets | API hash and related secrets | Worker secret configuration |
| Operational logs | Worker events and errors | Supabase and local logs |

Sensitive authentication material must never be copied into ordinary application tables or browser responses.

## 5. Worker Enrollment and Request Authentication Flow

### 5.1 Proposed worker enrollment

The worker is enrolled without a public inbound endpoint.

1. The authenticated administrator creates a short-lived, single-use worker enrollment authorization in Supabase.
2. Supabase stores only a hash of the enrollment secret and expires it after 15 minutes in the proposed design.
3. The worker generates separate local Ed25519 signing and X25519 HPKE key pairs.
4. The worker redeems the authorization through outbound HTTPS and proves possession of the Ed25519 private key.
5. Supabase atomically consumes the authorization and registers both public keys as pending.
6. The dashboard displays Ed25519 and X25519 fingerprints for administrator verification.
7. The administrator activates the worker and keys only after fingerprint confirmation.
8. The worker starts signed heartbeat and polling requests.

```mermaid
sequenceDiagram
    actor Admin
    participant UI as Dashboard
    participant DB as Supabase
    participant Worker as Local Worker

    Admin->>UI: Create worker enrollment
    UI->>DB: Create single-use authorization
    DB-->>UI: Authorization ID and secret metadata
    UI-->>Admin: Transfer authorization to local setup
    Worker->>Worker: Generate Ed25519 and X25519 key pairs
    Worker->>DB: Outbound HTTPS redemption with signed proof
    DB->>DB: Verify and consume authorization atomically
    DB-->>UI: Pending worker and key fingerprints
    DB-->>Worker: Enrollment pending status
    Admin->>UI: Confirm key fingerprints
    UI->>DB: Activate worker and signing key
    DB-->>Worker: Worker active status
    Worker->>DB: Signed heartbeat and polling requests
```

A caller-provided `worker_id` is never proof of identity. Supabase derives it from the verified signing public key and approved enrollment record.

### 5.2 Signed request authentication

Every privileged worker request includes:

- Server-issued worker ID.
- Active Ed25519 signing-key ID.
- Server UTC timestamp.
- Unique request nonce.
- Canonical HTTP method and path.
- SHA-256 body hash.
- Ed25519 signature.

Supabase verifies the canonical message, key status, timestamp window, and nonce replay ledger before executing a privileged RPC. Revoked or suspended worker keys fail closed.

The proposed worker signing private key, HPKE private key, Telegram API credentials, Telegram session key, and Supabase server credentials remain separate assets.

## 6. Administrator Authentication Flow

### 6.1 Login

1. Administrator opens the dashboard.
2. Dashboard displays the login interface.
3. Administrator submits authentication credentials.
4. Supabase Auth validates the login.
5. Supabase issues an authenticated session.
6. Dashboard verifies administrator authorization.
7. Protected dashboard routes become accessible.

```mermaid
sequenceDiagram
    actor Admin
    participant UI as Next.js Dashboard
    participant Auth as Supabase Auth
    participant DB as Supabase Database

    Admin->>UI: Submit login credentials
    UI->>Auth: Authenticate
    Auth-->>UI: Authentication session
    UI->>DB: Verify administrator authorization
    DB-->>UI: Authorized profile
    UI-->>Admin: Open dashboard
```

### 6.2 Security requirements

- Public registration must be disabled.
- Only the authorized administrator may access protected functionality.
- Session validation must occur server-side where appropriate.
- Database RLS must enforce authorization independently of the interface.
- Logout must invalidate the application session.
- Authentication tokens must not appear in application logs.

## 7. Telegram Account Authentication Flow

Telegram authentication is a separate process from administrator login.

The dashboard administrator authorizes a Telegram account through the worker.

### 7.1 Proposed authentication workflow

1. Administrator selects Add Telegram Account.
2. Dashboard creates an authentication request in Supabase.
3. Worker detects the pending authentication request.
4. Worker initiates Telegram authentication using Telethon.
5. Telegram sends a verification challenge through its supported authentication mechanism.
6. Administrator supplies the required verification information through the approved secure interface.
7. Worker completes authentication.
8. If enabled, the worker handles the required two-step verification challenge.
9. Worker stores the resulting session securely in local encrypted storage.
10. Worker reports account metadata and authentication status to Supabase.
11. Dashboard displays the connected account.

```mermaid
sequenceDiagram
    actor Admin
    participant UI as Dashboard
    participant DB as Supabase
    participant Worker as Local Worker
    participant TG as Telegram

    Admin->>UI: Add account
    UI->>DB: Create authentication request
    Worker->>DB: Poll authentication requests
    DB-->>Worker: Pending request
    Worker->>TG: Begin authentication
    TG-->>Worker: Verification challenge
    Worker->>DB: Update challenge status
    Admin->>UI: Provide verification input
    UI->>UI: Next.js server validates owner and request
    UI->>DB: Publish encrypted challenge ciphertext
    Worker->>DB: Atomically claim assigned challenge
    DB-->>Worker: Ciphertext and claim nonce
    Worker->>Worker: Decrypt locally
    Worker->>TG: Complete authentication
    TG-->>Worker: Authentication result
    Worker->>Worker: Protect local session
    Worker->>DB: Save account metadata
    UI->>DB: Retrieve account status
    DB-->>UI: Connected account
```

### 7.2 Authentication data protection

Verification codes and two-step verification passwords are highly sensitive.

They must:

- Be associated with a short-lived authentication request.
- Be accessible only to the authorized administrator and worker.
- Be encrypted in transit and protected at rest.
- Never be logged.
- Never be persisted as ordinary account metadata.
- Be deleted after successful authentication or expiration.

The proposed secure exchange is documented in `../04-security/TELEGRAM_AUTH_CHALLENGE_SECURITY.md`. Under that proposal:

1. The dashboard sends plaintext challenge input only to the Next.js server over HTTPS.
2. The Next.js server validates the administrator and challenge context.
3. The server encrypts the challenge to the active public key registered by the assigned worker.
4. Supabase stores the ciphertext and non-secret metadata, not plaintext challenge values.
5. The worker claims the challenge through an atomic restricted RPC and decrypts it locally.
6. The worker submits the challenge to Telegram and reports a safe consumed, failed, expired, revoked, or unknown outcome.

This proposal does not introduce an inbound public worker endpoint. It remains unimplemented and requires owner approval, a resolved worker identity mechanism, and runtime cryptographic verification.

The worker must never return raw Telegram session material or plaintext challenge input to the dashboard.

### 7.3 Session ownership

The local worker owns the Telegram sessions.

Supabase stores account metadata and operational status, not plaintext session credentials.

If the local session is lost, the account may require reauthentication.

## 8. Account Synchronization Flow

After authentication, the worker can synchronize account metadata.

### Flow

1. Worker checks connected Telegram clients.
2. Worker requests authorized account information.
3. Telegram returns account details.
4. Worker normalizes the data.
5. Worker updates Supabase.
6. Dashboard retrieves updated account information.

Information may include:

- Telegram account identifier.
- Display name.
- Username, if available.
- Connection status.
- Last synchronization time.
- Account restriction or authorization status, where available.

Do not store unnecessary personal information.

## 9. Group Synchronization Flow

Group synchronization retrieves group and channel information from authorized Telegram accounts.

### Flow

1. Administrator requests group synchronization.
2. Dashboard records the synchronization request.
3. Worker claims the request.
4. Worker queries the authorized Telegram account.
5. Telegram returns accessible conversations.
6. Worker normalizes relevant metadata.
7. Worker updates group records and account-group relationships.
8. Dashboard displays synchronized results.

### Important rules

- Synchronize only conversations accessible through the authorized account.
- Respect Telegram API limits.
- Preserve account-to-group relationships.
- Do not assume every account has permission to send messages.
- Verify current permissions before campaign execution.
- Do not automatically add accounts to groups.

## 10. Message Creation Flow

Messages are created in the dashboard.

### Flow

1. Administrator opens Message Studio.
2. Administrator enters message content.
3. Dashboard validates the input.
4. Administrator previews the message.
5. Dashboard saves the message or a new version to Supabase.
6. Dashboard displays the saved message.

### Message data

Potential fields:

- Message ID.
- Message title.
- Message body.
- Formatting configuration.
- Version number.
- Creation timestamp.
- Last updated timestamp.

### Version control

Once a campaign is approved, its message content must be frozen in an immutable campaign snapshot.

Editing the original message template must not silently change an already approved campaign.

## 11. Campaign Creation Flow

A campaign combines a message with a set of authorized accounts and groups.

### Workflow

1. Administrator creates a campaign.
2. Administrator selects a message version.
3. Administrator selects Telegram accounts.
4. Administrator selects eligible groups.
5. Dashboard checks available account-group relationships.
6. Administrator reviews the campaign.
7. Dashboard displays a final preview.
8. Administrator explicitly approves execution.
9. Supabase creates the campaign snapshot.
10. Supabase creates corresponding delivery jobs.

```mermaid
flowchart TD
    A[Create Campaign] --> B[Select Message]
    B --> C[Select Accounts]
    C --> D[Select Groups]
    D --> E[Validate Targets]
    E --> F[Preview Campaign]
    F --> G{Administrator Approval?}
    G -->|No| H[Save as Draft]
    G -->|Yes| I[Create Immutable Snapshot]
    I --> J[Create Delivery Jobs]
    J --> K[Await Worker]
```

### Campaign snapshot requirements

The snapshot should preserve:

- Approved message content.
- Selected account identifiers.
- Selected group identifiers.
- Campaign configuration.
- Approval timestamp.
- Relevant execution constraints.

The snapshot must be immutable after approval.

## 12. Job Creation and Worker Polling

Supabase is the durable job ledger.

The worker periodically checks for eligible work.

### Flow

1. Campaign approval creates delivery jobs.
2. Jobs enter the pending state.
3. Worker polls Supabase.
4. Worker requests an atomic job claim through an authorized RPC.
5. Supabase validates eligibility and assigns a lease.
6. Worker receives the claimed job payload.
7. Worker validates the payload before execution.

```mermaid
sequenceDiagram
    participant DB as Supabase
    participant Worker as Local Worker

    DB->>DB: Create pending jobs
    loop Polling cycle
        Worker->>DB: Request eligible job
        DB->>DB: Validate and atomically claim
        DB-->>Worker: Claimed job or no work
        Worker->>Worker: Validate job payload
    end
```

### Job claim requirements

- Only one worker may hold an active claim for a job.
- Claims must have a lease expiration.
- Claim ownership must be recorded.
- Expired claims must be recoverable according to safe execution rules.
- Database transitions must be transaction-safe.
- A worker must not execute an unclaimed job.

## 13. Telegram Message Execution Flow

After a job is claimed, the worker performs the Telegram operation.

### Execution sequence

1. Worker loads the relevant local encrypted session.
2. Worker initializes or reuses the authorized Telethon client.
3. Worker verifies the account is authorized and connected.
4. Worker validates the target group.
5. Worker checks the latest available permission information.
6. Worker checks campaign and job eligibility.
7. Worker sends the approved message.
8. Telegram returns an execution response or error.
9. Worker updates job status.
10. Worker records the execution result.
11. Dashboard displays the updated status.

```mermaid
sequenceDiagram
    participant Worker
    participant Session as Local Session
    participant TG as Telegram
    participant DB as Supabase
    participant UI as Dashboard

    Worker->>Session: Load protected session
    Worker->>TG: Validate connection and target
    TG-->>Worker: Validation response
    Worker->>TG: Submit approved message
    TG-->>Worker: Response or error
    Worker->>DB: Record execution result
    UI->>DB: Retrieve updated status
    DB-->>UI: Delivery information
    UI-->>UI: Update execution interface
```

## 14. Delivery Status Flow

Every delivery job must have an explicit state.

Suggested lifecycle:

```mermaid
stateDiagram-v2
    [*] --> pending
    pending --> claimed
    claimed --> processing
    processing --> succeeded
    processing --> failed
    processing --> flood_wait
    processing --> unknown
    claimed --> pending: Safe lease recovery
    pending --> cancelled
    claimed --> cancelled: Before execution
    succeeded --> [*]
    failed --> [*]
    flood_wait --> pending: Eligible after wait
    unknown --> reconciled
    unknown --> manual_review
    reconciled --> succeeded
    reconciled --> pending: Proven not sent
```

### State definitions

| Status | Meaning |
|---|---|
| `pending` | Waiting for execution |
| `claimed` | Assigned to a worker |
| `processing` | Execution has started |
| `succeeded` | Telegram confirmed successful submission |
| `failed` | Execution failed |
| `flood_wait` | Execution delayed by Telegram restrictions |
| `unknown` | Outcome cannot be established safely |
| `cancelled` | Cancelled before irreversible execution |
| `reconciled` | An uncertain outcome has been reviewed |

A job must not be reported as successfully delivered merely because the worker attempted to send it.

## 15. Delivery Reliability and Ambiguous Outcomes

Telegram message submission is an external side effect.

A database transaction cannot guarantee exactly-once message delivery across Telegram and Supabase.

Example:

1. Worker submits a message.
2. Telegram accepts the message.
3. Worker crashes before updating Supabase.
4. Supabase still shows an unfinished job.

The system cannot automatically assume that the message was not sent.

### Required behavior

- Use stable job identifiers.
- Record execution attempts.
- Preserve worker and account ownership.
- Use a safe execution lease.
- Mark uncertain outcomes as `unknown`.
- Do not blindly resend unknown jobs.
- Reconcile using available evidence where possible.
- Require manual review when the result cannot be established.

## 16. Worker Heartbeat Flow

The worker sends periodic heartbeat updates to Supabase.

### Heartbeat information

- Worker identifier.
- Last heartbeat timestamp.
- Worker version.
- Runtime status.
- Optional operational metrics.

### Flow

1. Worker starts.
2. Worker registers or identifies itself.
3. Worker periodically updates its heartbeat.
4. Supabase stores the latest heartbeat timestamp.
5. Dashboard checks heartbeat freshness.
6. Dashboard displays online, delayed or offline status.

The dashboard must calculate worker health from heartbeat freshness.

Do not rely solely on a persisted Boolean `is_online` field.

A worker that stops sending heartbeats must eventually appear offline.

## 17. Realtime Dashboard Updates

Supabase Realtime may be used to improve the dashboard experience.

Suitable events include:

- Account status changes.
- Group synchronization completion.
- Campaign status changes.
- Delivery job updates.
- Worker heartbeat changes.

Realtime is a user-interface enhancement.

The database remains the source of truth.

If the browser disconnects from Realtime, it must recover by fetching current database state.

The worker must not depend on a browser session or browser-held Realtime subscription to execute jobs.

## 18. Error and Failure Data Flow

Errors must be classified before being stored or displayed.

| Error category | Handling |
|---|---|
| Authentication failure | Stop affected account operations |
| Telegram disconnection | Reconnect or report account unavailable |
| FloodWait | Respect the specified wait duration |
| Missing permission | Mark job failed and explain the restriction |
| Invalid target | Mark job failed |
| Supabase unavailable | Stop claiming jobs and retry database connectivity |
| Worker crash | Restart and recover according to job state |
| Unknown send outcome | Prevent blind retry and request reconciliation |
| Invalid campaign | Reject execution |

Error messages shown to the administrator should be understandable and should not expose internal secrets.

## 19. Cancellation Flow

Campaign cancellation must be handled carefully.

1. Administrator requests cancellation.
2. Supabase records the cancellation request.
3. Worker checks cancellation state before starting eligible jobs.
4. Unclaimed or safely cancellable jobs are cancelled.
5. Jobs already submitted to Telegram are not assumed reversible.
6. Dashboard displays the final campaign state.

A cancellation request cannot guarantee removal of messages already accepted by Telegram.

## 20. Data Retention and Cleanup

The system must distinguish between operational data and sensitive authentication material.

### Operational records

May include:

- Campaign metadata.
- Delivery results.
- Worker events.
- Audit records.
- Synchronization timestamps.

Retention periods must be defined in the Privacy and Data Retention document.

### Authentication material

Must follow stricter rules:

- Never persist verification codes unnecessarily.
- Remove expired authentication requests.
- Protect encrypted sessions.
- Delete local sessions when an account is intentionally disconnected.
- Revoke or invalidate access when required.
- Avoid unnecessary copies of sensitive data.

## 21. System Recovery Flow

### Worker restarts

When the worker restarts:

1. Load protected configuration.
2. Verify local session storage.
3. Initialize Supabase connectivity.
4. Identify the worker instance.
5. Restore eligible Telegram clients.
6. Publish a heartbeat.
7. Inspect existing claimed and processing jobs.
8. Recover only jobs whose execution state can be handled safely.
9. Resume normal polling.

### Dashboard restarts

The dashboard must be able to retrieve current application state from Supabase without depending on browser memory.

### Supabase interruptions

If Supabase is unavailable:

- Worker must stop claiming new jobs.
- Worker must not invent successful database updates.
- Worker should use bounded retry with backoff for connectivity.
- Any in-flight Telegram operation with an uncertain outcome must be reconciled later.

## 22. Data-Flow Security Rules

1. All cloud communication must use secure transport.
2. The worker must use restricted credentials.
3. RLS must protect application data.
4. Telegram sessions must remain local and encrypted.
5. The frontend must never receive session material.
6. Authentication challenges must expire.
7. Secrets must not appear in logs.
8. Every sensitive administrative operation must be auditable.
9. Campaign approval must be explicit.
10. Job execution must be authorized and traceable.

## 23. Final Architecture Principle

SAGA Engine follows a controlled data-flow model:

**Administrator → Dashboard → Supabase → Local Worker → Telegram → Supabase → Dashboard.**

Each component has a defined responsibility.

The dashboard manages administrative intent. Supabase provides durable coordination and authorization. The local worker executes approved operations. Telegram processes the external communication.

No component should bypass these boundaries or assume another component's responsibilities.