# ADR-008: Worker Identity and Credential Architecture

- **Project:** SAGA Engine
- **Status:** Proposed
- **Decision Date:** 2026-12-30
- **Decision Owner:** Project Administrator approval required
- **Decision Category:** Worker Identity and Credential Security

## 1. Context

SAGA Engine requires a local Python worker to access Supabase and perform Telegram operations. The worker is a privileged component, but existing documentation does not define enrollment, signing identity, credential lifetime, key rotation, or revocation.

Task 00 finding F-05 identified a worker identity gap. Task 00.2 additionally requires a verified worker identity before a worker can register or use an HPKE public key for challenge encryption.

## 2. Problem

Static shared worker tokens are difficult to distinguish per instance and have broad theft impact. Supabase service-role credentials would provide database privileges far beyond worker operations and must not be used as an ordinary worker credential.

A secure design must provide:

- Administrator-authorized enrollment.
- Server-verifiable worker identity.
- Per-request replay protection.
- Per-worker least privilege.
- Independent worker signing and HPKE keys.
- Rotation and revocation.
- Host replacement and re-enrollment.
- No public inbound worker endpoint.

## 3. Proposed Decision

Use an asymmetric Ed25519 worker signing identity for request authentication.

The proposed worker lifecycle is:

- Generate Ed25519 and separate X25519 keys locally.
- Receive a 15-minute, single-use, administrator-approved enrollment authorization.
- Redeem it with a signed Ed25519 proof and pending public-key registration.
- Require administrator fingerprint verification and activation.
- Sign every privileged request with an exact canonical request envelope.
- Derive worker identity and key status on the Supabase server.
- Reject replayed, expired, suspended, or revoked identities.
- Keep the X25519 HPKE private key separate and register the public key only after signing identity verification.

No reusable bearer credential is required in the initial design.

## 4. Alternatives Considered

### Static shared worker token

Rejected. It cannot distinguish worker instances, a stolen token has broad impact, and rotation disrupts all workers.

### Supabase service-role credential

Rejected. It grants unrestricted database privileges and must never be an ordinary worker credential.

### Individual bearer credential

Rejected as the sole identity mechanism. It can supplement signed requests later, but theft remains bearer replay until expiry/revocation. Signed Ed25519 requests provide stronger replay-resistant identity.

### Mutual TLS

Deferred. It provides strong identity but adds certificate issuance, lifecycle, host trust, and operational complexity beyond the initial single-worker deployment.

### Asymmetric signing identity

Selected. It supports per-worker key identity, signature verification, replay protection, and independent rotation/revocation.

## 5. Security Consequences

Positive consequences:

- Supabase derives the worker identity from a verified public key.
- One worker's private key compromise does not automatically compromise every worker.
- Revocation is server-enforced on every privileged RPC.
- Request replay is prevented with timestamp and nonce controls.
- The signing key and HPKE encryption key have independent lifecycles.
- Host replacement requires explicit administrator confirmation.

Residual risks:

- Compromise of a worker host may expose both private key sets.
- Administrator account compromise can authorize enrollment or key activation.
- Database administrators can tamper with public-key metadata if privileged database controls are bypassed.
- Clock skew can reject valid requests or weaken replay boundaries.
- Exactly-once request execution remains dependent on database/RPC idempotency and worker recovery semantics.

## 6. Implementation Requirements

Implementation must not begin until:

- This ADR is accepted by the project owner.
- The Ed25519 request canonicalization is independently implemented and tested in Node and Python.
- Maintained Ed25519 libraries are verified in both runtimes.
- Public-key fingerprint display and approval are implemented.
- Supabase tables, RLS, restricted RPCs, nonce storage, and audit events are approved.
- Emergency revocation and host replacement procedures are tested.

No migration or application code is authorized by this proposal.

## 7. Integration with ADR-007

ADR-007 may proceed only after worker signing identity is active and verified.

For challenge encryption:

- Worker registers X25519 public HPKE key through a signed request.
- Supabase derives the worker identity from the Ed25519 key.
- HPKE activation remains separate and requires administrator/authorized activation.
- Challenge ciphertext is published only to an active HPKE key owned by an active worker.
- Worker revocation invalidates challenge claims and pending challenge ciphertext.
- Signing-key rotation does not silently rewrap or reveal HPKE plaintext.

## 8. Consequences for Existing Architecture

This proposal preserves:

- Supabase PostgreSQL as backend and job ledger.
- Local Python Docker worker.
- Outbound HTTPS communication.
- No public inbound worker endpoint.
- Telegram MTProto isolation.
- Local Telegram session protection.

It adds an asymmetric worker identity and explicit server-side replay/revocation checks.

## 9. Final Proposed Decision Statement

SAGA Engine should use a local Ed25519 signing identity for worker request authentication, with a separate X25519 HPKE encryption identity, administrator-approved enrollment, signed canonical requests, server nonce replay protection, and per-key revocation. It remains Proposed until owner approval and implementation verification.
