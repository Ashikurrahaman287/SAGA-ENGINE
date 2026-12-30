# SAGA Engine Task 00.3: Worker Identity and Credential Security

**Audit date:** 2026-12-30  
**Repository:** `Ashikurrahaman287/SAGA-ENGINE`  
**Scope:** Documentation and security architecture only  
**Implementation:** Not authorized  
**Verdict:** **PASS WITH ISSUES**

## 1. Executive Summary

Task 00 finding F-05 is resolved at an architectural-documentation level by proposing a dedicated asymmetric worker identity based on Ed25519 signing keys. Supabase derives the worker identity from an authenticated public key and approved enrollment record; it does not trust a caller-only `worker_id`.

The proposed design also separates the worker's Ed25519 signing private key, X25519 HPKE encryption private key, Telegram session encryption material, Telegram API credentials, administrator credentials, and Supabase server credentials.

It prevents a static shared token and Supabase service-role credential from serving as ordinary worker authentication. Each request is signed with an exact canonical envelope containing method, canonical path, UTC timestamp, nonce, body hash, server-derived worker ID, and key ID.

The design is ready for owner review but remains dependent on confirmed worker/HPKE key activation, canonical signing interoperability, database/RPC authorization, and the independent queue and state decisions.

## 2. Documents Inspected

- `docs/04-security/TELEGRAM_AUTH_CHALLENGE_SECURITY.md`
- `docs/04-security/AUTHENTICATION_SPECIFICATION.md`
- `docs/04-security/SECURITY_POLICY.md`
- `docs/04-security/TELEGRAM_INTEGRATION.md`
- `docs/04-security/PRIVACY_AND_DATA_RETENTION.md`
- `docs/02-architecture/SYSTEM_ARCHITECTURE.md`
- `docs/02-architecture/DATA_FLOW.md`
- `docs/02-architecture/DOCKER_ARCHITECTURE.md`
- `docs/03-database-backend/API_SPECIFICATION.md`
- `docs/03-database-backend/WORKER_SPECIFICATION.md`
- `docs/03-database-backend/DATABASE_SCHEMA.md`
- `docs/03-database-backend/DATABASE_RELATIONSHIPS.md`
- `docs/decisions/ADR-004-WORKER-COMMUNICATION.md`
- `docs/decisions/ADR-005-SESSION-SECURITY.md`
- `docs/decisions/ADR-007-SECURE-TELEGRAM-AUTH-CHALLENGE-EXCHANGE.md`
- `docs/decisions/README.md`
- `AGENTS.md`
- `.github/copilot-instructions.md`
- `docs/DEVELOPMENT_STATUS.md`
- `docs/audits/TASK-00-DOCUMENTATION-AUDIT.md`
- `docs/audits/TASK-00.2-AUTH-CHALLENGE-SECURITY.md`

All mandatory paths existed at inspection time.

## 3. Options Evaluated

| Option | Summary | Verdict |
|---|---|---|
| Static shared token | One secret reused across worker operations | Rejected |
| Supabase service-role credential | Direct high-privilege backend access | Rejected |
| Individual bearer credential | Stronger scoping but bearer replay until expiry/revocation | Deferred as optional supplement |
| Asymmetric Ed25519 signing identity | Per-worker key, signed canonical requests, nonce replay protection, independent revocation | Recommended |
| Mutual TLS | Strong transport identity with certificate operational burden | Deferred |

## 4. Recommended Architecture

The worker has two separate local cryptographic identities:

1. **Ed25519 signing identity** — Authenticates worker requests and proves worker identity.
2. **X25519 HPKE encryption identity** — Receives Task 00.2 challenge ciphertext.

Enrollment is administrator-authorized and one-time:

- Server creates a 15-minute random authorization and stores only its hash.
- Worker generates both key pairs locally.
- Worker redeems authorization and signs a canonical proof with Ed25519.
- Supabase atomically consumes the authorization and registers pending keys.
- Administrator verifies Ed25519 and X25519 fingerprints.
- Administrator activates worker and keys.

Every privileged request uses Ed25519 signature verification, timestamp, 128-bit nonce, canonical method/path, body SHA-256, server-derived worker ID, and key ID.

## 5. Lifecycle

States proposed:

- `UNENROLLED`
- `ENROLLMENT_PENDING`
- `ENROLLED`
- `ACTIVE`
- `ROTATION_PENDING`
- `SUSPENDED`
- `REVOKED`
- `EXPIRED`

Illegal transitions fail closed. Supabase status is checked for every privileged RPC. Revocation invalidates signing and HPKE key use.

## 6. Credential and Key Separation

The proposal separates:

- Worker Ed25519 signing private key.
- Worker X25519 HPKE private key.
- Telegram session encryption material.
- Telegram API ID/hash.
- Administrator Supabase credentials.
- Supabase server-side credentials.

Private worker keys remain local and outside environment variables, Git, database storage, logs, and ordinary backup archives. Supabase stores public keys and lifecycle metadata only.

## 7. Task 00.2 Integration

Before challenge polling:

- Worker must authenticate with an active Ed25519 key.
- Supabase derives the worker ID and key status server-side.

Before HPKE registration:

- Supabase verifies the Ed25519 identity and active worker status.
- The X25519 public key is registered only under that identity.
- Administrator activation independently approves key use.

Before challenge claim:

- Challenge assignment is verified against the active worker and active HPKE key.
- A revoked signing or HPKE key blocks challenge ciphertext retrieval.
- Signing-key rotation does not silently rewrap or reveal challenge plaintext.

## 8. Database and API Proposal

Proposed entities:

- `telegram_workers`
- `telegram_worker_identity_keys`
- `telegram_worker_encryption_keys`
- `telegram_worker_enrollments`
- `telegram_worker_auth_events`
- `telegram_worker_request_nonces`

Proposed operations cover enrollment creation/redemption, key registration/activation, signing identity rotation, worker suspend/resume/revoke, status reads, and signed worker RPC dispatch.

No direct worker-table grants or service-role worker credential are proposed.

## 9. Security Findings

### Strengths

- Per-worker cryptographic identity.
- Server-derived worker ownership.
- Replay protection through nonce and timestamp.
- Independent signing and HPKE key lifecycles.
- Administrator fingerprint confirmation.
- Server-enforced suspend/revoke behavior.
- No public inbound endpoint.

### Residual risks

- Compromise of a worker host may expose signing and HPKE private keys.
- Compromise of the administrator account may authorize an attacker key.
- Database or application tampering can alter public-key metadata.
- Clock skew can reject or permit requests outside the tolerance window.
- A stolen active key can operate until server revocation and nonce expiry.
- In-flight Telegram operations remain subject to uncertain delivery semantics.

## 10. Security Acceptance Tests

The specification includes 22 acceptance tests covering unauthorized/expired/reused enrollment, impersonation, invalid signatures, replay, timestamp expiry, cross-worker isolation, revocation, suspension, signing-key rotation, HPKE-key rotation, public-key substitution, direct database access, service-role non-exposure, restart, host replacement, emergency revocation, challenge binding, and audit events.

Tests must use synthetic identities and never real credentials or Telegram accounts.

## 11. Files Created

- `docs/04-security/WORKER_IDENTITY_AND_CREDENTIAL_SECURITY.md`
- `docs/decisions/ADR-008-WORKER-IDENTITY-AND-CREDENTIALS.md`
- `docs/audits/TASK-00.3-WORKER-IDENTITY-SECURITY.md`

## 12. Files Updated

- `docs/03-database-backend/WORKER_SPECIFICATION.md` — proposed signed identity startup and key separation.
- `docs/03-database-backend/API_SPECIFICATION.md` — proposed signed worker RPC/authentication contracts.
- `docs/02-architecture/DATA_FLOW.md` — proposed outbound worker enrollment and signed request flow; section numbering corrected.
- `docs/decisions/README.md` — ADR-008 listed Proposed.
- `docs/DEVELOPMENT_STATUS.md` — Task 00.3 listed proposed/owner-review required.

## 13. Validation

Validation performed:

- Mandatory current document paths existed.
- Worktree was dirty only from prior documentation work and preserved unchanged.
- Markdown diagnostics passed for new and modified documents.
- Diff whitespace check passed after fixes.
- Search confirmed no old static-token, service-role, or caller-only worker-ID proposal remains in the updated worker/API sections.
- Final scope check confirmed no migration, API route, encryption implementation, worker code, package, secret, or Telegram connection was created.

## 14. Decisions Requiring Owner Approval

1. Ed25519 signing identity and separate X25519 HPKE key.
2. 15-minute enrollment TTL and single-use redemption.
3. ±30-second request timestamp tolerance.
4. 128-bit nonce and replay retention window.
5. Administrator fingerprint verification and activation.
6. Signing-key overlap duration and HPKE overlap policy.
7. Private-key recovery and host replacement policy.
8. Database state names, purge periods, and key revocation propagation.
9. Whether a short-lived bearer credential should supplement signing later.

## 15. Final Verdict

**PASS WITH ISSUES**

Task 00.3 resolves F-05 as a complete proposed architecture. Implementation must wait for owner approval and resolution of the exact cryptographic runtime, key custody, database, and replay-window contracts. No implementation was introduced.
