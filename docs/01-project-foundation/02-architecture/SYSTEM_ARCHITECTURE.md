# SAGA Engine — System Architecture

**Document:** System Architecture  
**Version:** 1.0  
**Status:** Initial Architecture Specification  
**Project:** SAGA Engine  
**Architecture Type:** Hybrid Cloud + Local Worker  
**Primary Deployment:** Vercel + Supabase + Local Docker

---

# 1. Architecture Overview

## 1.1 Purpose

This document defines the technical architecture of SAGA Engine.

It describes the system components, their responsibilities, communication methods, security boundaries, data flows, and operational behavior.

The architecture must support:

- Multiple independently authenticated Telegram accounts.
- Centralized administrative management.
- Cloud-hosted application services.
- Locally operated Telegram automation.
- Reliable background job processing.
- Secure Telegram session storage.
- Worker monitoring and recovery.
- Future scalability without unnecessary initial complexity.

## 1.2 Architectural Model

SAGA Engine will use a hybrid architecture consisting of three primary environments:

1. **Cloud Application Layer:** Next.js dashboard hosted on Vercel.
2. **Cloud Backend Layer:** Supabase database, authentication, and backend services.
3. **Local Execution Layer:** Python Telegram worker running through Docker Desktop on the administrator's Windows laptop.

Telegram's MTProto API will provide the communication interface for authorized Telegram accounts.

The local worker will initiate outbound connections to Supabase and Telegram. The initial architecture does not require a publicly exposed worker API.

# 2. High-Level System Architecture

```mermaid
flowchart TB
    ADMIN["Administrator"]

    subgraph CLOUD["Cloud Environment"]
        VERCEL["Vercel"]
        NEXT["Next.js Dashboard"]
        AUTH["Supabase Auth"]
        DB[("Supabase PostgreSQL")]
        RPC["Secure Backend Functions / RPC"]
        REALTIME["Supabase Realtime"]

        VERCEL --> NEXT
        NEXT --> AUTH
        NEXT --> DB
        NEXT --> RPC
        DB --> REALTIME
        REALTIME --> NEXT
    end

    subgraph LOCAL["Administrator's Windows Laptop"]
        DOCKER["Docker Desktop"]
        WORKER["Python Telegram Worker"]
        TELETHON["Telethon Client Manager"]
        SESSION["Encrypted Local Sessions"]
        QUEUE["Local Job Coordination"]

        DOCKER --> WORKER
        WORKER --> TELETHON
        WORKER --> SESSION
        WORKER --> QUEUE
    end

    TG["Telegram MTProto API"]

    ADMIN --> VERCEL
    WORKER <-->|Outbound HTTPS| RPC
    WORKER <-->|Authorized account connections| TG
```

## 2.1 Architectural Responsibilities

| Component | Primary Responsibility |
|---|---|
| Administrator | Operates and controls the platform |
| Next.js | User interface and server-side application logic |
| Vercel | Hosts the web application |
| Supabase Auth | Administrator authentication |
| Supabase PostgreSQL | Persistent application data |
| Secure RPC / Backend Functions | Controlled backend operations |
| Supabase Realtime | Operational status updates |
| Python Worker | Background execution |
| Telethon | Telegram MTProto integration |
| Docker Desktop | Runs and isolates the local worker |
| Encrypted Session Storage | Protects Telegram account sessions |
| Telegram | External communication platform |

# 3. Frontend Architecture

## 3.1 Technology

- Next.js
- TypeScript
- React
- Tailwind CSS
- Reusable UI component system
- Supabase client libraries

## 3.2 Frontend Responsibilities

The frontend is responsible for:

- Administrator authentication interface.
- Dashboard rendering.
- Account management interface.
- Group management interface.
- Message Studio.
- Campaign creation and approval.
- Execution monitoring.
- Reports and activity history.
- System settings.
- Input validation and user feedback.

The frontend must not directly execute Telegram operations.

## 3.3 Frontend Architecture Principles

1. Separate UI components from business logic.
2. Use reusable components.
3. Keep server-side and client-side responsibilities distinct.
4. Protect administrative routes.
5. Validate permissions on trusted server-side boundaries.
6. Never expose Telegram session contents.
7. Never expose Supabase service-role credentials.
8. Never treat frontend validation as a substitute for backend validation.

## 3.4 Frontend Data Access

The frontend may access:

- Authorized application records.
- Campaign information.
- Account metadata.
- Group metadata.
- Job statuses.
- Worker status.
- Audit information permitted to the administrator.

Sensitive operations must go through appropriately protected server-side functions or database RPC operations.

# 4. Backend Architecture

## 4.1 Supabase as the Primary Backend

Supabase will provide the cloud backend foundation.

Its responsibilities include:

- PostgreSQL database.
- Administrator authentication.
- Row Level Security.
- Database transactions.
- Controlled RPC operations.
- Realtime subscriptions.
- Persistent campaign records.
- Persistent job records.
- Worker heartbeat information.

## 4.2 Backend Responsibilities

The backend must:

1. Authenticate administrative requests.
2. Authorize sensitive operations.
3. Validate campaign configurations.
4. Maintain application records.
5. Create approved execution jobs.
6. Coordinate worker job claiming.
7. Store execution outcomes.
8. Maintain audit records.
9. Expose only appropriately authorized data.

## 4.3 Backend Security Model

The application must distinguish between:

- Public Supabase configuration.
- Authenticated administrator access.
- Restricted worker access.
- Server-only administrative credentials.

The Supabase service-role key must never be included in frontend bundles.

The local worker must not receive unrestricted database administrator credentials.

Worker access should use a dedicated, restricted authentication mechanism with narrowly scoped permissions.

Critical database operations should be exposed through controlled functions or RPCs rather than unrestricted table access.

# 5. Local Worker Architecture

## 5.1 Overview

The Telegram worker is a Python service running locally through Docker Desktop.

It performs all Telegram account operations and campaign job execution.

The worker is independent of the administrator's browser session.

Closing the dashboard must not stop an already running worker.

## 5.2 Worker Responsibilities

- Connect to Supabase.
- Authenticate using restricted worker credentials.
- Register worker identity.
- Maintain heartbeat.
- Load encrypted Telegram sessions.
- Manage Telegram client connections.
- Process authentication requests.
- Synchronize accessible groups.
- Retrieve eligible jobs.
- Claim jobs atomically.
- Validate account and group permissions.
- Execute authorized Telegram operations.
- Report execution results.
- Handle recoverable errors.
- Shut down gracefully.

## 5.3 Suggested Worker Structure

```text
services/
└── telegram-worker/
    ├── app/
    │   ├── core/
    │   │   ├── config.py
    │   │   ├── logging.py
    │   │   └── security.py
    │   │
    │   ├── backend/
    │   │   ├── client.py
    │   │   ├── authentication.py
    │   │   └── repository.py
    │   │
    │   ├── telegram/
    │   │   ├── client_manager.py
    │   │   ├── authentication.py
    │   │   ├── accounts.py
    │   │   └── groups.py
    │   │
    │   ├── sessions/
    │   │   ├── storage.py
    │   │   └── encryption.py
    │   │
    │   ├── jobs/
    │   │   ├── processor.py
    │   │   ├── claimant.py
    │   │   ├── validator.py
    │   │   └── recovery.py
    │   │
    │   ├── monitoring/
    │   │   ├── heartbeat.py
    │   │   └── health.py
    │   │
    │   └── main.py
    │
    ├── tests/
    ├── requirements.txt
    ├── Dockerfile
    └── README.md
```

The structure may evolve, but responsibilities must remain modular.

# 6. Telegram Integration Architecture

## 6.1 Telegram Client

The project will use:

- Python.
- Telethon.
- Telegram MTProto API.

Each connected Telegram account will have an independently authenticated client session.

## 6.2 Client Manager

A centralized client manager will:

- Initialize Telegram clients.
- Load authorized sessions.
- Track client connection state.
- Reconnect where appropriate.
- Disconnect clients safely.
- Associate each client with an internal account ID.
- Prevent unauthorized account-session access.

## 6.3 Account Isolation

Account sessions must be isolated from one another.

The worker must not assume that a group accessible through one account is automatically accessible through another.

Every operation must validate:

- Account identity.
- Session availability.
- Group access.
- Required Telegram permissions.
- Campaign authorization.

## 6.4 Telegram API Restrictions

The integration must:

- Respect Telegram API restrictions.
- Respect FloodWait responses.
- Avoid unauthorized automation.
- Avoid unsolicited bulk messaging.
- Avoid mechanisms intended to bypass platform restrictions.
- Stop or defer operations when account restrictions are encountered.

# 7. Local Session Security Architecture

## 7.1 Storage Location

Telegram sessions must remain on the administrator's local machine.

They must not be stored as plaintext session credentials in Supabase or exposed through the browser.

Suggested local structure:

```text
local-data/
├── sessions/
│   ├── account_001.enc
│   ├── account_002.enc
│   └── account_003.enc
│
├── secrets/
│   └── session-encryption.key
│
└── backups/
```

This is a conceptual structure. The actual directories must be mounted securely and excluded from Git.

## 7.2 Encryption Requirements

- Encrypt session data at rest.
- Keep encryption keys outside the repository.
- Restrict filesystem access.
- Restrict container access to session directories.
- Never log session contents.
- Never return session credentials to the dashboard.
- Protect backup copies.

The implementation must use an established authenticated encryption mechanism and a documented key-management strategy.

## 7.3 Session Lifecycle

```mermaid
flowchart TD
    A["Administrator requests account authentication"]
    B["Worker receives authentication request"]
    C["Telegram authentication"]
    D{"Authentication successful?"}
    E["Encrypt and store local session"]
    F["Store account metadata"]
    G["Report account status"]
    H["Report authentication failure"]

    A --> B --> C --> D
    D -->|Yes| E --> F --> G
    D -->|No| H
```

The authentication exchange must use a short-lived, protected workflow.

Verification codes and two-step verification passwords must not be stored as ordinary persistent database fields or included in logs.

The exact secure exchange mechanism must be specified in the Telegram Integration document before implementation.

# 8. Cloud-to-Worker Communication

## 8.1 Communication Model

The local worker will initiate outbound HTTPS connections to Supabase.

The worker will periodically:

- Check for pending commands.
- Retrieve eligible jobs.
- Update job states.
- Report heartbeat.
- Report execution outcomes.

No public inbound worker port is required for the initial release.

## 8.2 Communication Channels

| Direction | Purpose |
|---|---|
| Dashboard → Supabase | Administrative requests |
| Supabase → Dashboard | Data and authorized updates |
| Worker → Supabase | Polling and status updates |
| Worker → Supabase | Job claiming and result reporting |
| Worker → Telegram | Authorized account operations |
| Telegram → Worker | API responses and updates |

## 8.3 Communication Security

- Use HTTPS/TLS for cloud communication.
- Authenticate worker requests.
- Validate worker authorization.
- Restrict worker permissions.
- Validate all payloads.
- Apply request expiration where appropriate.
- Prevent replay of sensitive commands.
- Avoid storing authentication secrets in ordinary logs.

## 8.4 Polling Strategy

The initial worker can use controlled polling.

Polling intervals must be configurable.

The worker should:

- Poll for eligible work.
- Back off during connectivity failures.
- Avoid excessive database requests.
- Avoid competing with another authorized worker.
- Resume normal polling after recovery.

Supabase Realtime is optional for worker notifications. The initial design should not depend on a persistent inbound connection from Supabase to the laptop.

# 9. Job Processing Architecture

## 9.1 Durable Job Storage

Supabase PostgreSQL will act as the authoritative job ledger.

Redis is not required for the initial implementation.

The database will store:

- Job identity.
- Campaign reference.
- Account reference.
- Group reference.
- Message version.
- Job status.
- Attempt information.
- Claim information.
- Execution timestamps.
- Error information.

## 9.2 Job Lifecycle

```mermaid
flowchart TD
    A["Campaign Approved"]
    B["Create Durable Jobs"]
    C["Job Pending"]
    D["Worker Claims Job Atomically"]
    E["Validate Campaign, Account and Target"]
    F{"Validation Successful?"}
    G["Execute Telegram Operation"]
    H{"Execution Result?"}
    I["Mark Successful"]
    J["Mark Failed"]
    K["Schedule Safe Retry"]
    L["Reconcile Ambiguous Outcome"]

    A --> B --> C --> D --> E
    E -->|No| J
    E -->|Yes| G --> H
    H -->|Success| I
    H -->|Permanent Failure| J
    H -->|Transient Failure| K
    H -->|Uncertain| L
```

## 9.3 Job States

| State | Description |
|---|---|
| Pending | Waiting to be claimed |
| Claimed | Assigned to a worker |
| Processing | Execution is in progress |
| Succeeded | Operation confirmed successful |
| Failed | Terminal failure |
| Retry Scheduled | Eligible for a controlled retry |
| Cancelled | Cancelled before execution |
| Unknown | Outcome requires reconciliation |

## 9.4 Atomic Job Claiming

Job claiming must be implemented through a concurrency-safe database operation.

A worker must not:

1. Read a pending job.
2. Assume it owns the job.
3. Start execution without an atomic claim.

Instead, a restricted database function should atomically select and claim an eligible job.

The claim should record:

- Worker ID.
- Claim timestamp.
- Lease expiration.
- Job identifier.

## 9.5 Delivery Reliability

Telegram message submission is an external side effect.

The database cannot guarantee exactly-once delivery merely by updating job status.

If a worker crashes after Telegram accepts a message but before the worker records success, the outcome may be ambiguous.

Therefore:

- Do not blindly retry ambiguous submissions.
- Preserve attempt information.
- Reconcile uncertain outcomes when possible.
- Prefer a reviewable unknown state over silently creating duplicate messages.

# 10. Campaign Architecture

## 10.1 Campaign Execution Model

A campaign is a collection of approved delivery jobs.

The campaign configuration and execution snapshot must be persisted before processing begins.

## 10.2 Campaign Workflow

```mermaid
flowchart TD
    A["Create Campaign"]
    B["Select Message Version"]
    C["Select Authorized Accounts"]
    D["Select Eligible Groups"]
    E["Validate Configuration"]
    F["Preview Campaign"]
    G{"Administrator Approval?"}
    H["Save Approved Snapshot"]
    I["Create Durable Jobs"]
    J["Worker Processes Jobs"]
    K["Update Campaign Progress"]
    L["Complete Campaign"]
    M["Keep as Draft"]

    A --> B --> C --> D --> E --> F --> G
    G -->|Yes| H --> I --> J --> K --> L
    G -->|No| M
```

## 10.3 Campaign Isolation

Each campaign must have:

- A unique campaign ID.
- An immutable approved execution snapshot.
- A defined message version.
- A defined target set.
- Unique delivery job IDs.
- Approval information.
- Execution history.

Editing the original message after campaign approval must not silently change the approved campaign content.

# 11. Database Architecture

## 11.1 Primary Database

Supabase PostgreSQL will be the authoritative data store.

## 11.2 Core Tables

| Table | Responsibility |
|---|---|
| profiles | Administrator information |
| telegram_accounts | Account metadata |
| telegram_groups | Group metadata |
| account_groups | Account-group relationships |
| message_templates | Message records |
| message_versions | Immutable message content versions |
| campaigns | Campaign configuration |
| campaign_targets | Campaign target snapshots |
| delivery_jobs | Job execution records |
| delivery_logs | Execution history |
| worker_instances | Worker registration and heartbeat |
| audit_logs | Administrative activity |

## 11.3 Data Ownership

- The administrator owns administrative application data.
- Supabase owns durable application records.
- The local worker owns local Telegram session files.
- Telegram remains the source of truth for Telegram account and group state.
- Campaign execution records must be retained according to the project's data retention policy.

## 11.4 Database Access

All sensitive database operations must be protected.

RLS policies and narrowly scoped RPC functions must enforce authorization.

Worker access must be separated from unrestricted administrator access.

# 12. Worker Reliability Architecture

## 12.1 Worker Heartbeat

The worker must periodically update its heartbeat.

A heartbeat record should include:

- Worker ID.
- Worker version.
- Status.
- Last heartbeat.
- Active job count.
- Connected account count.
- Last reported error.

## 12.2 Availability Detection

The dashboard must calculate worker health from the heartbeat timestamp.

A worker that stops reporting heartbeats must be considered stale or unavailable.

A previously saved `online` status must not be treated as proof that the worker is still running.

## 12.3 Restart Behavior

Docker Compose should use an appropriate restart policy, such as:

`unless-stopped`

The worker must support:

- Startup recovery.
- Graceful shutdown.
- Connection recovery.
- Session reloading.
- Job reconciliation.

## 12.4 Local Infrastructure Limitations

The worker depends on the administrator's laptop.

If the laptop:

- Shuts down.
- Sleeps.
- Loses internet connectivity.
- Stops Docker Desktop.

Then Telegram job processing will stop.

Pending jobs must remain durable in Supabase.

The dashboard and cloud database should remain independently accessible.

# 13. Optional Redis Architecture

Redis is optional.

The initial system will use Supabase PostgreSQL for durable job coordination.

Redis may be introduced when measured workload demonstrates a need for:

- High-frequency coordination.
- Local caching.
- Advanced queue scheduling.
- Temporary worker coordination.
- Additional processing throughput.

Redis must never become the only location where important campaign or delivery records exist.

Supabase remains the authoritative source of durable job state.

# 14. Security Architecture

## 14.1 Trust Boundaries

The system contains four distinct trust boundaries:

1. Browser and frontend.
2. Cloud backend and database.
3. Local worker and session storage.
4. External Telegram services.

Each boundary must independently validate requests and protect credentials.

## 14.2 Credential Classification

| Credential | Storage Location |
|---|---|
| Supabase public anon key | Frontend configuration, where appropriate |
| Supabase service-role key | Server-only environment |
| Worker authentication secret | Local protected configuration |
| Telegram API ID and hash | Protected worker configuration |
| Telegram session | Encrypted local storage |
| Session encryption key | Protected local secret storage |
| Telegram verification code | Temporary protected authentication flow |
| Telegram two-step password | Temporary protected authentication flow |

## 14.3 Security Requirements

- No secrets in GitHub.
- No session credentials in browser storage.
- No unrestricted worker database access.
- No sensitive authentication data in logs.
- No publicly accessible worker administration endpoint.
- RLS on protected database tables.
- Strict authorization for campaign execution.
- Secure secret rotation procedures.
- Protected local backups.
- Auditable administrative operations.

# 15. Failure Handling Architecture

| Failure | System Response |
|---|---|
| Vercel unavailable | Dashboard unavailable; worker may continue according to its safe operating policy. |
| Supabase unavailable | Worker stops unsafe processing and retries backend connectivity. |
| Laptop offline | Worker unavailable; pending jobs remain stored. |
| Docker stopped | Worker heartbeat becomes stale. |
| Telegram unavailable | Account operations pause or fail safely. |
| Account session expired | Account requires reauthentication. |
| Group access lost | Target becomes ineligible. |
| Worker crash | Container restarts and jobs are reconciled. |
| Job claim expires | Job enters controlled recovery. |
| Ambiguous Telegram submission | Reconciliation required before retry. |

# 16. Deployment Architecture

## 16.1 Cloud Deployment

| Component | Deployment |
|---|---|
| Next.js | Vercel |
| Supabase Auth | Supabase |
| PostgreSQL | Supabase |
| Realtime | Supabase |
| Secure RPC | Supabase |

## 16.2 Local Deployment

| Component | Deployment |
|---|---|
| Docker Desktop | Windows 11 Home |
| Telegram Worker | Docker container |
| Telethon | Python dependency |
| Session Storage | Protected local volume |
| Optional Redis | Local Docker container |

## 16.3 Operational Requirements

The administrator should configure:

- Windows startup behavior.
- Docker Desktop startup.
- Container restart policy.
- Power settings to prevent unwanted sleep while plugged in.
- Stable internet connection.
- Protected local session backups.
- Adequate disk space.

A UPS may be considered for improved availability.

# 17. Scalability Strategy

## 17.1 Initial Scale

The initial architecture targets:

- One administrator.
- Approximately 10–20 Telegram accounts.
- One local worker environment.
- Multiple authorized groups.
- One Supabase backend.

## 17.2 Future Expansion

The architecture should allow:

- Multiple worker instances.
- More sophisticated job coordination.
- Optional Redis.
- More advanced scheduling.
- Additional reporting capabilities.

Multiple workers must use the same atomic job-claiming mechanism and must not process the same job independently.

# 18. Architecture Decision Principles

The following decisions are foundational:

| ID | Decision |
|---|---|
| ADR-001 | Local Docker deployment for Telegram worker |
| ADR-002 | Supabase as primary backend |
| ADR-003 | Telegram MTProto through Telethon |
| ADR-004 | Outbound worker-to-cloud communication |
| ADR-005 | Encrypted local session storage |
| ADR-006 | Supabase PostgreSQL as initial durable job ledger |

Any change to these decisions must be documented through an Architecture Decision Record.

# 19. Architecture Acceptance Criteria

The architecture is considered implementation-ready when:

- [ ] All major system components are defined.
- [ ] Frontend responsibilities are separated from worker responsibilities.
- [ ] Backend responsibilities are defined.
- [ ] Telegram integration boundaries are defined.
- [ ] Worker communication is defined.
- [ ] Session security requirements are documented.
- [ ] Job lifecycle is documented.
- [ ] Campaign lifecycle is documented.
- [ ] Database responsibilities are documented.
- [ ] Worker recovery behavior is documented.
- [ ] Deployment responsibilities are documented.
- [ ] Security boundaries are defined.
- [ ] Initial scalability requirements are documented.

# 20. Final Architecture Principle

SAGA Engine must operate as one coordinated platform while maintaining strict separation between its frontend, backend, local worker, and Telegram account sessions.

Supabase is the authoritative source for application data and durable job records.

The local worker is responsible for authorized Telegram operations.

The Next.js dashboard is responsible for administration and visibility.

Telegram remains the external communication platform.

Every component must operate within its defined security boundary, and no component should receive more privileges than necessary.