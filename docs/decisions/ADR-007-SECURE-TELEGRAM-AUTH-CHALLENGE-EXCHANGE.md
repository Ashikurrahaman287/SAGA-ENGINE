# ADR-007: Secure Telegram Authentication Challenge Exchange

- **Project:** SAGA Engine
- **Status:** Proposed
- **Decision Date:** 2026-12-30
- **Decision Owner:** Project Administrator approval required
- **Decision Category:** Security and Credential Exchange

## 1. Context

Task 00 finding F-04 established that Telegram verification codes and 2FA passwords need a protected, short-lived, worker-bound exchange. Existing specifications prohibit ordinary plaintext database storage but do not define an implementable contract.

The architecture requires:

- Outbound-only worker communication.
- Supabase as metadata and coordination service.
- Vercel-hosted Next.js dashboard/server.
- Local Docker worker with protected Telegram sessions.
- No public inbound worker endpoint.
- Bounded challenge TTL and single-consumer behavior.

## 2. Problem

Plaintext challenge storage would expose authentication secrets in PostgreSQL, backups, logs, exports, and privileged database access. Server-only challenge encryption would reduce database exposure but still make Next.js a decryption authority. No worker-public-key contract currently defines key identity, ciphertext ownership, atomic claim, or cleanup.

## 3. Proposed Decision

Use a worker-public-key HPKE challenge envelope:

- The Next.js server receives the challenge from the authenticated administrator over HTTPS.
- The server validates the authentication request and assigned worker.
- The server fetches only an active public key for the server-derived worker identity.
- The server encrypts the challenge using HPKE/X25519-HKDF-SHA256/ChaCha20-Poly1305 with challenge metadata as cryptographic binding.
- Supabase stores ciphertext and non-secret metadata, never challenge plaintext.
- The worker claims the challenge through an atomic restricted RPC.
- The worker decrypts locally, submits the challenge to Telegram, and consumes or fails the challenge through a restricted RPC.

Challenge state and consumption are defined in `../04-security/TELEGRAM_AUTH_CHALLENGE_SECURITY.md`.

## 4. Alternatives Considered

### Plaintext database storage

Rejected because database access, backups, logs, exports, and support tooling would expose reusable account authentication secrets.

### Next.js server-side encryption key

Rejected as the preferred design because Next.js would become a cloud decryption authority and a compromised server could access plaintext or substitute ciphertext.

### Worker-public-key encryption

Selected proposal because ciphertext is protected independently of Supabase database keys and plaintext is only handled by the Next.js submission route and local worker.

### Browser-side HPKE

Deferred. It could reduce Next.js plaintext exposure but introduces browser cryptography, public-key authenticity, JavaScript supply-chain, XSS, compatibility, and key-distribution complexity.

### Direct inbound worker endpoint

Rejected because it conflicts with the accepted outbound-only worker architecture.

## 5. Security Consequences

Positive consequences:

- Supabase never stores plaintext verification codes or 2FA passwords.
- Database backups contain ciphertext rather than plaintext.
- Only the assigned worker private key can decrypt a challenge.
- PostgreSQL can enforce challenge state and atomic claims.
- Worker compromise and challenge replay remain independently revocable.

Residual risks:

- A compromised Next.js server receives plaintext before encryption.
- A compromised worker host can expose the private key or live plaintext.
- Database administrators can tamper with ciphertext and metadata even if they cannot decrypt it.
- Key rotation and worker enrollment remain prerequisites.
- Exactly-once Telegram submission cannot be guaranteed after crash or network ambiguity.

## 6. Implementation Requirements

Implementation must not start until:

- The project administrator explicitly approves this ADR.
- F-05 worker authentication is specified and approved.
- HPKE library compatibility is verified in Node and Python.
- Public-key enrollment, activation, rotation, and revocation are specified.
- Database state constraints and restricted RPC functions are reviewed.
- Security acceptance tests are implemented and pass.

No migration or application code is authorized by this proposal.

## 7. Consequences for Existing Architecture

This ADR does not change Vercel, Supabase, Docker, Telethon, or outbound-only communication decisions. It adds a proposed challenge ciphertext envelope and restricted worker claim contract to the existing authentication flow.

It does not resolve F-05, F-06, F-09, or other queue issues except through challenge-specific atomic behavior.

## 8. Final Proposed Decision Statement

SAGA Engine should use a worker-public-key HPKE challenge exchange for Telegram verification codes and 2FA passwords, subject to approved worker identity and key-management contracts. The design remains Proposed until owner review and explicit acceptance.
