# SAGA Engine — Telegram Authentication Challenge Security

**Document:** TELEGRAM_AUTH_CHALLENGE_SECURITY.md  
**Project:** SAGA Engine  
**Status:** Proposed Architecture - Not Implemented  
**Version:** 1.0  
**Decision required:** Project Administrator approval

## 1. Purpose

This document defines a proposed secure mechanism for exchanging verification codes and Telegram two-step-verification passwords between the Next.js dashboard, Supabase/PostgreSQL, and the local Python Telegram worker.

The design:

- Preserves outbound-only worker communication.
- Keeps Supabase free of plaintext verification codes and 2FA passwords.
- Protects ciphertext with a worker-specific public-key cryptographic construction.
- Uses server-enforced ownership and atomic challenge claims.
- Supports short-lived challenges and explicit cleanup.
- Does not implement or authorize any database migration or application code.

Implementation must not begin until the project owner approves this proposal and resolves the worker-identity prerequisite described in Section 9.

## 2. Approved Architectural Constraints

The proposed flow must preserve the accepted architecture:

- Dashboard traffic is hosted on Vercel and uses HTTPS.
- Supabase PostgreSQL is the durable metadata and coordination service.
- The worker runs locally through Docker Desktop.
- The worker initiates authenticated outbound HTTPS communication.
- Supabase does not expose a public inbound worker endpoint.
- Telegram account sessions remain local in protected worker storage.
- Challenge plaintext is not stored in ordinary database fields.

## 3. Threat Model

| ID | Attack scenario | Assets affected | Impact | Required mitigation | Residual risk |
|---|---|---|---|---|---|
| T-01 | Another dashboard user submits or reads a challenge for a different owner | Verification code, 2FA password, auth request | Account takeover or unauthorized account operations | Supabase Auth, server-side owner check, RLS, restricted RPC, no ciphertext read by normal roles | Owner identity in Next.js/Supabase must remain trusted |
| T-02 | A dashboard user queries another account's authentication request | Account metadata and challenge state | Cross-account discovery or submission | Request/account/owner binding and server RPC authorization | Metadata leakage may remain if RLS is incomplete |
| T-03 | A database administrator or privileged database process reads challenge storage | Supabase ciphertext and metadata | Ciphertext cannot be decrypted without worker private key, but metadata is visible | Ciphertext-only storage, separate private key custody, no plaintext, audit database access | DB administrators can tamper with ciphertext or metadata and can see timing/ownership metadata |
| T-04 | Database backup restores historical ciphertext | Challenge ciphertext and metadata | Plaintext remains absent, but ciphertext may exist in backups until logical purge | Short ciphertext retention, restore verification, purge plus key revocation | Backups may retain ciphertext and metadata; physical media cannot be guaranteed secure |
| T-05 | A malicious or compromised worker claims a challenge assigned to another worker | Challenge ciphertext, Telegram account context | Unauthorized authentication attempt | Authenticated worker identity, worker-specific key binding, server-derived worker assignment, atomic claim | A legitimately assigned but compromised worker is trusted for its authorized account |
| T-06 | Worker credentials are stolen and used for impersonation | Worker API access and challenge availability | Unauthorized challenge retrieval and Telegram operations | Dedicated credential, server-side verification, revocation, key registration audit, least privilege | Theft before revocation may permit access; recovery must revoke identity and challenge keys |
| T-07 | A challenge ciphertext is replayed after consumption | Authentication response | Duplicate submission or state manipulation | Consumed state, ciphertext purge, claim nonce, consume nonce validation, replay test | Replay of plaintext after worker memory disclosure remains outside database controls |
| T-08 | An expired challenge is submitted or claimed | Authentication response | Authentication outside intended window | Server-issued expiry, expiry predicate on publish/claim/consume, scheduled cleanup | Clock mismatch or stale worker cache can cause retries; server time is authoritative |
| T-09 | Two workers compete for one challenge | Challenge claim | Cross-worker or duplicate attempt | Atomic `FOR UPDATE SKIP LOCKED` or equivalent row lock, unique claim state, server-derived worker identity | Loss or split-brain only in fully failed worker infrastructure; server state remains authoritative |
| T-10 | Challenge ciphertext is intercepted in transit | Challenge payload | Confidentiality breach | HTTPS plus HPKE ciphertext and no plaintext Supabase/API responses | TLS termination systems and browser/server compromise remain residual risks |
| T-11 | The Next.js server is compromised | Browser-submitted challenge plaintext and server encryption capability | Immediate plaintext disclosure or ciphertext substitution | Encrypt challenge only in a restricted server boundary, minimize memory lifetime, disable logging, rotate server/process secrets | The compromised server receives plaintext before encryption and cannot fully eliminate XSS/server compromise risk |
| T-12 | The local worker machine or Docker container is compromised | Worker private key and plaintext during processing | Telegram account compromise | Device protection, encrypted volume, restricted key permissions, non-root process, revocation, re-enrollment | Compromise of host or live process can expose private key/plaintext; no cloud design can fully mitigate |
| T-13 | Challenge values appear in logs or observability data | Verification code or 2FA password | Account takeover | Redaction middleware, allowlisted fields, no request-body logging, safe errors, crash-report scrubbing | Third-party SDK or framework logging bugs require tests and review |
| T-14 | Worker crashes during challenge handling | Challenge ciphertext and process state | Recovery ambiguity or accidental replay | Claim lease, submission-start marker, `UNKNOWN` outcome, no blind retry, explicit recovery | Exactly-once Telegram submission cannot be guaranteed if Telegram accepted input before crash |
| T-15 | Worker restarts or disconnects | Pending challenge, private key, claim lease | Challenge reuse or delayed authentication | Lease expiry, same-worker recovery only, key revocation, challenge restart cleanup | Old plaintext disappears with process memory, but incomplete Telegram submission must remain reconciled |
| T-16 | Challenge key is compromised or not rotated | Existing ciphertext | Decryption by unauthorized process | Separate key IDs, key revocation, challenge-key binding, owner-controlled rotation, re-enrollment | Existing plaintext may exist in process memory or Telegram; key rotation cannot erase that history |
| T-17 | Challenge metadata is used to infer account activity | Account and timing metadata | Privacy disclosure | Data minimization, short retention, restricted RLS, audit access | Metadata is not eliminated; encrypted backups still reveal timing if not purged |

## 4. Option Evaluation

### Option A — Plaintext challenge storage

Rejected.

Challenge values would be written to a Supabase column and may appear in backups, SQL logs, application reads, RLS bypass, exports, and support tools. It provides no defense if the database or a server-side role is compromised. It is incompatible with the project security requirements.

### Option B — Next.js/Server-side encrypted challenge storage

The Next.js server owns a challenge encryption key and encrypts or decrypts challenge values before database persistence.

Benefits:

- Supabase does not store plaintext.
- A database-only attacker cannot directly decrypt the ciphertext.

Rejections and limitations:

- The server is a decryption and encryption authority.
- A compromised Vercel server or application process can encrypt, decrypt, or exfiltrate values.
- The key may be exposed in environment configuration or backups.
- Challenge ciphertext may remain usable while a key remains active.
- Worker retrieval still requires server-mediated plaintext or a proxy, creating an unnecessary cloud decryption boundary.
- Key rotation can leave ciphertext with unclear decryption scope.

Server-side encryption may be an intermediate implementation, but it is weaker than end-to-end worker-public-key encryption because it grants the application server ciphertext decryption authority.

### Option C — Worker-public-key challenge encryption

Recommended.

The worker generates a local challenge-encryption key pair. Its public key is registered through an authenticated worker identity. The Next.js server validates the request and encrypts challenge plaintext to the active public key using an established cryptographic construction. Supabase stores ciphertext and non-secret metadata. The worker retrieves ciphertext through a restricted RPC, claims it atomically, decrypts locally, processes it through Telethon, and consumes or revokes it.

The proposed construction is:

- HPKE with X25519-HKDF-SHA256 key agreement, HKDF-SHA256, and ChaCha20-Poly1305 authenticated encryption.
- Canonical request metadata is used as HPKE `info` and `aad`.
- The implementation must use an established, audited HPKE library in Next.js and Python. No custom key agreement or cryptographic primitive implementation is allowed.
- The ciphertext envelope includes algorithm identifier, key identifier, ephemeral public key, ciphertext, nonce if exposed by the library, and version.

If the runtime cannot provide a maintained HPKE implementation with both Node and Python support, implementation must stop and return to architecture review. A hybrid RSA-OAEP-SHA256 and AES-256-GCM construction may be a future alternative only after security review, but it is not selected here.

Public-key authenticity relies on authenticated worker enrollment and server-authoritative key registration. The key owner, key ID, fingerprint, activation window, and revocation state are bound to the worker identity. Public-key replacement during an active challenge is prohibited.

### Option D — Alternative ephemeral exchange

No stronger outbound-only design fully removes plaintext from the Next.js server unless the browser performs HPKE encryption directly.

Browser HPKE would reduce server plaintext exposure but introduces:

- JavaScript cryptographic implementation risk.
- Public-key distribution and authenticity complexity.
- Browser compatibility risk.
- XSS exposure to the verification input.
- More complex browser key/error handling.

A browser-to-worker direct exchange is not compatible with the existing public-inbound-worker restriction. Direct realtime or WebSocket push would effectively introduce an inbound design and is not recommended.

Option D is deferred unless owner-approved browser-HPKE becomes necessary after Option C implementation proves inadequate.

## 5. Recommended Architecture

### 5.1 Component boundaries

```mermaid
sequenceDiagram
    actor Admin
    participant UI as Dashboard Browser
    participant Next as Next.js Server
    participant DB as Supabase and PostgreSQL
    participant Worker as Local Worker
    participant TG as Telegram MTProto

    Admin->>UI: Enter verification code or 2FA password
    UI->>Next: HTTPS POST challenge response
    Next->>DB: create or validate auth request
    Next->>DB: fetch active authenticated worker public key
    Next->>Next: HPKE encrypt to worker key with bound AAD
    Next->>DB: publish ciphertext through restricted RPC
    Worker->>DB: outbound HTTPS claim available challenge
    DB-->>Worker: atomic claim plus ciphertext metadata
    Worker->>Worker: HPKE decrypt locally
    Worker->>TG: Submit challenge through Telethon
    TG-->>Worker: Accepted or rejected result
    Worker->>DB: consume or fail and purge ciphertext
    DB-->>Next: safe challenge status only
```

The browser sends plaintext in the TLS request body to the Next.js server. It must not send plaintext to Supabase directly. The browser must clear the input and component state after submission.

The Next.js server holds plaintext only in bounded server memory, immediately encrypts it, calls the restricted RPC, then clears references. It must not receive, inspect, or return plaintext challenge values outside the protected submission route.

Supabase stores only HPKE ciphertext and non-secret metadata. It does not store a plaintext column or a cloud private key.

The worker decrypts inside its local process, submits the challenge to Telegram, then clears plaintext from variables and buffers as soon as processing permits. Process-memory erasure cannot be guaranteed if crash dumps or host tools capture it.

### 5.2 Encryption boundary

HPKE encryption uses:

- Domain: `SAGA_ENGINE_TELEGRAM_AUTH_CHALLENGE_V1`
- Key agreement: X25519-HKDF-SHA256.
- KDF: HKDF-SHA256.
- AEAD: ChaCha20-Poly1305.
- Canonical HPKE `info` includes challenge ID, owner ID, worker ID, account ID or account binding ID, key ID, challenge type, and domain.
- Canonical HPKE `aad` includes request ID, owner ID, worker ID, challenge type, key ID, and version.
- The server assigns the plaintext challenge type from worker/Telegram state; it does not trust a browser-selected challenge type.

The server must reject ciphertext or metadata mismatch after library-level decryption or before decryption when metadata is available. The challenge record ID and cryptographic binding must match.

### 5.3 Public-key authenticity

Public-key registration is part of worker enrollment and requires the approved worker authentication mechanism from Task 00.5 or its successor. A worker key is not trustworthy merely because it appears in a table.

Required registration controls:

- Worker credential authenticates the registration RPC.
- Supabase derives worker identity from the credential and never trusts a caller-only worker ID.
- Public key is pinned by key ID and SHA-256 fingerprint.
- Active key state is singular unless an owner-approved overlap window exists.
- Key registration occurs only once or as a documented key-rotation operation.
- Key replacement requires server-side revocation of the old key and invalidation of encrypted challenges for the old key.
- Challenge publication queries only `ACTIVE` keys for the assigned worker.
- Public-key mismatch or inactive-key state fails closed.

This design cannot be considered complete until F-05 is resolved with a concrete worker credential and identity-verification contract.

### 5.4 Worker private-key custody

- The worker generates the X25519 private key locally during enrollment or rotation.
- The private key remains on the worker host and in an account- and worker-specific protected directory or secret manager.
- Docker mounts only the required private-key storage directory.
- The private key is never copied to Supabase, the dashboard, audit records, logs, environment templates, images, or session backup archives.
- Container and file permissions permit only the worker runtime identity to read the key.
- Encryption key and Telegram session encryption key storage are independent.
- Key rotation requires re-enrollment or a server-approved worker key RPC.
- Key revocation removes or quarantines the private key and rejects pending ciphertext.

### 5.5 Ownership and account bindings

Every challenge record is bound to:

- The Supabase-authenticated owner.
- The authentication request ID.
- The assigned worker identity.
- The active worker encryption key ID.
- The Telegram account or stable pending-account binding.
- The challenge type.
- A server-issued expiry.

Cross-owner, cross-worker, and cross-account reuse fails at server authorization and cryptographic metadata validation.

## 6. Challenge Lifecycle

### 6.1 States

| State | Meaning |
|---|---|
| `CREATED` | Request metadata exists but ciphertext has not been published |
| `ENCRYPTED` | Ciphertext exists and passed publish validation |
| `AVAILABLE` | Challenge is eligible for exactly one worker claim |
| `CLAIMED` | One worker has accepted the claim and holds a valid claim lease |
| `CONSUMED` | Telegram challenge input was submitted and the worker reported a final accepted or safely rejected result |
| `FAILED` | Authentication challenge failed for a bounded, no-replay outcome |
| `UNKNOWN` | The worker submission outcome cannot be safely resolved after interruption |
| `EXPIRED` | Server time passed the expiry and no eligible consumption remains |
| `REVOKED` | Owner, worker, account, or authentication request invalidated the challenge |

The database should expose canonical state names only; safe display labels are separate UI text.

### 6.2 Legal transitions

| From | To | Trigger | Required validation |
|---|---|---|---|
| None | `CREATED` | Administrator starts account authentication | Authenticated owner, valid account/request context, server expiry |
| `CREATED` | `ENCRYPTED` | Restricted Next.js server publishes ciphertext | Authenticated owner, active request, active worker key, ciphertext envelope validation |
| `ENCRYPTED` | `AVAILABLE` | Publish RPC commits ciphertext | Same transaction: request and key active, expiry valid |
| `AVAILABLE` | `CLAIMED` | Worker atomic claim | Worker identity derives from credential, assigned worker matches, key active, not expired |
| `CLAIMED` | `CONSUMED` | Worker consumes with claim nonce | Claim nonce valid, unexpired, owner/account/key binding unchanged |
| `CLAIMED` | `FAILED` | Worker or administrator reports bounded failure | Valid claim or administrator revoke; attempt limit or Telegram rejection safe |
| `CLAIMED` | `UNKNOWN` | Claim interrupted and submission-start marker exists | Worker lease expired or worker reports crash recovery; no blind retry |
| `CLAIMED` | `AVAILABLE` | Interrupted claim lease expires | Same worker and no submission-start marker; bounded lease recovery |
| `AVAILABLE` or `CLAIMED` | `EXPIRED` | Server expiry cleanup or authoritative expiry check | `expires_at <= server_now()` |
| Any non-terminal state | `REVOKED` | Administrator, account disconnect, worker revoke, or request cancel | Authenticated owner/admin or server revocation authority |

Direct transitions to `CONSUMED`, `FAILED`, `EXPIRED`, or `REVOKED` from data rows outside these RPCs are prohibited.

Terminal states: `CONSUMED`, `FAILED`, `EXPIRED`, `REVOKED`. `UNKNOWN` requires explicit reconciliation and is not terminal for blind retry purposes.

### 6.3 Atomic claim behavior

An available challenge must be claimed by a restricted RPC that executes one PostgreSQL transaction:

1. Authenticate the worker and derive `worker_id` server-side.
2. Lock eligible challenge rows with `FOR UPDATE SKIP LOCKED` or equivalent.
3. Verify the row is `AVAILABLE`, unexpired, assigned to the derived worker, and protected by an active key.
4. Generate a high-entropy claim nonce.
5. Store only a salted or keyed hash of the claim nonce.
6. Set `CLAIMED`, claim timestamps, and claim lease expiry.
7. Return ciphertext and the raw claim nonce only to the authenticated worker.

A normal dashboard SELECT followed by an UPDATE is insufficient. `SELECT` plus `UPDATE` must not occur outside the transaction.

If two workers compete, only one row lock succeeds. The other receives no challenge and must not receive ciphertext.

### 6.4 Interrupted claims

Before calling Telethon, the worker must call a server RPC that sets a `submission_started` marker and a server timestamp. This prevents a lease expiry from treating an in-flight submission as an ordinary retry.

- Same-worker lease expiry before `submission_started`: lease can recover to `AVAILABLE` once.
- Lease expiry after `submission_started`: transition to `UNKNOWN`; no blind retry.
- Worker restart: no plaintext is expected to survive process memory.
- A challenge in `UNKNOWN` requires owner-visible reconciliation and a fresh authorization decision. It must not be retried automatically.
- The worker must never process a challenge already consumed or revoked.

## 7. TTL and Erasure

The initial recommendation is five minutes for verification-code and 2FA-password challenges.

Five minutes provides a bounded operator response window while minimizing ciphertext, backup, process-memory, and claim-lease exposure. The implementation may return a server-authoritative remaining-time value without returning the challenge.

Expiry behavior:

- Only Supabase server time is authoritative.
- A publish, claim, or consume RPC rejects `expires_at <= server_now()`.
- Scheduled cleanup marks expired rows `EXPIRED` and clears ciphertext.
- Dashboard and worker operations may trigger just-in-time expiry, but scheduled cleanup remains required.
- Expiration after a claim removes ciphertext and revokes the claim nonce.

Cleanup rules:

- Successful consumption: set `CONSUMED`, clear ciphertext and claim nonce digest, invalidate retries, retain only non-secret audit metadata.
- Failed authentication: set `FAILED`, clear ciphertext and claim nonce digest, apply attempt limits.
- Revocation: set `REVOKED`, clear ciphertext, deactivate related claim capability.
- Worker disconnect: do not blindly clear a challenge if the worker may recover; let lease expiry decide. Account revoke or worker revoke always invalidates it.
- Account disconnection: revoke pending challenges for that account.
- Scheduled purge: remove eligible empty payload records after the documented audit retention period.

Logical deletion clears database ciphertext and claim fields. Cryptographic erasure occurs when the worker private key is destroyed or revoked and no other challenge key copy exists. Physical deletion means removing storage blocks or media, which Supabase and backup providers do not guarantee. Backups can retain ciphertext and non-secret metadata beyond logical deletion; plaintext must remain absent.

## 8. Secret Handling

Challenge values must never appear in:

- Normal PostgreSQL plaintext columns.
- Ordinary API responses.
- Browser local storage or session storage.
- URLs or query parameters.
- Application logs.
- Worker logs.
- Audit payloads.
- Error messages.
- Analytics or observability events.
- Crash reports.

Redaction requirements:

- Verification codes and 2FA passwords are never valid structured log fields.
- Telegram API hashes and credentials are worker-only secrets.
- Worker private keys and HPKE encryption keys never enter structured or plain logs.
- Telegram session credentials never return through APIs or logs.
- HTTP logging must capture method, route, status, request ID, owner ID, challenge ID, and timing, not bodies or headers that may contain secrets.
- Database audit logs contain state transitions, actor IDs, key IDs, challenge IDs, safe result codes, and timestamps only.

Safe debugging:

- Return `INVALID_CHALLENGE`, `EXPIRED_CHALLENGE`, `CHALLENGE_ALREADY_CLAIMED`, `CHALLENGE_REVOKED`, or `TELEGRAM_REJECTED_NO_DETAILS`.
- Correlate with a random request ID and challenge ID.
- Never include the submitted value or Telegram response body containing it.
- Add test assertions that grep all application, database, and observability fixtures for known secret sentinels.

## 9. Proposed Database Model

This section is proposed and requires migrations if approved. It does not authorize migration creation.

### 9.1 `telegram_auth_requests`

Existing metadata table; proposed additions:

| Column | Type | Purpose |
|---|---|---|
| `id` | UUID | Authentication request and challenge ID |
| `owner_id` | UUID | Authenticated owner |
| `account_id` | UUID nullable | Account if established; otherwise pending binding ID |
| `worker_id` | UUID | Assigned worker |
| `challenge_type` | TEXT | `verification_code` or `two_step_password` |
| `status` | TEXT | Challenge lifecycle state |
| `expires_at` | TIMESTAMPTZ | Server-issued expiry |
| `attempt_count` | INTEGER | Server-incremented safe attempt count |
| `max_attempts` | INTEGER | Bounded attempt limit |
| `claimed_at` | TIMESTAMPTZ nullable | Latest valid claim |
| `consumed_at` | TIMESTAMPTZ nullable | Consumption time |
| `revoked_at` | TIMESTAMPTZ nullable | Revocation time |
| `failed_code` | TEXT nullable | Safe failure classification |
| `created_at` | TIMESTAMPTZ | Creation time |
| `updated_at` | TIMESTAMPTZ | State update time |

Constraints:

- `status` is constrained to the lifecycle enum or state table.
- `expires_at > created_at`.
- `attempt_count >= 0` and `attempt_count <= max_attempts`.
- `account_id` and `worker_id` are bound to the owner where applicable.
- At most one active challenge payload should exist for a single request.

### 9.2 `telegram_auth_challenge_payloads`

| Column | Type | Purpose |
|---|---|---|
| `id` | UUID | Payload record ID |
| `auth_request_id` | UUID unique FK | Binds payload to request |
| `owner_id` | UUID | Owner binding |
| `worker_id` | UUID | Assigned worker binding |
| `worker_key_id` | UUID FK | HPKE public-key identifier |
| `algorithm` | TEXT | HPKE suite and format version |
| `ciphertext` | BYTEA nullable | HPKE ciphertext only |
| `ephemeral_public_key` | BYTEA nullable | HPKE encapsulated key material if required by the selected implementation |
| `ciphertext_fingerprint` | BYTEA | Fingerprint for integrity and audit |
| `claim_nonce_hash` | BYTEA nullable | Hash of active claim nonce |
| `claimed_at` | TIMESTAMPTZ nullable | Atomic claim time |
| `claim_lease_expires_at` | TIMESTAMPTZ nullable | Claim lease expiry |
| `submission_started_at` | TIMESTAMPTZ nullable | Submission-start marker |
| `consumed_at` | TIMESTAMPTZ nullable | Consumption time |
| `cleared_at` | TIMESTAMPTZ nullable | Logical ciphertext deletion time |
| `purge_at` | TIMESTAMPTZ | Empty-record purge time |
| `created_at` | TIMESTAMPTZ | Creation time |
| `updated_at` | TIMESTAMPTZ | State update time |

No direct table grants are needed for normal administrator or worker roles. Ciphertext is fetched only through restricted RPC functions.

### 9.3 `telegram_worker_encryption_keys`

| Column | Type | Purpose |
|---|---|---|
| `id` | UUID | Key identifier |
| `worker_id` | UUID | Worker owner |
| `public_key` | BYTEA | Worker public key only |
| `public_key_fingerprint` | BYTEA | Registration fingerprint |
| `algorithm` | TEXT | HPKE suite |
| `status` | TEXT | `PENDING`, `ACTIVE`, `ROTATING`, `REVOKED` |
| `registered_at` | TIMESTAMPTZ | Registration time |
| `activated_at` | TIMESTAMPTZ | Activation time |
| `expires_at` | TIMESTAMPTZ nullable | Optional key expiry |
| `revoked_at` | TIMESTAMPTZ nullable | Revocation time |

Private keys and private-key backups are never stored in this table.

## 10. RLS and RPC Boundaries

The normal Supabase dashboard role must not receive direct `SELECT` grants on challenge payload or worker encryption-key private material. Encryption key public keys may be exposed only through a restricted server RPC with key fingerprint metadata.

The owner role may:

- Create an authentication request.
- Revoke or cancel an owned request.
- View safe challenge status and remaining TTL.
- Submit a challenge response through the Next.js server boundary.

The worker role may:

- Poll challenge metadata assigned to the derived worker identity.
- Claim a challenge assigned to that identity.
- Mark submission started, consume, fail, or report unknown only with a valid claim nonce.
- Revoke only an assigned challenge due to account or worker lifecycle failure if authorized.

The worker role may not:

- Query other workers' challenge payload rows.
- Register or modify another worker's public key.
- Update request ownership or account binding.
- Retrieve plaintext challenge values.
- Use a caller-supplied worker ID to bypass server-derived identity.

Proposed RPC operations:

| Operation | Caller | Purpose |
|---|---|---|
| `create_telegram_auth_request` | Authenticated Next.js server / administrator | Create owner-bound request metadata |
| `register_telegram_worker_encryption_key` | Authenticated worker | Register and pin a public key |
| `activate_telegram_worker_encryption_key` | Restricted worker enrollment RPC | Activate an approved key under the server-derived worker identity |
| `revoke_telegram_worker_encryption_key` | Authenticated administrator or server | Revoke key and invalidate matching challenges |
| `publish_telegram_auth_challenge` | Next.js server | Store ciphertext and transition `CREATED -> ENCRYPTED -> AVAILABLE` |
| `poll_telegram_auth_challenges` | Authenticated worker | Return only safe metadata for assigned available challenges |
| `claim_telegram_auth_challenge` | Authenticated worker | Atomic claim and ciphertext response |
| `mark_telegram_auth_submission_started` | Authenticated worker | Prevent blind lease retry after submission begins |
| `consume_telegram_auth_challenge` | Authenticated worker | Transition to `CONSUMED` or `FAILED`, clear ciphertext |
| `expire_telegram_auth_challenges` | Scheduled server job | Mark expired rows and clear ciphertext |
| `revoke_telegram_auth_challenge` | Authenticated administrator or server | Transition to `REVOKED` and clear ciphertext |

All functions must validate authenticated role and ownership. Every operation must use a transaction and reject invalid transitions atomically.

## 11. API Contract: Proposed, Not Implemented

These contracts describe the intended implementation boundary only.

### 11.1 Browser to Next.js server

`POST /api/v1/accounts/auth-requests/{id}/challenge`

Request body:

```text
challenge_type selected by server context
verification_code or two_step_password in an HTTPS POST body
```

The API route must:

- Require authenticated administrator session and ownership.
- Reject unexpected fields.
- Enforce server-side challenge type and account binding.
- Apply body-size limits and rate limits.
- Disable framework request-body logging.
- Never return the submitted challenge.

Response:

```json
{
  "success": true,
  "data": {
    "request_id": "uuid",
    "state": "AVAILABLE",
    "expires_at": "ISO-8601"
  }
}
```

### 11.2 Next.js server to Supabase

`publish_telegram_auth_challenge` receives only ciphertext and non-secret envelope metadata. It must not send plaintext to a database RPC parameter or store plaintext in RPC metadata.

`NEXT_PUBLIC_SUPABASE_*` values must never be used for server-only challenge processing. The server only uses restricted, server-side credentials and explicitly scoped RPC grants.

### 11.3 Worker to Supabase

Poll response contains challenge ID, challenge type, account binding, key ID, expires-at, and claim state. It must not contain plaintext.

Claim response contains the challenge ciphertext envelope and raw claim nonce once. It must not return the same ciphertext after a second claim.

Consume response contains only safe success or failure state.

## 12. Worker Restart and Failure Rules

On worker restart:

1. Load the authenticated worker credential and verify the worker is active.
2. Load the worker private key only from protected local storage.
3. Verify the public-key fingerprint against server registration.
4. Do not reuse plaintext challenge values from memory or logs.
5. Poll for assigned available challenges.
6. Reclaim only an unexpired claim without a submission-start marker.
7. Mark submission started before decrypting or as close as possible to the Telethon call boundary.

The worker must use a bounded, local plaintext buffer and clear it after Telethon returns or after a controlled failure timeout.

If Telegram returns a definitive rejection with no send ambiguity, transition `FAILED` or permit controlled retry according to attempt limits. If Telegram accepts but the worker crashes before server confirmation, transition or preserve `UNKNOWN`; do not blindly retry.

## 13. Attempt and Rate-Limit Rules

Server-enforced limits:

- Five-minute challenge TTL.
- Maximum three verification-code submissions per challenge.
- Maximum three 2FA-password submissions per challenge.
- Short server-side rate limit for challenge submission and polling.
- Maximum one active challenge payload per authentication request.
- Replaced or refreshed challenge revokes the older payload.

These values are proposals and require owner approval. Telegram rejection behavior must not expose whether a code or password is valid beyond safe UI feedback.

## 14. Key Rotation and Revocation

Key rotation sequence:

1. Generate a new key pair locally on the worker.
2. Register the new public key through an authenticated worker RPC.
3. Server sets the new key `PENDING` or `ROTATING`.
4. Server verifies key activation by a separate enrollment or administrator approval step because the worker credential model remains unresolved.
5. Existing challenges for the old key are revoked or expired; they are not rewrapped.
6. Publish new challenges only to the active key.
7. Revoke and destroy the old private key after no active challenge references the old key.

Key revocation sequence:

1. Mark public key revoked in Supabase.
2. Revoke all challenge payloads using that key.
3. Worker destroys or quarantines the private key.
4. Worker re-enrolls before future authentication challenges.
5. Audit key revocation without key material or ciphertext.

## 15. Proposed Security Acceptance Tests

| ID | Given | When | Then | Expected outcome |
|---|---|---|---|---|
| A-01 | Two dashboard owners and challenge C1 owned by owner A | Owner B calls dashboard/API for C1 | C1 status/ciphertext is denied | B receives no C1 ciphertext or secret metadata beyond authorization-safe status |
| A-02 | Worker W1 owns C1 and W2 is active | W2 calls claim | W2 cannot claim C1 | No ciphertext or claim nonce returned |
| A-03 | A normal dashboard role | It queries the challenge payload table | Direct read is denied | No ciphertext or plaintext is readable |
| A-04 | A challenge is submitted and published | Database inspection runs | No plaintext is present | Test secret sentinels occur in neither ciphertext nor ordinary metadata |
| A-05 | Worker or Next.js logs run with a known secret sentinel | Authentication completes or fails | Logs and telemetry are searched | Zero matches outside the test harness |
| A-06 | Challenge C1 is past server expiry | Worker, dashboard, or scheduled job acts | Claim or consume is rejected | State becomes or remains `EXPIRED`; ciphertext is cleared |
| A-07 | Challenge C1 has been consumed | A second consume or claim is attempted | Replay RPC runs | Replay is denied and ciphertext remains unavailable |
| A-08 | W1 and W2 claim C1 concurrently | Both RPC calls execute in separate transactions | Exactly one valid claim succeeds | Only one worker receives ciphertext and claim nonce |
| A-09 | Worker restarts after claim but before submission | Restart polling and claim recovery run | Lease recovery follows submission marker | No blind retry when submission started; safe reclaim otherwise |
| A-10 | W1 credential is revoked | W1 polls or claims | Registry rejects it | No challenge ciphertext is returned |
| A-11 | C1 expires in an encrypted backup | A restored backup is queried | Challenge RPC/expiry state is evaluated | No plaintext; ciphertext is unusable under key purge/expiry state |
| A-12 | Worker key K1 rotates to K2 | C1 was encrypted to K1 | Key and challenge are resolved | C1 is revoked/expired; only K2 may receive new challenge ciphertext |
| A-13 | Worker key is revoked | Worker W1 attempts to claim C1 | Key and payload checks execute | No ciphertext; pending challenges are invalidated |
| A-14 | Telegram definitively rejects a challenge | Worker consumes with safe failure code | Ciphertext and claim nonce are cleared | Request is `FAILED`; no secret remains in Supabase or logs |
| A-15 | Database direct SELECT/RPC bypass attempts run as dashboard and worker roles | Ordinary and restricted operations are attempted | RLS and RPC grants are evaluated | Direct bypass is denied; only valid restricted operations succeed |
| A-16 | Worker crashes after Telegram submission starts | Worker recovery runs | Submission marker and lease expiry are processed | Challenge becomes `UNKNOWN`; no automatic blind retry |
| A-17 | Next.js server plaintext exists briefly during encryption | Process memory is inspected in a controlled test only | References are cleared and logging checked | No plaintext remains after route completion in application variables or logs; process crash limitations are documented |

## 16. Unresolved Decisions

Before implementation, the project owner must approve:

1. Worker-public-key HPKE as the selected exchange mechanism.
2. The concrete worker credential and enrollment contract required for public-key authenticity.
3. The exact HPKE library and runtime support on Node and Python.
4. The public-key registration/activation/rotation approval flow.
5. Whether `UNKNOWN` challenge outcomes require a second human reconciliation state.
6. Exact retention and purge periods for empty challenge metadata.
7. Exact attempt limits and server rate limits.
8. Whether a 5-minute TTL applies to both verification codes and 2FA passwords.
9. Whether Next.js server encryption is acceptable residual risk or browser HPKE should be re-evaluated.

## 17. Implementation Readiness Statement

The proposed architecture resolves the architectural gap in F-04 conceptually, but it does not replace the unresolved F-05 worker identity contract or eliminate compromise of a Next.js server or worker host. It must remain Proposed until:

- Owner approval is recorded.
- Worker authentication and enrollment are specified.
- HPKE runtime compatibility is verified.
- Database and RPC contracts are approved.
- Security acceptance tests are implementable and pass in an isolated environment.
