# SAGA Engine — Worker Identity and Credential Security

**Document:** WORKER_IDENTITY_AND_CREDENTIAL_SECURITY.md  
**Project:** SAGA Engine  
**Status:** Proposed Architecture - Not Implemented  
**Version:** 1.0  
**Decision required:** Project Administrator approval

## 1. Purpose

This document defines the proposed worker identity and credential architecture for the local SAGA Engine Python worker.

It covers:

- Administrator-authorized worker enrollment.
- Worker signing identity and request authentication.
- Separate signing and HPKE key separation.
- Restricted worker permissions.
- Credential, key, and worker lifecycle management.
- Rotation, revocation, recovery, and host replacement.
- Integration with the proposed Telegram challenge exchange.

No database migration, RPC, Next.js route, Python implementation, package installation, or cryptographic key generation is authorized by this document.

## 2. Recommended Architecture

Use an asymmetric worker identity, not a shared static token or Supabase service-role credential.

Recommended components:

1. **Ed25519 signing identity** — Worker generates a local private signing key. Supabase stores only the public key and key lifecycle metadata. The worker signs every privileged request.
2. **X25519 HPKE encryption identity** — A separate local key pair encrypts Telegram challenges using Task 00.2. The public HPKE key is registered only after the signing identity is authenticated.
3. **Enrollment authorization** — Supabase issues a short-lived, single-use, high-entropy enrollment authorization that the administrator can approve and transfer to the worker.
4. **Server-derived worker identity** — Supabase derives the worker ID from the verified signing key and enrollment record. It never trusts a caller-only worker ID.
5. **Server-side nonce replay protection** — Every signed request includes a timestamp and unique request nonce.
6. **Restricted permissions** — Worker permissions are server records or RPC grants, never unrestricted database-table access.

No reusable bearer credential is required in the recommended design. The worker signing private key is the durable worker credential. Losing or compromising it requires key revocation and re-enrollment or a rotation procedure.

## 3. Option Comparison

| Option | Security | Theft impact | Replay resistance | Enrollment | Rotation | Revocation | Supabase/Python compatibility | Operational complexity | Suitability |
|---|---|---|---|---|---|---|---|---|---|
| A: Static shared token | Low | All worker operations compromised | Replay plus forgery | Low | Shared all-worker blast radius | Shared credential revocation | Very compatible | Low | Rejected |
| B: Supabase service-role key | Inadequate | Full database access | Bearer replay until revoked | Low | Global exposure | Revocation is high impact | Supabase-compatible | Low | Rejected |
| C: Individual bearer credentials | Medium | One worker access until expiry/revocation | With nonce and expiry | Moderate | Managed credential issuance | Per-worker | Compatible | Moderate | Useful as short-lived transport credential, not selected as sole identity |
| D: Asymmetric worker signing identity | High | Signing key authorizes one worker only | Signature plus timestamp and nonce | Moderate | Public-key overlap and private-key replacement | Public-key/server identity revocation | Ed25519 maintained libraries available in Node/Python | Moderate | Recommended |
| E: Mutual TLS plus RPC credentials | High | Compromised certificate/host identity | TLS plus replay controls | High operational burden | Certificate management | Per-certificate | More certificate infrastructure | High | Deferred; over-complex for initial local worker |

## 4. Threat Model

Likelihood is qualitative for the initial single-laptop deployment.

| Threat | Likelihood | Impact | Mitigation | Residual risk |
|---|---|---|---|---|
| Unauthorized worker enrollment | Medium | Worker gains challenge, job, and account operations | Administrator-approved one-time enrollment code, signing-key proof, HPKE key separate, audit and human fingerprint check | Administrator account or setup process compromise |
| Worker impersonation | Medium | Cross-worker challenge/job access | Server derives worker ID from verified public key; Ed25519 signatures; active status check | Private signing key theft |
| Stolen bootstrap enrollment code | Medium | Unauthorized worker registration | 15-minute expiry, one-time redemption, key binding, administrator activation, fingerprint confirmation | Theft and phishing before activation |
| Stolen worker signing key | Medium | Long-lived worker impersonation | Key revocation, short key overlap, request nonce, host/file protection, re-enrollment | Access remains possible until server revocation propagates |
| Stolen environment credential | Low–Medium | Temporary request forgery if any session credential exists | No reusable bearer credential; environment holds no signing private key | Misconfiguration or process debug can expose signing key |
| Replay of authentication request | Medium | Duplicate job/challenge operation | Signed timestamp plus 128-bit nonce and server nonce ledger | Clock and nonce database availability |
| Credential theft from local disk | Medium | Signing identity or HPKE key theft | Protected Windows account, restricted Docker volume, no plaintext Git or backups, OS full-disk encryption where available | Host compromise remains powerful |
| Credential theft from Docker environment | Low–Medium | Worker secret disclosure | Private keys are files, not environment variables; read-only root with restricted volume | Container or host administrator compromise |
| Database administrator impersonation | Low | Untrusted RPC call attempt | Supabase RPC derives role and identity; public key lookup and signature verify outside RLS | Privileged database write can tamper metadata or disable controls |
| One worker accessing another worker | Medium | Cross-worker challenge/job disclosure | Server worker ID derivation, RLS, RPC ownership checks, separate key lookup | Bugs in RPC authorization or database role design |
| Revoked worker continuing requests | Medium | Unauthorized operations before revocation propagation | Active status checked on every RPC; cache-free server lookup; challenge and job invalidation | In-flight operation or cache interval |
| Identity confusion after reinstall | Medium | Old key reused or new host treated as same worker | Host replacement requires explicit re-enrollment or rotation; stable worker ID does not prove key possession | Administrator approving the wrong host fingerprint |
| Compromised Next.js server | Low–Medium | Challenge submission or public-key lookup substitution | Browser plaintext route, server key binding, worker signature and key fingerprint verification | Server can submit ciphertext but cannot steal worker private key from Supabase |
| Compromised administrator account | Low–Medium | Unauthorized enrollment or worker revocation | Supabase MFA if available, separate enrollment approval, audit, fingerprint verification | Social or account compromise |
| Public-key substitution in HPKE enrollment | Medium | Challenge ciphertext sent to attacker key | Signing-key authenticated registration, key fingerprint, separate identity key and HPKE key, activation approval | Sophisticated database or Next.js compromise |
| Worker signing-key compromise | Medium | Worker impersonation | Key rotation/revocation, in-flight nonce, server status check | Historical signed requests may be replayed only within nonce/expiry window |
| HPKE encryption-key compromise | Medium | Pending challenge ciphertext decryption | Separate key, revocation, challenge key rotation, short TTL | Live plaintext after challenge decryption remains exposed |
| Credential rotation failure | Medium | Old or new key mismatch | Explicit key states, overlap window, no silent fallback, owner-visible status | Operator interruption or lost host |
| Clock skew | Medium | Valid requests rejected or replay window drift | Server-authoritative UTC, ±30 second tolerance, short key/replay window, server timestamp audit | Large clock drift or tampering |
| Worker restart/interrupted authentication | Medium | Missed work or duplicate claim | Private keys persisted safely, signed startup authentication, challenge lease recovery | Crash during key or challenge state transition |

## 5. Worker Lifecycle

### States

| State | Entry condition | Permitted operations | Responsible actor |
|---|---|---|---|
| `UNENROLLED` | No worker record or never enrolled | None | System |
| `ENROLLMENT_PENDING` | Administrator creates authorization and worker redeemed identity key | Redeem/complete only; no operational RPC | Administrator and worker |
| `ENROLLED` | Identity key registered and fingerprint awaiting activation | Enrollment status, key activation, no jobs/challenges | Administrator |
| `ACTIVE` | Administrator activates worker | Heartbeat, polling, challenge and job RPCs according to permissions | Administrator/system |
| `ROTATION_PENDING` | Active worker registers a new signing or HPKE key | Limited rotate/confirm and existing operation only | Worker and administrator |
| `SUSPENDED` | Administrator or server detects failure/security issue | No new claims; safe status and recovery RPC only | Administrator/system |
| `REVOKED` | Administrator explicit revocation or security rule | No privileged RPC; may stop safely | Administrator/system |
| `EXPIRED` | Enrollment authorization or credential lifetime expires | No worker operations; re-enrollment or rotation required | System |

Additional state `UNKNOWN_HOST` may be used internally when a host identity is unverified, but it must fail closed and expose no privileged operations.

### Legal transitions

| From | To | Trigger | Required authentication |
|---|---|---|---|
| `UNENROLLED` | `ENROLLMENT_PENDING` | Administrator creates authorization | Authenticated administrator |
| `ENROLLMENT_PENDING` | `ENROLLED` | Worker redeems with key proof and public keys | Enrollment code plus valid Ed25519 proof |
| `ENROLLED` | `ACTIVE` | Administrator confirms worker fingerprint and activates | Authenticated administrator |
| `ACTIVE` | `ROTATION_PENDING` | Worker registers a new key | Existing active signing key; optional administrator approval for signing-key replacement |
| `ROTATION_PENDING` | `ACTIVE` | New key verified and overlap complete | Existing and/or new key according to owner policy |
| `ACTIVE` | `SUSPENDED` | Security alert or operational restriction | Authenticated administrator or server policy |
| `SUSPENDED` | `ACTIVE` | Administrator explicitly resumes after review | Authenticated administrator |
| `SUSPENDED` | `REVOKED` | Security incident or lost worker | Authenticated administrator |
| `ACTIVE` or `ENROLLED` | `REVOKED` | Administrator revokes worker | Authenticated administrator |
| `ENROLLMENT_PENDING` | `EXPIRED` | Enrollment deadline passes | Server time |
| `ROTATION_PENDING` | `REVOKED` | Rotation abandoned or security concern | Authenticated administrator |

Illegal transitions include:

- `UNENROLLED -> ACTIVE`.
- `ENROLLMENT_PENDING -> ACTIVE` without fingerprint activation.
- `REVOKED -> ACTIVE` without an explicit re-enrollment/registration procedure.
- `REVOKED -> ROTATION_PENDING`.
- `SUSPENDED -> ACTIVE` by worker-only request.
- Use of an inactive signing or HPKE key in challenge/job operations.

Database transitions and every worker operation must fail closed.

## 6. Enrollment and Trust Establishment

### 6.1 Administrator authorization

The administrator opens a protected setup operation and creates an enrollment authorization containing:

- Random high-entropy enrollment secret.
- Server-generated authorization ID.
- Owner/administrator binding.
- Server expiry, recommended 15 minutes.
- Maximum redemption count of one.
- Optional intended host label.
- No worker secret or private key.

The server stores only a cryptographic hash of the enrollment secret. The secret is displayed once to the administrator and delivered by an approved secure local process. It must never be placed in Supabase ordinary request parameters or logs.

### 6.2 Worker key generation

The worker generates locally:

- Ed25519 signing private/public key pair.
- X25519 HPKE private/public key pair.
- Separate local key identifiers and fingerprints.

The worker must not use shared or generated development keys in production.

### 6.3 Enrollment redemption

The worker calls the redemption operation and sends:

- Enrollment authorization ID.
- Enrollment secret.
- Ed25519 public key and fingerprint.
- X25519 public key and fingerprint.
- Host identity label and worker software version, treated as metadata not proof.
- Signed proof using the Ed25519 private key over canonical enrollment fields.

Supabase:

1. Validates the administrator authorization and expiry.
2. Verifies the hash before any key registration.
3. Atomically consumes the authorization.
4. Creates or binds a worker record.
5. Inserts an Ed25519 key in `PENDING` state.
6. Inserts an X25519 key in `PENDING` state.
7. Records the key fingerprints and audit event.
8. Returns safe enrollment status without signing or private key material.

The worker record becomes `ENROLLMENT_PENDING`, then `ENROLLED` after redemption.

### 6.4 Administrator fingerprint verification

The dashboard displays:

- Worker name or intended host label.
- Ed25519 fingerprint.
- X25519 fingerprint.
- Registration time.
- Software version.

The administrator compares the Ed25519 fingerprint out-of-band with the worker-controlled output. A mismatch cancels enrollment and revokes pending keys.

Only after confirmation does the administrator activate the worker. At activation:

- Ed25519 key becomes `ACTIVE`.
- HPKE key becomes `ACTIVE` only under the separate Task 00.2 activation order.
- Worker status becomes `ACTIVE`.
- No active challenge is trusted to the HPKE key before signing identity activation is verified.

### 6.5 Interrupted or duplicate redemption

- A partial redemption is left `ENROLLMENT_PENDING` until expiry or administrator cancellation.
- Reuse of an already-consumed authorization is denied.
- A second worker public key cannot be attached to an authorization after redemption.
- An interrupted worker can retry only with the same authorization and public-key fingerprint until server expiration.
- All mismatches revoke pending enrollment keys and require a new authorization.

## 7. Request Authentication Contract

Every privileged worker-to-Supabase request is authenticated by the active Ed25519 signing key. No caller-only worker ID or bearer credential is sufficient.

### 7.1 Canonical signature format

The signature is Ed25519 over this exact byte sequence:

```text
SAGA-WORKER-REQUEST-V1
{METHOD}
{CANONICAL_PATH}
{TIMESTAMP_SECONDS}
{REQUEST_NONCE}
{BODY_SHA256_HEX}
{WORKER_ID}
{KEY_ID}
```

Rules:

- Lines are separated by ASCII LF (`0x0A`), with no trailing LF.
- `METHOD` is uppercase ASCII.
- `CANONICAL_PATH` is a percent-encoded, URI-query-free path beginning with `/`; query parameters are prohibited or separately canonicalized by a future named version.
- `TIMESTAMP_SECONDS` is a decimal Unix timestamp in UTC; no leading plus or fraction.
- `REQUEST_NONCE` is a lowercase base64url 128-bit random nonce with no padding.
- `BODY_SHA256_HEX` is lowercase SHA-256 hex of the exact request bytes.
- `WORKER_ID` is the server-issued UUID canonical lowercase string.
- `KEY_ID` is the server-issued UUID canonical lowercase string.
- Ed25519 signature is lowercase base64url 64-byte signature with no padding.

Required HTTP headers:

```text
X-SAGA-Worker-ID: <worker UUID>
X-SAGA-Key-ID: <key UUID>
X-SAGA-Timestamp: <unix seconds>
X-SAGA-Request-Nonce: <base64url nonce>
X-SAGA-Signature: <base64url Ed25519 signature>
Content-Type: application/json when a body exists
```

The server verifies body hash and header values exactly match the canonical message fields.

Implementation libraries:

- Node.js: an established Ed25519 implementation with the public-key verification API and strict base64url decoding.
- Python: an established audited Ed25519 library or maintained cryptography package; no custom elliptic-curve implementation.
- Both implementations must enforce canonical UTF-8, lowercase UUID/hex/base64url, exact bytes, and no newline normalization.

### 7.2 Server verification sequence

The restricted RPC or server endpoint:

1. Reject missing or malformed identity headers.
2. Parse server UTC timestamp.
3. Reject timestamps older or newer than ±30 seconds.
4. Validate nonce format and length.
5. Reject duplicate nonce combinations server-side.
6. Lookup key ID and server-derived worker ID.
7. Confirm key state `ACTIVE`, worker state `ACTIVE`, key not expired/revoked.
8. Verify public key and signature using Ed25519.
9. Verify body SHA-256 and canonical path/method.
10. Begin transaction and atomically record the nonce before executing privileged logic.
11. Execute least-privilege RPC logic.
12. Return safe response and audit outcome.

Nonce reuse is recorded with a unique `(worker_key_id, nonce)` constraint and short retention matching timestamp and replay windows. A valid signature for a duplicate nonce is rejected even if the body differs.

## 8. Replay and Failure Handling

Replay response:

- Invalid signature: `WORKER_SIGNATURE_INVALID`.
- Unknown key: `WORKER_KEY_UNKNOWN`.
- Suspended/revoked/expired worker: `WORKER_NOT_OPERATIONAL`.
- Timestamp outside tolerance: `WORKER_REQUEST_EXPIRED`.
- Duplicate nonce: `WORKER_REQUEST_REPLAYED`.
- Malformed canonical request: `WORKER_REQUEST_INVALID`.

No error response reveals a signature key, private key, nonce content, or server secret.

If Supabase is unavailable:

- Worker does not create direct database fallback identities.
- Heartbeat and privileged operations stop or use bounded exponential backoff.
- Pending challenge and job claims remain server-authoritative.
- No plaintext Telegram challenge is retained across process restart.

## 9. Credential and Key Separation

| Asset | Purpose | Generation | Storage | Access | Rotation | Revocation | Backup/recovery | Destruction |
|---|---|---|---|---|---|---|---|---|
| Ed25519 signing private key | Authenticate worker requests | Worker locally | Protected persistent key volume; no environment variables | Worker process/runtime user | 2-key overlap or re-enrollment | Mark key revoked/server rejects signatures | Protected recovery copy optionally encrypted; never in session backup | Secure key deletion/quarantine |
| Ed25519 public key | Verify worker signatures | From private key | Supabase key table and worker metadata | Enrollment/admin/limited RPC | Register new key | Revoke old key | Public, no secret backup | Delete only after audit/retention |
| X25519 HPKE private key | Decrypt Telegram challenges | Worker locally | Separate protected key volume | Worker process only | New key/pending challenge revoke | Revoke and destroy | No plaintext backup; separate recovery policy | Quarantine/delete key |
| X25519 HPKE public key | Receive challenge ciphertext | From private key | Supabase key table | Authenticated worker registration and server | Register new key | Revoke old key | Public only | Delete after challenge references purge |
| Telegram session encryption key | Protect local Telegram session | Worker locally | Separate protected key storage | Worker process only | ADR-005 process | Disconnect/revoke account | Protected encrypted recovery | Quarantine/delete through account recovery |
| Telegram API ID/hash | Telegram application credentials | Telegram developer portal | Worker protected runtime config | Worker process only | If exposed or credential change | Revoke/replace externally | Encrypted configuration backup | Remove from runtime/config safely |
| Administrator Supabase credentials | Administrator dashboard access | Supabase Auth | Browser secure session or server secure session | Administrator/Next.js server | Supabase session rotation | Logout/revoke session | Supabase account recovery | Browser session invalidation |
| Supabase server credentials | Server-side privileged RPC | Supabase environment setup | Vercel server secret or server key vault | Next.js server only | Platform/admin rotation | Platform revoke | Platform secret recovery | Platform secret revocation |

Signing private keys and HPKE private keys must never be combined in one file or environment variable. Telegram session, API, and Supabase credentials are separate assets.

## 10. Signing and HPKE Key Rotation

### Planned Ed25519 signing rotation

1. Existing key remains `ACTIVE`.
2. Worker generates a new Ed25519 key locally.
3. Worker signs a rotation request with both new public-key proof and existing active key.
4. Server inserts new key as `ROTATION_PENDING`.
5. Server or administrator confirms fingerprint.
6. Server allows existing key and new key in a short overlap window.
7. Existing key expires/revokes after the overlap.
8. Worker removes or quarantines old signing private key.
9. Audit key activation and revocation events.

The overlap window is proposed as 10 minutes for the initial design. Owner approval is required.

### Emergency signing revocation

- Administrator sets worker `REVOKED` or key `REVOKED`.
- Server rejects signatures from that key on every RPC.
- Pending challenge and job claims are invalidated or reassigned according to job policy.
- Worker is directed to stop privileged processing.
- Re-enrollment requires a new identity or explicit approved key replacement.

A local file deletion does not revoke server trust.

### HPKE key rotation

- Generate new X25519 key locally.
- Register through an active Ed25519 signing key.
- Keep the new key `PENDING` until administrator/activation validation.
- Revoke old-key pending challenge ciphertext; do not rewrap it.
- Activate new key.
- Revocation of the signing key also prevents key registration and challenge access until re-enrollment.

Pending challenge rows are invalidated or expire if their key is revoked. No blind challenge rewrap or plaintext copy is permitted.

### Lost worker or host replacement

- Administrator revokes active signing key and HPKE key.
- Worker record becomes `REVOKED` or a separate replacement enrollment begins.
- No old key is implicitly inherited by a new host.
- New Ed25519 and X25519 keys are generated.
- A new fingerprint is manually confirmed.
- Telegram sessions are recovered only through approved ADR-005 procedures.

### Worker reinstall

Reinstallation must not automatically preserve private key files. The administrator may restore from a protected recovery copy or revoke/re-enroll. Restoring private keys requires the old key fingerprint and audit approval.

## 11. Database Proposal

### 11.1 `telegram_workers`

| Field | Type | Constraint |
|---|---|---|
| `id` | UUID | Primary key |
| `owner_id` | UUID | Not null, foreign key to profiles |
| `display_name` | TEXT | Not null, masked/limited |
| `host_label` | TEXT nullable | Operator metadata only |
| `status` | TEXT | Lifecycle enum |
| `active_signing_key_id` | UUID nullable | Foreign key |
| `active_encryption_key_id` | UUID nullable | Foreign key |
| `created_at` | TIMESTAMPTZ | Not null |
| `updated_at` | TIMESTAMPTZ | Not null |
| `suspended_at` | TIMESTAMPTZ nullable | Suspension time |
| `revoked_at` | TIMESTAMPTZ nullable | Revocation time |

Unique constraints bind worker status and owner scope.

### 11.2 `telegram_worker_identity_keys`

| Field | Type | Constraint |
|---|---|---|
| `id` | UUID | Primary key |
| `worker_id` | UUID | Foreign key |
| `public_key` | BYTEA | Ed25519 public key only |
| `fingerprint` | BYTEA | SHA-256 or approved 32-byte fingerprint |
| `algorithm` | TEXT | `ED25519` |
| `status` | TEXT | PENDING, ACTIVE, ROTATION_PENDING, REVOKED |
| `registered_at` | TIMESTAMPTZ | Not null |
| `activated_at` | TIMESTAMPTZ nullable | Activation time |
| `expires_at` | TIMESTAMPTZ nullable | Overlap expiry |
| `revoked_at` | TIMESTAMPTZ nullable | Revocation time |

Unique constraint: `(worker_id, fingerprint)`.

### 11.3 `telegram_worker_encryption_keys`

| Field | Type | Constraint |
|---|---|---|
| `id` | UUID | Primary key |
| `worker_id` | UUID | Foreign key |
| `identity_key_id` | UUID | Active signing key used to register it |
| `public_key` | BYTEA | X25519 public key only |
| `fingerprint` | BYTEA | Public-key fingerprint |
| `algorithm` | TEXT | `X25519-HKDF-SHA256-CHACHA20-POLY1305` |
| `status` | TEXT | PENDING, ACTIVE, ROTATION_PENDING, REVOKED |
| `registered_at` | TIMESTAMPTZ | Not null |
| `activated_at` | TIMESTAMPTZ nullable | Activation time |
| `expires_at` | TIMESTAMPTZ nullable | Optional expiry |
| `revoked_at` | TIMESTAMPTZ nullable | Revocation time |

No private key columns are allowed.

### 11.4 `telegram_worker_enrollments`

| Field | Type | Constraint |
|---|---|---|
| `id` | UUID | Primary key |
| `owner_id` | UUID | Administrator foreign key |
| `authorization_secret_hash` | BYTEA | Hash only |
| `worker_id` | UUID nullable | Assigned after redemption |
| `status` | TEXT | PENDING, REDEEMED, EXPIRED, CANCELLED |
| `single_use` | BOOLEAN | Always true |
| `redeemed_identity_key_id` | UUID nullable | Registered identity key |
| `expires_at` | TIMESTAMPTZ | 15-minute proposed default |
| `redeemed_at` | TIMESTAMPTZ nullable | Redemption time |
| `cancelled_at` | TIMESTAMPTZ nullable | Cancellation time |
| `created_at` | TIMESTAMPTZ | Not null |

Unique or transactional enforcement prevents reuse. Authorization secret plaintext is not stored.

### 11.5 `telegram_worker_auth_events`

| Field | Type | Constraint |
|---|---|---|
| `id` | UUID | Primary key |
| `worker_id` | UUID nullable | Server-derived where possible |
| `identity_key_id` | UUID nullable | Key used or attempted |
| `event_type` | TEXT | Safe event classification |
| `request_nonce_hash` | BYTEA nullable | Replay/audit digest only |
| `safe_error_code` | TEXT nullable | No secret/error body |
| `actor_role` | TEXT | administrator, worker, system |
| `created_at` | TIMESTAMPTZ | Not null |

No signature, private key, authorization secret, request body, challenge value, or Telegram response is stored.

### 11.6 `telegram_worker_request_nonces`

| Field | Type | Constraint |
|---|---|---|
| `identity_key_id` | UUID | Composite primary key component |
| `nonce_hash` | BYTEA | Composite primary key component |
| `request_timestamp` | TIMESTAMPTZ | Server timestamp |
| `first_seen_at` | TIMESTAMPTZ | Not null |
| `expires_at` | TIMESTAMPTZ | Replay window expiry |

Unique `(identity_key_id, nonce_hash)`. Cleanup removes expired rows.

## 12. Proposed RPC and API Operations

| Operation | Caller | Purpose | Authorization |
|---|---|---|---|
| `create_worker_enrollment_authorization` | Next.js server/administrator | Create 15-minute single-use authorization | Administrator only |
| `cancel_worker_enrollment_authorization` | Next.js server/administrator | Cancel pending authorization | Administrator only |
| `redeem_worker_enrollment_authorization` | Worker | Register pending signing and HPKE public keys with proof | Enrollment secret plus signed canonical proof |
| `activate_worker_enrollment` | Administrator | Confirm fingerprints and activate worker | Administrator only |
| `register_worker_identity_key` | Active worker | Register pending rotation signing key | Existing active signing signature |
| `activate_worker_identity_key` | Administrator/server | Activate confirmed signing key/overlap | Administrator approval or separate policy RPC |
| `register_worker_encryption_key` | Active worker | Register pending HPKE public key | Active signing signature and separate identity verification |
| `activate_worker_encryption_key` | Administrator/server | Activate challenge decryption public key | Administrator or restricted enrollment RPC |
| `rotate_worker_credentials` | Active worker/administrator | Start lifecycle rotation | Existing key plus administrator policy |
| `suspend_worker` | Administrator/system | Suspend operations | Administrator only |
| `resume_worker` | Administrator | Resume after security review | Administrator only |
| `revoke_worker` | Administrator/system | Revoke signing and HPKE keys and challenge/job access | Administrator only |
| `worker_status` | Authenticated worker | Read safe status | Signed worker request only |
| `signed_worker_rpc_dispatch` | Worker | Generic server verification wrapper | Signature, nonce, timestamp, key status |

No RPC accepts caller-only `worker_id` as proof. All worker operations derive identity from the verified signing key and key record.

## 13. RLS and Supabase Security

Administrator permissions:

- Create/cancel enrollment authorizations.
- Activate/revoke/suspend workers.
- View safe worker key fingerprints and audit events.
- No worker private keys exist in Supabase.

Worker permissions:

- Redeem own enrollment through a restricted RPC.
- Authenticate signed requests.
- Register own pending keys.
- Read assigned challenge/job metadata.
- Claim challenge/job only through RPC.
- Report owned execution and heartbeat results.

Anonymous permissions:

- No direct worker table access.
- No enrollment redemption endpoint that bypasses RPC validation.

Direct database access:

- Normal dashboard and worker roles receive no direct worker private or challenge ciphertext table access except narrowly defined public safe views.
- No worker role receives `SECURITY DEFINER` execution outside its required RPC grant set.

SECURITY DEFINER RPCs:

- Set `search_path` to an explicitly controlled schema.
- Fully qualify tables/functions.
- Revoke default execute permissions from public and grant only to intended roles.
- Verify caller role and Supabase Auth identity before any privileged operation.
- Derive worker identity and key status on the server.
- Never accept caller-only worker ID as identity proof.

RLS is an additional boundary. It does not authenticate worker signatures. Signature verification must occur before worker RPC privilege is granted.

## 14. Operational Security

### Windows and Docker storage

- Protect signing and HPKE private-key directories with Windows account permissions and Docker bind/volume restrictions.
- Run the worker as a non-root runtime user inside the container.
- Keep private keys outside image layers and environment variables.
- Use a read-only root filesystem where practical.
- Mount only required persistent key and session directories.
- Do not mount the Docker socket.
- Do not publish inbound ports.

### Logging

- Never log signatures, private keys, authorization secrets, challenge values, public-key private material, request bodies, or Telegram responses.
- Allowed log fields: server request ID, worker ID, key ID, nonce hash, safe status, timestamp, and route classification.
- Redact exceptions and telemetry payloads.

### Backup and restore

- Key backup requires an explicit owner-approved recovery copy.
- Public-key records are backed up with database backups.
- Private key recovery must require the administrator and a restored host fingerprint check.
- Session encryption and signing/HPKE keys are separately restorable.

### Restart and offline behavior

- On restart, verify key files and active server status before processing.
- If server status is unavailable, worker performs no privileged challenge or job operations.
- Pending challenge leases and job leases remain server-authoritative.
- Reauthenticate by signature on startup and before claiming work.

### Clock and emergency stop

- Use UTC server time and periodic host clock synchronization.
- Reject outside ±30 seconds.
- If emergency stop is active, the worker receives no new challenge/job claims and must stop normal processing.
- Revocation, suspend, and emergency stop state are server-side authoritative and checked on each privileged RPC.

## 15. Task 00.2 Integration

The worker authenticates and verifies its signing key before polling any challenge or job.

At challenge-key registration:

- Server first verifies the active Ed25519 signing key and worker state.
- Only that authenticated worker may register or rotate its X25519 public HPKE key.
- HPKE key activation is separate from signing identity activation.
- Challenge ciphertext may be published only to an active HPKE key assigned to the active worker.

Before challenge claim:

- Worker signing request is timestamped and signed.
- Server verifies the active worker and nonce.
- Challenge RPC derives worker ID from the signing key.
- Challenge assigned to another worker cannot be claimed.

During worker or key revocation:

- Server invalidates active signing and HPKE keys.
- Pending challenge payloads using the revoked HPKE key are cleared or invalidated.
- No blind challenge retry occurs.
- New challenge encryption requires re-enrollment or activation of a new worker key set.

During signing-key rotation:

- HPKE key remains unchanged if Task 00.2 policy permits.
- The worker must still prove HPKE key ownership and identity binding with the new signing key.
- Existing challenge ciphertext remains valid only while the worker's HPKE key remains active.

## 16. Security Acceptance Tests

| ID | Given | When | Then | Expected outcome |
|---|---|---|---|---|
| AT-01 | No worker exists | Unauthorized enrollment redemption occurs | Public key registration denied | `ENROLLMENT_NOT_FOUND` and no worker/keys created |
| AT-02 | Enrollment expires | Worker redeems expired authorization | RPC rejects | Authorization remains unusable and expires |
| AT-03 | Enrollment is redeemed once | Redeemer uses it again | RPC rejects | One worker/key pair only; no duplicate redemption |
| AT-04 | Enrollment key proof is invalid | Worker submits wrong signature | RPC rejects | No pending keys or worker activation |
| AT-05 | Worker W1 key is active | W2 presents W1 key ID/signature | Server verification fails | No worker operation or key access |
| AT-06 | Worker signs a valid request | Signature bytes are modified | Server rejects | `WORKER_SIGNATURE_INVALID` |
| AT-07 | Signed request nonce N is used once | Same N is reused | Server rejects replay | `WORKER_REQUEST_REPLAYED` |
| AT-08 | Timestamp is 31 seconds old | Worker submits valid signature | Server rejects | `WORKER_REQUEST_EXPIRED` |
| AT-09 | W1 and W2 are active | W2 requests W1 challenge/job | Ownership RPC denies | No cross-worker data |
| AT-10 | W1 signing key is revoked | W1 sends signed request | Worker status rejects | `WORKER_NOT_OPERATIONAL` |
| AT-11 | W1 is suspended | W1 polls or claims | Worker RPC denies new work | No challenge/job claims |
| AT-12 | Signing key K1 rotates | W1 signs with K1 and K2 during overlap | Server accepts only policy-valid keys | K1 expires after overlap; K2 becomes active |
| AT-13 | HPKE key K1 rotates to K2 | Pending C1 is published to K1 | K1 challenge is invalidated | C1 fails and K2 receives only new challenges |
| AT-14 | Unauthenticated worker registers HPKE key | No valid signing signature | RPC denies | No HPKE key or challenge binding |
| AT-15 | Attacker substitutes X25519 public key | Administrator sees mismatch fingerprint | Activation denied | No challenge ciphertext uses attacker key |
| AT-16 | Dashboard role tries direct worker key table access | Direct SELECT is attempted | RLS/direct grant denies | No key/private or challenge metadata exposure |
| AT-17 | Service-role key is in worker config | Worker startup receives it | Secret scan and allowlist reject | Worker must not use service-role for ordinary operations |
| AT-18 | Worker restarts with active keys | Signed startup/status request occurs | Server confirms active key and worker state | Worker resumes only approved polling |
| AT-19 | Worker host is replaced | New host presents old host label and new key | Administrator manual fingerprint activation required | Old worker remains revoked until explicit replacement |
| AT-20 | Emergency revocation occurs | Signed challenge/job request follows | Server rejects all privileged RPC calls | Worker cannot claim work; challenge/job states invalidate |
| AT-21 | Administrator starts an auth challenge | Worker HPKE key is registered under another signing identity | Server binding RPC denies | Ciphertext not published |
| AT-22 | A worker audits heartbeat and auth events | System creates auth event | No secret fields appear | Audit has IDs, safe codes, timestamp, and nonce hash only |

## 17. Owner Decisions Required

Before implementation:

1. Approve Ed25519 request signing plus separate X25519 HPKE key.
2. Approve the ±30-second timestamp and 128-bit nonce replay window.
3. Approve 15-minute enrollment authorization TTL and one-time redemption.
4. Approve administrator fingerprint verification for signing and HPKE keys.
5. Approve 10-minute signing-key overlap and its exact reactivation policy.
6. Approve whether the HPKE key can rotate independently of the signing key.
7. Approve private-key recovery file/volume policy and key backup owner.
8. Approve a minimal short-lived server-issued bearer credential if signed RPC overhead becomes operationally unsuitable later.
9. Approve the exact database state names and purge periods.
10. Approve whether future host replacement is re-enrollment or credential-preserving key restoration.

## 18. Implementation Readiness Statement

This architecture resolves F-05 as a proposed design, but it remains unimplemented and owner-approved. The worker signing key is distinct from the HPKE key and other credentials. Supabase must never receive private keys or depend on RLS alone.

Implementation must wait for owner approval and resolution of the independent queue and state decisions.
