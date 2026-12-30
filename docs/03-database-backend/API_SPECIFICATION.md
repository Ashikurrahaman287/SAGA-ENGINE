# SAGA Engine — API Specification

**Document:** API_SPECIFICATION.md  
**Project:** SAGA Engine  
**Repository:** `Ashikurrahaman287/SAGA-ENGINE`  
**Backend:** Supabase  
**Frontend:** Next.js  
**Worker:** Python + Telethon  
**Status:** Architecture Specification  
**Version:** 1.0

---

## 1. Purpose

This document defines the API and communication contracts used by SAGA Engine.

It covers:

- Frontend-to-backend communication.
- Worker-to-backend communication.
- Authentication and authorization.
- Request and response formats.
- Database RPC operations.
- Account management.
- Group synchronization.
- Campaign management.
- Job processing.
- Worker monitoring.
- Error handling.
- Rate limiting.
- Security requirements.

All frontend and worker implementations must follow these contracts.

## 2. API Architecture

SAGA Engine uses Supabase as its central communication layer.

```mermaid
flowchart TD
    A[Next.js Dashboard]
    B[Next.js Server Routes]
    C[Supabase Auth]
    D[Supabase PostgreSQL]
    E[Restricted Database RPC]
    F[Local Python Worker]
    G[Telegram MTProto API]

    A --> B
    B --> C
    B --> D
    B --> E
    F --> E
    F --> D
    F --> G
```

### Communication rules

| Communication | Method |
|---|---|
| Dashboard → Supabase | Supabase client / server |
| Dashboard → Next.js API | HTTPS |
| Next.js API → Supabase | Authorized server-side requests |
| Worker → Supabase | Authenticated HTTPS |
| Worker → Telegram | Telethon / MTProto |
| Supabase → Dashboard | Realtime subscriptions where appropriate |

The worker does not expose a public API server.

## 3. API Design Principles

1. Use HTTPS for cloud communication.
2. Authenticate every privileged request.
3. Validate ownership and permissions server-side.
4. Use stable UUID identifiers.
5. Validate request payloads with schemas.
6. Return consistent response formats.
7. Avoid exposing internal stack traces.
8. Use idempotency protection for sensitive operations.
9. Use database transactions for multi-record operations.
10. Never expose Telegram session material through APIs.

## 4. API Namespaces

The initial application uses these logical namespaces:

```text
/api/v1/
    auth/
    accounts/
    groups/
    messages/
    campaigns/
    execution/
    workers/
    settings/
```

These namespaces represent Next.js server routes where server-side processing is required.

Supabase RPC functions are a separate internal interface for restricted database operations.

Do not create unnecessary proxy routes for simple database reads that can safely use the authenticated Supabase client with RLS.

## 5. Standard Request Format

Requests containing JSON bodies should use:

```http
Content-Type: application/json
Accept: application/json
```

Example:

```json
{
  "title": "Semester Announcement",
  "description": "Approved academic announcement"
}
```

### Validation

- Reject malformed JSON.
- Reject missing required fields.
- Reject unexpected or unsupported fields where appropriate.
- Enforce string-length limits.
- Validate UUID formats.
- Validate status transitions.
- Never trust ownership IDs supplied by the browser.

## 6. Standard Response Format

### Successful response

```json
{
  "success": true,
  "data": {
    "id": "resource-uuid",
    "status": "created"
  },
  "meta": {
    "request_id": "request-uuid"
  }
}
```

### Error response

```json
{
  "success": false,
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "The supplied information is invalid."
  },
  "meta": {
    "request_id": "request-uuid"
  }
}
```

### Rules

- Do not return internal stack traces.
- Do not expose database credentials.
- Do not expose session information.
- Do not return unnecessary personal information.
- Use consistent error codes.
- Include a request ID for troubleshooting.

## 7. Authentication and Authorization

### 7.1 Administrator authentication

Supabase Auth manages administrator authentication.

The dashboard must:

1. Authenticate the administrator.
2. Establish a secure session.
3. Validate the administrator's application role.
4. Enforce authorization on protected operations.
5. Reject unauthorized requests.

Use secure, HTTP-only cookies for server-managed sessions where appropriate.

### 7.2 Worker authentication

**Status:** Proposed architecture update; implementation not authorized.

The local worker must authenticate independently of the browser. Task 00.3 proposes an asymmetric signing identity in `../04-security/WORKER_IDENTITY_AND_CREDENTIAL_SECURITY.md`:

- The worker generates an Ed25519 signing key pair locally.
- Supabase stores the public key and lifecycle state.
- The worker signs every privileged request using the canonical request format.
- Supabase derives the worker identity from the verified signing key rather than a caller-only `worker_id`.
- Supabase verifies key status, timestamp, nonce, body hash, and replay ledger before executing RPC logic.
- Revoked or suspended signing keys fail closed on every privileged request.
- Worker permissions are limited to assigned challenge, account, heartbeat, and job operations.

The worker's X25519 HPKE private key is separate from the Ed25519 signing private key. An HPKE public key may be registered only after signing identity verification and separate activation.

Do not use the administrator's browser access token as a permanent worker credential.

Do not place a Supabase service-role key in the worker's ordinary environment configuration. A service-role key must not authenticate ordinary worker requests.

### Proposed worker RPC contract

The later implementation may expose operations equivalent to:

- `create_worker_enrollment_authorization`
- `redeem_worker_enrollment_authorization`
- `activate_worker_enrollment`
- `register_worker_identity_key`
- `activate_worker_identity_key`
- `register_worker_encryption_key`
- `activate_worker_encryption_key`
- `rotate_worker_credentials`
- `suspend_worker`
- `resume_worker`
- `revoke_worker`
- `worker_status`
- `signed_worker_rpc_dispatch`

Names are proposed and must be approved before implementation. Every operation must have explicit caller type, signing requirements, lifecycle checks, audit behavior, and owner scope.

### 7.3 Authorization matrix

| Operation | Administrator | Worker |
|---|---:|---:|
| View dashboard | Yes | No |
| Manage accounts | Yes | Limited operational updates |
| Synchronize groups | Request | Execute |
| Create messages | Yes | No |
| Create campaigns | Yes | No |
| Approve campaigns | Yes | No |
| Claim delivery jobs | No | Yes |
| Execute Telegram operations | No | Yes |
| Update worker heartbeat | No | Yes |
| View execution history | Yes | Limited job-related access |
| Manage security settings | Yes | No |

## 8. Administrator API Endpoints

### 8.1 Authentication

#### `GET /api/v1/auth/session`

Purpose: Retrieve the current authenticated administrator session.

Response:

```json
{
  "success": true,
  "data": {
    "authenticated": true,
    "profile": {
      "id": "profile-uuid",
      "display_name": "Administrator",
      "role": "admin"
    }
  }
}
```

#### `POST /api/v1/auth/logout`

Purpose: End the administrator session.

Expected behavior:

- Validate the session.
- Revoke or terminate the applicable session.
- Clear authentication cookies.
- Record an audit event where appropriate.

### 8.2 Account management

#### `GET /api/v1/accounts`

Purpose: List authorized Telegram accounts.

Optional query parameters:

```text
?status=connected
?page=1
&limit=20
```

#### `POST /api/v1/accounts/auth-requests`

Purpose: Start an authorized Telegram account authentication flow.

Request:

```json
{
  "phone_number": "+8801XXXXXXXXX"
}
```

Response:

```json
{
  "success": true,
  "data": {
    "request_id": "auth-request-uuid",
    "status": "pending",
    "expires_at": "2026-12-29T14:00:00Z"
  }
}
```

The authentication flow must not return or persist Telegram session strings in the browser.

#### `GET /api/v1/accounts/auth-requests/{id}`

Purpose: Check the progress of an authentication request.

Possible statuses:

- `pending`
- `waiting_for_code`
- `waiting_for_password`
- `processing`
- `completed`
- `failed`
- `expired`
- `cancelled`

#### `POST /api/v1/accounts/auth-requests/{id}/verify`

Purpose: Submit a short-lived authentication challenge response.

Request:

```json
{
  "verification_code": "USER_SUPPLIED_CODE"
}
```

Security:

- Require an authenticated administrator.
- Validate request ownership and expiry.
- Do not log the verification code.
- Do not persist the code in ordinary database records.
- Send the challenge securely to the authorized worker.
- Clear temporary material after processing.

Two-step verification must use an equally protected challenge mechanism.

#### `DELETE /api/v1/accounts/{id}`

Purpose: Disconnect or deactivate an account.

Expected behavior:

- Stop new job assignment.
- Handle existing in-flight operations safely.
- Revoke local session access.
- Preserve historical campaign records.
- Record the administrative action.

### 8.3 Group management

#### `GET /api/v1/groups`

Purpose: List discovered groups and channels.

Optional filters:

```text
?chat_type=supergroup
&account_id=account-uuid
```

#### `POST /api/v1/groups/sync`

Purpose: Request group synchronization through an authorized Telegram account.

Request:

```json
{
  "account_id": "account-uuid"
}
```

Response:

```json
{
  "success": true,
  "data": {
    "sync_request_id": "sync-uuid",
    "status": "queued"
  }
}
```

The worker performs the actual Telegram synchronization.

#### `GET /api/v1/groups/sync/{id}`

Purpose: Retrieve synchronization progress and results.

### 8.4 Message management

#### `GET /api/v1/messages`

List available message templates.

#### `POST /api/v1/messages`

Create a message template.

Request:

```json
{
  "title": "Academic Announcement",
  "description": "General university announcement",
  "message_text": "Your approved message content.",
  "format_type": "plain"
}
```

#### `POST /api/v1/messages/{id}/versions`

Create a new immutable message version.

#### `GET /api/v1/messages/{id}`

Retrieve a message and its available versions.

#### `PATCH /api/v1/messages/{id}`

Update editable template metadata.

Published message versions must not be overwritten.

### 8.5 Campaign management

#### `GET /api/v1/campaigns`

List campaigns.

Optional filters:

```text
?status=running
&page=1
&limit=20
```

#### `POST /api/v1/campaigns`

Create a campaign draft.

Request:

```json
{
  "title": "University Announcement",
  "description": "Approved communication campaign",
  "message_version_id": "message-version-uuid"
}
```

#### `PATCH /api/v1/campaigns/{id}`

Update a campaign draft.

Approved campaigns cannot be edited through this endpoint.

#### `POST /api/v1/campaigns/{id}/approve`

Approve a campaign and generate its immutable execution snapshot and delivery jobs.

Request:

```json
{
  "confirmation": true,
  "idempotency_key": "unique-request-uuid"
}
```

Response:

```json
{
  "success": true,
  "data": {
    "campaign_id": "campaign-uuid",
    "status": "queued",
    "jobs_created": 12
  }
}
```

The server must verify:

- Administrator authorization.
- Campaign ownership.
- Message version ownership.
- Account and group ownership.
- Target relationships.
- Current eligibility.
- Explicit approval.

The operation must be transactional.

#### `POST /api/v1/campaigns/{id}/cancel`

Purpose: Request campaign cancellation.

Expected behavior:

- Prevent unclaimed jobs from starting where possible.
- Mark in-flight operations for safe handling.
- Preserve already submitted messages.
- Record cancellation information.

### 8.6 Execution monitoring

#### `GET /api/v1/execution/jobs`

List delivery jobs.

Supported filters:

```text
?campaign_id=campaign-uuid
&status=failed
&page=1
&limit=50
```

#### `GET /api/v1/execution/jobs/{id}`

Retrieve job details and its execution history.

#### `GET /api/v1/execution/summary`

Retrieve aggregate execution information.

Possible fields:

- Total jobs.
- Pending jobs.
- Processing jobs.
- Successful jobs.
- Failed jobs.
- Uncertain jobs.

All metrics must be calculated from actual database records.

### 8.7 Worker monitoring

#### `GET /api/v1/workers`

List authorized worker instances.

#### `GET /api/v1/workers/{id}`

Retrieve worker health information.

The dashboard should calculate online/offline status using heartbeat freshness.

## 9. Worker Communication Contracts

The worker uses authenticated Supabase interfaces and restricted database functions.

The following operations are logical contracts, not necessarily HTTP endpoints exposed through Next.js.

### 9.1 Worker registration

Operation:

`register_worker`

Purpose:

- Authenticate worker identity.
- Register the worker instance.
- Associate it with its authorized owner.
- Return permitted configuration.

### 9.2 Worker heartbeat

**Proposed authentication:** Every heartbeat must be a signed worker request. The server derives and verifies the worker ID, active signing key, timestamp, nonce, canonical path, and body hash before updating heartbeat state. A caller-supplied worker ID is not proof of identity.

Operation:

`worker_heartbeat`

Request:

```json
{
  "worker_id": "worker-uuid",
  "worker_version": "1.0.0",
  "status": "healthy",
  "active_jobs": 0,
  "connected_accounts": 3
}
```

Response:

```json
{
  "success": true,
  "data": {
    "accepted": true,
    "server_time": "2026-12-29T13:00:00Z"
  }
}
```

Do not trust worker-reported statistics as proof of successful Telegram execution.

### 9.3 Job polling and claiming

Operation:

`claim_delivery_jobs`

Purpose:

Atomically claim eligible jobs for the authenticated worker.

Example request:

```json
{
  "limit": 5
}
```

Response:

```json
{
  "success": true,
  "data": {
    "jobs": [
      {
        "job_id": "job-uuid",
        "campaign_id": "campaign-uuid",
        "account_id": "account-uuid",
        "group_id": "group-uuid",
        "lease_expires_at": "2026-12-29T13:05:00Z"
      }
    ]
  }
}
```

The database must determine the worker identity from the authenticated context rather than trusting an arbitrary `worker_id` supplied in the payload.

### 9.4 Job execution update

Operation:

`update_delivery_job`

Purpose:

Record job execution progress.

Example request:

```json
{
  "job_id": "job-uuid",
  "status": "succeeded",
  "telegram_message_id": 123456789
}
```

The database must validate:

- Worker authorization.
- Current job ownership.
- Valid lease or authorized recovery context.
- Permitted state transition.
- Consistency of the execution result.

### 9.5 Job event recording

Operation:

`record_delivery_event`

Purpose:

Append an execution event to delivery history.

Example:

```json
{
  "job_id": "job-uuid",
  "event_type": "execution_started",
  "message": "Job execution started."
}
```

Never include authentication credentials or session material.

## 10. Job Processing State Contract

The initial state model:

```text
pending
   |
   v
claimed
   |
   v
processing
   |
   ├── succeeded
   ├── failed
   ├── flood_wait
   └── unknown
```

Additional transitions:

```text
pending → cancelled

claimed → pending
```

The second transition is permitted only when the worker can establish that execution never began and the claim is safely released.

### Unknown state

`unknown` means the worker cannot establish whether Telegram accepted the operation.

Example:

1. Worker submits a message.
2. Telegram may accept it.
3. Worker loses connectivity before recording success.
4. The database still shows an unfinished job.

The system must not automatically resend such a job.

A reconciliation procedure must determine the safest next action.

## 11. Idempotency

Operations that create or approve important resources must support idempotency.

Especially:

- Campaign approval.
- Campaign job generation.
- Authentication request creation where duplicate requests would be harmful.
- Other operations with external side effects.

### Idempotency requirements

- Accept a unique idempotency key.
- Scope the key to the authenticated administrator and operation.
- Store the operation result.
- Return the previous result for a repeated identical request.
- Reject conflicting payloads using an already-used key.

Campaign approval must never create duplicate jobs because of browser retries or network timeouts.

## 12. Pagination

Collection endpoints must use pagination.

Recommended parameters:

```text
?page=1
&limit=20
```

Rules:

- Default limit: 20.
- Maximum limit: 100.
- Validate page and limit.
- Use deterministic sorting.
- Include total count when practical.

For large execution histories, cursor-based pagination may be introduced.

## 13. Filtering and Sorting

Supported filters should be explicitly documented.

Examples:

- Account status.
- Group type.
- Campaign status.
- Job status.
- Worker status.
- Date range.

Sorting must use an allowlist of supported columns.

Never insert untrusted query strings directly into SQL.

## 14. Error Code Catalogue

| Error code | Meaning |
|---|---|
| `UNAUTHORIZED` | Authentication missing or invalid |
| `FORBIDDEN` | Insufficient permission |
| `VALIDATION_ERROR` | Invalid request |
| `NOT_FOUND` | Resource not found |
| `CONFLICT` | Invalid state or duplicate operation |
| `RESOURCE_DISABLED` | Resource unavailable |
| `ACCOUNT_DISCONNECTED` | Telegram account unavailable |
| `TELEGRAM_RESTRICTED` | Telegram operation restricted |
| `FLOOD_WAIT` | Telegram requested a waiting period |
| `WORKER_OFFLINE` | Worker unavailable |
| `WORKER_UNAUTHORIZED` | Invalid worker identity |
| `JOB_ALREADY_CLAIMED` | Job has another active claim |
| `JOB_OUTCOME_UNKNOWN` | External execution result uncertain |
| `RATE_LIMITED` | Request rate exceeded |
| `INTERNAL_ERROR` | Unexpected server error |

## 15. HTTP Status Codes

Use appropriate HTTP status codes.

| HTTP | Usage |
|---|---|
| `200` | Successful read or update |
| `201` | Resource created |
| `202` | Operation accepted for asynchronous processing |
| `204` | Successful operation with no response body |
| `400` | Invalid request |
| `401` | Unauthenticated |
| `403` | Unauthorized access |
| `404` | Resource unavailable |
| `409` | State conflict |
| `422` | Valid format but invalid business data |
| `429` | Rate limited |
| `500` | Unexpected internal error |
| `503` | Required service unavailable |

## 16. Rate Limiting

Rate limiting must protect the application and Telegram integration.

### Dashboard

Apply limits to:

- Login attempts.
- Authentication challenge submissions.
- Campaign approval.
- Account synchronization requests.
- Resource creation.

### Worker

Apply controlled limits to:

- Job polling.
- Heartbeats.
- Database writes.
- Telegram operations.

Telegram FloodWait responses must be respected.

Do not retry faster than the permitted waiting period.

Do not design the API to bypass Telegram platform restrictions.

## 17. Security Requirements

Mandatory:

1. Validate administrator authentication.
2. Validate worker identity.
3. Enforce RLS.
4. Validate ownership.
5. Validate campaign approval.
6. Protect authentication challenge data.
7. Never expose service-role credentials in browser code.
8. Never return Telegram session material.
9. Sanitize logs.
10. Validate all payloads.
11. Protect privileged RPC functions.
12. Use secure secret rotation procedures.
13. Apply rate limits.
14. Use audit logging for sensitive operations.

## 18. API Versioning

Initial namespace:

`/api/v1/`

Rules:

- Breaking changes require a new API version where compatibility cannot be preserved.
- Non-breaking additions may remain within the existing version.
- Document deprecated operations.
- Keep frontend and worker contracts synchronized.
- Use shared TypeScript types for frontend-facing contracts where appropriate.
- Define Python-side schemas independently and validate both sides.

## 19. API Testing Requirements

Test:

- Authentication failures.
- Unauthorized resource access.
- Cross-owner resource references.
- Invalid request bodies.
- Duplicate campaign approval.
- Concurrent job claiming.
- Worker lease expiry.
- Job state transitions.
- Authentication request expiry.
- FloodWait handling.
- Unknown delivery outcomes.
- Campaign cancellation.
- Worker disconnection.
- Rate limiting.

Critical database functions must have integration tests against PostgreSQL.

Mocked frontend tests alone are insufficient to prove database security.

## 20. Final API Principle

The dashboard requests and authorizes application operations.

Supabase validates permissions, stores state and coordinates jobs.

The local worker executes approved Telegram operations and reports observed results.

**Every API operation must have a clearly defined actor, authorization boundary, input contract, output contract and failure behavior.**