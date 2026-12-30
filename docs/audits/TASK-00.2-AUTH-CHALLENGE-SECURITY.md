# SAGA Engine Task 00.2: Secure Telegram Authentication Challenge Architecture

**Audit date:** 2026-12-30  
**Repository:** `Ashikurrahaman287/SAGA-ENGINE`  
**Scope:** Documentation and security architecture only  
**Implementation:** Not authorized  
**Verdict:** **PASS WITH ISSUES**

## 1. Executive Summary

Task 00 finding F-04 is resolved at an architectural-documentation level by proposing a worker-public-key encrypted challenge exchange. The proposal keeps plaintext verification codes and 2FA passwords out of Supabase ordinary records, uses atomic challenge state and claims, and preserves outbound-only worker communication.

The recommended construction is HPKE with X25519 key agreement and ChaCha20-Poly1305 authenticated encryption. The Next.js server performs encryption after validating an administrator's challenge submission. Supabase stores ciphertext and metadata. The local worker retrieves an assigned challenge through a restricted RPC, claims it atomically, decrypts locally, submits it to Telegram, and reports a safe result.

The design is not implementable without resolving the independent worker identity and enrollment mechanism from F-05. It also retains residual risk from a compromised Next.js server or worker host and does not guarantee exactly-once Telegram challenge submission after an interruption.

## 2. Files Inspected

Mandatory architecture and security sources inspected:

- `docs/04-security/AUTHENTICATION_SPECIFICATION.md`
- `docs/04-security/SECURITY_POLICY.md`
- `docs/04-security/TELEGRAM_INTEGRATION.md`
- `docs/04-security/PRIVACY_AND_DATA_RETENTION.md`
- `docs/02-architecture/SYSTEM_ARCHITECTURE.md`
- `docs/02-architecture/DATA_FLOW.md`
- `docs/02-architecture/DOCKER_ARCHITECTURE.md`
- `docs/03-database-backend/DATABASE_SCHEMA.md`
- `docs/03-database-backend/API_SPECIFICATION.md`
- `docs/03-database-backend/WORKER_SPECIFICATION.md`
- `docs/03-database-backend/DATABASE_RELATIONSHIPS.md`
- `docs/decisions/ADR-003-TELEGRAM-MTPROTO.md`
- `docs/decisions/ADR-004-WORKER-COMMUNICATION.md`
- `docs/decisions/ADR-005-SESSION-SECURITY.md`
- `AGENTS.md`
- `.github/copilot-instructions.md`
- `docs/DEVELOPMENT_STATUS.md`
- `docs/audits/TASK-00-DOCUMENTATION-AUDIT.md`
- `docs/audits/TASK-00.1-STRUCTURE-NORMALIZATION.md`

## 3. Threat Model Findings

The complete threat table is in `docs/04-security/TELEGRAM_AUTH_CHALLENGE_SECURITY.md`, including cross-owner access, database administrator access, database backups, worker impersonation, replay, expired challenge use, concurrent claim, interception, Next.js compromise, worker compromise, logs, crashes, restart, worker disconnection, key compromise, and key rotation.

Key conclusions:

- Encryption protects challenge ciphertext from database-only and backup-only access, but it does not protect plaintext entered in the browser or server.
- Worker public-key encryption limits ciphertext access to the worker private-key holder.
- A database administrator can observe metadata and can potentially tamper with ciphertext or public keys, although not normally decrypt plaintext.
- A compromised Next.js server remains an important residual risk because it receives plaintext before encryption.
- A compromised local worker host remains an important residual risk because it receives plaintext and stores the private key.
- Exactly-once Telegram submission is not assumed.
- Expiry and logical ciphertext deletion do not guarantee physical deletion from backups or storage media.

## 4. Options Comparison

| Option | Strength | Limitation | Verdict |
|---|---|---|---|
| A: Plaintext challenge storage | Simple | Exposes secrets to SQL, backups, logs, exports, and privileged roles | Rejected |
| B: Next.js/server encryption | Avoids plaintext database columns | Server owns decryption authority and can be compromised | Rejected as end-to-end solution |
| C: Worker-public-key encryption | Keeps plaintext out of Supabase and binds ciphertext to worker | Requires worker identity, key enrollment, key custody, and runtime compatibility | Recommended |
| D: Browser HPKE or direct alternative | Could reduce Next.js plaintext exposure | Browser/XSS/key-distribution/compatibility risk; no requirement for a public inbound endpoint | Deferred |

## 5. Recommended Architecture

Use worker-public-key HPKE encryption:

- Suite: X25519-HKDF-SHA256 key agreement, HKDF-SHA256, and ChaCha20-Poly1305.
- HPKE `info` and `aad` bind ciphertext to challenge ID, owner, account, worker, key ID, challenge type, and domain.
- The Next.js server validates and encrypts but does not decrypt challenge secrets.
- Supabase stores ciphertext and metadata only.
- The worker claims one challenge atomically through a restricted RPC.
- Claim nonce and lease state prevent ordinary replay and cross-worker claim.
- Challenge plaintext is cleared from worker and server processing paths after use.

The proposed architecture does not depend on Supabase Realtime and does not expose a public worker endpoint.

## 6. Key Management Findings

Required key-management controls:

- Worker generates a local challenge-encryption X25519 private key.
- Public key is registered by an authenticated worker RPC.
- Supabase derives worker identity from verified credentials rather than trusting a caller-provided ID.
- Key ID, SHA-256 fingerprint, status, activation, expiry, and revocation are stored.
- Private key never enters Supabase or application logs.
- Key rotation revokes old-key challenges and activates a new key only through an approved enrollment process.
- Key revocation invalidates pending ciphertext and requires worker re-enrollment.
- Encryption keys and Telegram session keys remain independent.

The key-management design depends on the unresolved F-05 worker authentication mechanism. It must not be implemented with an arbitrary static worker ID or shared administrator credential.

## 7. Challenge Lifecycle

The lifecycle defines:

- `CREATED`
- `ENCRYPTED`
- `AVAILABLE`
- `CLAIMED`
- `CONSUMED`
- `FAILED`
- `UNKNOWN`
- `EXPIRED`
- `REVOKED`

Legal transitions and triggers are transactionally specified in the security document. Atomic claim uses a PostgreSQL row lock or equivalent and server-derived worker identity. A normal dashboard SELECT plus UPDATE is explicitly rejected.

Interrupted claims are handled through claim leases and a submission-start marker:

- Before a submission-start marker, a bounded same-worker recovery may return a claim to `AVAILABLE`.
- After a submission-start marker, an interruption becomes `UNKNOWN` rather than an automatic blind retry.
- `UNKNOWN` requires explicit reconciliation.

## 8. TTL and Cleanup

The proposed initial TTL is five minutes for both verification-code and 2FA-password challenges.

Rules:

- Supabase server time is authoritative.
- Expired claims cannot be consumed.
- Successful consumption clears ciphertext and claim capability.
- Failed, revoked, or expired challenges clear ciphertext.
- Account disconnect revokes pending account challenges.
- Scheduled cleanup purges expired ciphertext and empty payload records.
- Database backup retention can retain ciphertext and metadata; it cannot guarantee physical removal.

Logical deletion clears database ciphertext and claim fields. Cryptographic erasure occurs when the worker private key is revoked or destroyed. Physical deletion is a storage-provider guarantee, not an application claim.

## 9. Proposed Database and API Contracts

The proposed data model includes:

- Existing `telegram_auth_requests` metadata with owner, account, worker, challenge type, status, expiry, attempts, and timestamps.
- `telegram_auth_challenge_payloads` for ciphertext, key ID, claim nonce hash, claim lease, submission marker, and cleanup timestamps.
- `telegram_worker_encryption_keys` for worker public key, fingerprint, lifecycle, and revocation metadata.

Proposed operations include challenge creation, key registration, key activation/revocation, ciphertext publication, challenge polling, atomic claim, submission-start marking, consume/fail, expiry, and revocation.

The normal dashboard role receives no direct ciphertext read. The worker role receives ciphertext only for an assigned challenge after a valid atomic claim. The Next.js server is a restricted encryption boundary, not a database plaintext store.

No migration or RPC was created.

## 10. Security Acceptance Tests

The security specification defines 17 test cases covering:

- Cross-owner challenge access.
- Cross-worker challenge access.
- Dashboard ciphertext access.
- Plaintext database and log inspection.
- Expiry and replay.
- Concurrent claims.
- Worker restart.
- Worker credential revocation.
- Expired backup content.
- Key rotation and revocation.
- Failed authentication cleanup.
- Direct SQL/RPC bypass attempts.
- Unknown submission outcomes.
- Next.js server plaintext cleanup.

Tests must be implemented only in a later isolated task and must use secret sentinels rather than real verification codes or passwords.

## 11. Documentation Created or Updated

### Created

- `docs/04-security/TELEGRAM_AUTH_CHALLENGE_SECURITY.md`
- `docs/audits/TASK-00.2-AUTH-CHALLENGE-SECURITY.md`
- `docs/decisions/ADR-007-SECURE-TELEGRAM-AUTH-CHALLENGE-EXCHANGE.md`

### Updated

- `docs/04-security/AUTHENTICATION_SPECIFICATION.md` — marks secure challenge transport as Proposed and links to the security specification.
- `docs/02-architecture/DATA_FLOW.md` — replaces the generic challenge-submission description with the proposed outbound ciphertext flow.
- `docs/decisions/README.md` — should list ADR-007 as Proposed and link to its proposal after owner review.
- `docs/DEVELOPMENT_STATUS.md` — should record Task 00.2 as documented/proposed and keep implementation unverified.

No migration, API route, encryption code, package, or Telegram logic was added.

## 12. Remaining Unresolved Decisions

1. Owner approval of worker-public-key HPKE challenge exchange.
2. Concrete worker credential, enrollment, revocation, and identity-verification contract.
3. Maintained, audited HPKE library compatibility in Node and Python.
4. Public-key registration, activation, rotation, and key-fingerprint verification.
5. Browser versus Next.js server encryption residual-risk acceptance.
6. Five-minute TTL for verification codes and 2FA passwords.
7. Exact attempt limits and server rate limits.
8. `UNKNOWN` challenge reconciliation owner workflow.
9. Challenge and audit metadata purge retention periods.
10. Key backup or key-loss recovery policy.

ADR-006 queue architecture and the queue-integrity findings remain independent unresolved items.

## 13. Git Status

At pre-flight the branch was `main` and the worktree was clean and tracking `origin/main`. Existing Task 01 and repository changes were already committed and preserved. Task 00.2 documentation changes are the only expected modifications.

No commit or push was made.

## 14. Final Verdict

**PASS WITH ISSUES**

The F-04 challenge-secrecy gap has a complete proposed architecture and testable acceptance criteria. It is ready for architectural owner review, but it must not proceed to implementation until worker identity and public-key enrollment are approved and the proposal's runtime, key-custody, and reconciliation dependencies are resolved.
