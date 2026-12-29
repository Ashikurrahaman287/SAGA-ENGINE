# ADR-004: Worker Communication Strategy

- **Project:** SAGA Engine
- **Status:** Accepted
- **Decision Date:** 2026-12-29
- **Decision Owner:** Project Administrator
- **Decision Category:** Distributed System Communication

---

## 1. Context

SAGA Engine uses a hybrid architecture:

- Next.js dashboard hosted on Vercel.
- Supabase as the backend and database.
- Python Telegram worker running locally through Docker Desktop.
- Telegram MTProto API accessed through Telethon.

The dashboard and worker operate in different environments.

The worker runs on a private Windows laptop, potentially behind a home or institutional router and NAT.

Exposing the worker through a public IP address, port forwarding or an inbound API server would introduce unnecessary complexity and security risk.

The architecture therefore needs a secure communication mechanism that works without a public worker endpoint.

## 2. Decision

SAGA Engine will use an **outbound worker communication model**.

The local worker will initiate authenticated HTTPS requests to Supabase.

It will periodically:

1. Authenticate its worker identity.
2. Send health heartbeats.
3. Poll for approved authentication and synchronization requests.
4. Claim eligible delivery jobs.
5. Execute authorized operations.
6. Report results.
7. Reconnect after temporary network interruptions.

Supabase will remain the authoritative source of application state and durable job information.

The dashboard will communicate with Supabase independently.

## 3. Architecture

```mermaid id="m2x8qp"
flowchart TD
    A[Administrator Browser] --> B[Vercel Dashboard]
    B --> C[Supabase]

    C --> D[(PostgreSQL)]

    E[Windows 11 Laptop] --> F[Docker Desktop]
    F --> G[Python Worker]

    G -->|Outbound HTTPS| C
    G -->|Outbound MTProto| H[Telegram]

    D --> I[Durable Jobs]
    G --> I

    C -->|Realtime updates| B
```

There is no direct inbound connection from Vercel or Supabase to the local worker.

## 4. Communication Responsibilities

| Component | Responsibility |
|---|---|
| Next.js dashboard | Administrator interactions |
| Supabase Auth | Administrator authentication |
| Supabase PostgreSQL | Durable application state |
| Restricted RPC functions | Worker operations and authorization |
| Python worker | Polling and execution |
| Telethon | Telegram MTProto communication |
| Supabase Realtime | Dashboard updates |

## 5. Communication Protocol

The initial worker communication mechanism will use HTTPS.

The worker may use:

- Supabase REST interfaces.
- Restricted PostgreSQL RPC functions exposed through Supabase.
- A supported authenticated Python client.

All operations must use TLS.

The worker must not connect directly to unrestricted database ports from the public internet.

## 6. Worker Identity and Authentication

Every registered worker must have a unique identity.

Worker authentication requirements:

- Unique worker identifier.
- Strong, randomly generated authentication credential.
- Secure local secret storage.
- Server-side identity validation.
- Restricted permissions.
- Credential rotation capability.
- Revocation capability.
- Authentication failure logging without secret disclosure.

The worker must never rely on a client-supplied worker ID alone.

The server must verify that the presented credential is authorized for that identity.

A shared administrator service-role credential must not be used as the worker's normal authentication mechanism.

## 7. Worker Startup Sequence

When Docker starts the worker, it should perform the following sequence:

1. Load configuration and secrets.
2. Validate required environment variables.
3. Initialize secure local storage.
4. Establish the worker's authenticated connection to Supabase.
5. Verify worker registration.
6. Report initial health status.
7. Initialize authorized Telegram account sessions.
8. Start the polling loop.
9. Start the heartbeat process.
10. Begin processing eligible work.

If authentication fails, the worker must not continue with privileged operations.

Configuration errors must produce clear diagnostics without exposing secrets.

## 8. Heartbeat Strategy

The worker will send a heartbeat approximately every 30 seconds.

The heartbeat should report:

- Worker ID.
- Current health status.
- Worker software version.
- Last successful heartbeat timestamp.
- Active job count.
- Active account count where appropriate.
- Relevant operational warnings.

The server must assign or validate the heartbeat timestamp rather than trusting an arbitrary client-supplied timestamp.

### Initial health thresholds

| Condition | Dashboard status |
|---|---|
| Last heartbeat ≤60 seconds | Online |
| Last heartbeat >60 and ≤120 seconds | Stale |
| Last heartbeat >120 seconds | Offline |

These are initial application thresholds and may be adjusted after operational testing.

Worker health must be derived from heartbeat freshness, not a permanent `online` database flag.

## 9. Polling Strategy

The worker will initially use periodic polling.

Initial proposed polling interval:

```text
5 seconds
```

The worker will poll only for authorized work relevant to its registered identity.

Polling must be:

- Bounded.
- Efficient.
- Authenticated.
- Rate-aware.
- Resilient to transient failures.

When Supabase becomes unavailable, the worker must use exponential backoff with jitter rather than continuously retrying at a fixed high rate.

Polling should return only the information needed for the next operation.

## 10. Job Claiming

Jobs must be claimed through a restricted database function.

Conceptual operation:

```text
claim_delivery_jobs(
    worker_id,
    batch_size
)
```

The actual implementation must validate the worker's authenticated identity.

Requirements:

- Atomic job claiming.
- No duplicate active claims.
- Valid job state transitions.
- Worker ownership validation.
- Lease expiration.
- Server-controlled claim timestamps.
- Bounded batch sizes.

PostgreSQL transaction locking, including `FOR UPDATE SKIP LOCKED`, may be used to support safe concurrent claiming.

A worker must not be able to claim jobs assigned to another worker identity without explicit authorization.

## 11. Job Execution and Reporting

After claiming a job, the worker must:

1. Validate its lease.
2. Validate account authorization.
3. Validate destination access.
4. Execute the approved operation.
5. Record the outcome.
6. Update job state through an authorized operation.
7. Release or complete the claim as appropriate.

Possible execution outcomes include:

- Succeeded.
- Failed.
- Waiting due to Telegram restrictions.
- Cancelled before execution.
- Unknown outcome requiring reconciliation.

The worker must not report success merely because it submitted a request locally.

It must use the actual Telegram operation result.

## 12. Authentication and Synchronization Requests

Worker communication also supports controlled requests outside delivery jobs.

Examples:

- Telegram account authentication requests.
- Account metadata synchronization.
- Group metadata synchronization.
- Account connection checks.

These requests must be represented by durable application state.

Sensitive authentication challenges must use a protected, short-lived, request-bound workflow.

Verification codes and two-step verification passwords must never be transmitted through ordinary persistent job records or logs.

## 13. Reconnection Strategy

If connectivity is interrupted:

1. Worker detects the failure.
2. Worker stops making unnecessary repeated requests.
3. Worker applies exponential backoff with jitter.
4. Worker attempts to reconnect.
5. Worker revalidates its identity.
6. Worker reports a fresh heartbeat.
7. Worker checks existing job claims.
8. Worker reconciles unfinished operations.
9. Worker resumes eligible work.

The worker must not assume that a network interruption means an in-progress Telegram operation failed.

## 14. Worker Leases and Crash Recovery

Job claims must have finite leases.

If a worker crashes, an expired lease may allow the job to become eligible for recovery.

However, expired leases must not automatically imply that a Telegram operation was never submitted.

Before retrying, the system must consider whether the external operation may already have succeeded.

Ambiguous delivery outcomes must enter reconciliation rather than blind automatic retry.

## 15. Dashboard Communication

The dashboard does not communicate directly with the local worker.

Instead:

1. Administrator performs an action in Next.js.
2. Dashboard sends an authorized request to Supabase.
3. Supabase validates authorization and persists the request.
4. Worker discovers the request through polling.
5. Worker performs the operation.
6. Worker updates Supabase.
7. Dashboard displays the updated state.

Supabase Realtime may provide faster visual updates, but the dashboard must also support ordinary database refresh and recovery.

## 16. Network Requirements

The local worker requires outbound network access to:

- Supabase HTTPS endpoints.
- Telegram MTProto endpoints.
- Required infrastructure services.

The initial deployment does not require:

- Public worker IP.
- Router port forwarding.
- Public inbound HTTP endpoint.
- Vercel-to-laptop connection.
- Publicly exposed Docker ports.

The worker container should expose no unnecessary network ports.

## 17. Security Requirements

- All remote communication must use TLS.
- Worker credentials must be stored securely.
- Worker identity must be server-verified.
- Worker permissions must be restricted.
- Database operations must be validated.
- Authentication challenges must be protected.
- Sensitive values must not appear in logs.
- Worker revocation must take effect.
- Job claims must be atomic.
- Network retries must be bounded.
- Realtime must not be trusted as an authorization mechanism.

## 18. Alternatives Considered

### Option A: Outbound HTTPS Polling

The worker periodically checks Supabase for work.

Advantages:
- No inbound endpoint.
- Simple deployment.
- NAT-friendly.
- Easy to debug.
- Works with local Docker.

Disadvantages:
- Small polling delay.
- Periodic database requests.
- Requires efficient polling and backoff.

**Decision:** Selected for the MVP.

### Option B: Public Worker API

Expose an HTTP endpoint on the local worker.

Advantages:
- Cloud services could initiate direct requests.
- Potentially lower polling latency.

Disadvantages:
- Requires public network exposure.
- Requires additional authentication and network protection.
- May require port forwarding or tunneling.
- Increases attack surface.

**Decision:** Rejected for the initial architecture.

### Option C: Dedicated Message Broker

Use a dedicated broker such as Redis Streams or RabbitMQ.

Advantages:
- Specialized messaging capabilities.
- Potentially more efficient at higher workloads.

Disadvantages:
- Additional infrastructure.
- More operational complexity.
- Unnecessary for the initial scale.

**Decision:** Deferred.

## 19. Consequences

### Positive consequences

- Worker remains private.
- No inbound network exposure.
- Simple local deployment.
- Supabase remains the source of truth.
- Dashboard and worker remain independent.
- Supports laptop downtime and reconnection.

### Negative consequences

- Polling introduces a small delay.
- Worker availability depends on laptop uptime.
- Database polling must be optimized.
- Recovery logic requires careful implementation.

## 20. Acceptance Criteria

This decision is considered implemented only when:

- [ ] Worker starts successfully in Docker.
- [ ] Worker authenticates using a restricted identity.
- [ ] Worker communicates with Supabase over HTTPS.
- [ ] No public inbound worker endpoint is required.
- [ ] Heartbeats update correctly.
- [ ] Dashboard detects stale and offline workers.
- [ ] Worker polls for authorized requests.
- [ ] Job claiming is atomic.
- [ ] Job ownership is enforced.
- [ ] Worker can recover from network interruption.
- [ ] Expired claims are handled safely.
- [ ] Ambiguous delivery outcomes are reconciled.
- [ ] Worker credentials can be rotated and revoked.
- [ ] Logs do not expose sensitive credentials.

## 21. Final Decision Statement

SAGA Engine will use authenticated outbound HTTPS communication between the local Python worker and Supabase.

The worker will poll for authorized work, send periodic heartbeats, claim jobs through restricted database functions, and report execution results.

No public inbound worker endpoint will be required for the initial MVP.

This architecture minimizes network exposure while preserving durable coordination between the cloud dashboard and local execution environment.