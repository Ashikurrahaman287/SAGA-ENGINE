# SAGA ENGINE — ARCHITECTURE DECISION RECORDS

**Project:** SAGA Engine  
**Repository:** https://github.com/Ashikurrahaman287/SAGA-ENGINE  
**Directory:** `docs/decisions/`  
**Owner:** Project Administrator

---

## 1. Purpose

This directory contains Architecture Decision Records (ADRs) for SAGA Engine.

An ADR documents an important technical or architectural decision, including:

- The problem or requirement.
- The available alternatives.
- The selected approach.
- The reasons behind the decision.
- The consequences.
- The implementation requirements.
- The acceptance criteria.

ADRs provide a historical record of why the architecture was designed in a particular way.

Developers and AI coding assistants must consult relevant ADRs before changing architectural decisions.

## 2. ADR Index

| ADR | Title | Status |
|---|---|---|
| ADR-001 | Local Docker Deployment | Accepted |
| ADR-002 | Supabase as Backend | Accepted |
| ADR-003 | Telegram MTProto Integration | Accepted |
| ADR-004 | Worker Communication Strategy | Accepted |
| ADR-005 | Telegram Session Security | Accepted |
| ADR-006 | Queue Architecture | Missing / unresolved |
| ADR-007 | Secure Telegram Authentication Challenge Exchange | Proposed |
| ADR-008 | Worker Identity and Credential Architecture | Proposed |

## 3. Architecture Decisions

### ADR-001: Local Docker Deployment

**File:** `ADR-001-LOCAL-DOCKER-DEPLOYMENT.md`

Decision:

Run the Python Telegram worker locally on the administrator's Windows 11 laptop using Docker Desktop and Docker Compose.

Key principles:

- Vercel hosts the dashboard.
- Supabase hosts backend services.
- Docker runs the local worker.
- The worker uses persistent protected storage.
- No additional paid worker-hosting service is required for the initial MVP.

### ADR-002: Supabase as Backend

**File:** `ADR-002-SUPABASE-AS-BACKEND.md`

Decision:

Use Supabase as the central backend platform.

Key principles:

- PostgreSQL is the authoritative data store.
- Supabase Auth manages administrator authentication.
- RLS enforces database authorization.
- Restricted database functions coordinate worker operations.
- Realtime supports dashboard updates.
- Sensitive Telegram session material stays outside Supabase plaintext storage.

### ADR-003: Telegram MTProto Integration

**File:** `ADR-003-TELEGRAM-MTPROTO.md`

Decision:

Use Telegram MTProto through Python Telethon to manage authorized Telegram user accounts.

Key principles:

- Each account has an independently managed session.
- Telegram operations run through the local worker.
- Account and destination permissions must be validated.
- Telegram restrictions and FloodWait must be respected.
- Unauthorized bulk messaging and restriction bypass are prohibited.

### ADR-004: Worker Communication Strategy

**File:** `ADR-004-WORKER-COMMUNICATION.md`

Decision:

Use authenticated outbound HTTPS communication between the local worker and Supabase.

Key principles:

- The worker initiates communication.
- No public inbound worker endpoint is required.
- The worker polls for authorized jobs.
- Heartbeats report worker health.
- Job claims are server-controlled.
- Reconnection and recovery are required.

### ADR-005: Telegram Session Security

**File:** `ADR-005-SESSION-SECURITY.md`

Decision:

Keep Telegram session material in protected local worker storage.

Key principles:

- No plaintext Telegram sessions in Supabase.
- No session credentials in frontend code.
- Encryption at rest must be verified.
- Encryption keys must be stored separately.
- Backups must be protected.
- Session revocation and recovery must be supported.

### ADR-006: Queue Architecture (record missing)

**File:** `ADR-006-QUEUE-ARCHITECTURE.md`

No ADR-006 file is present. The following text was listed in the previous index, but is not an approved or complete decision record:

Unverified index summary:

Use Supabase PostgreSQL as the initial durable queue and authoritative delivery ledger.

Key principles:

- Atomic job claiming.
- Worker-specific leases.
- Explicit job states.
- Idempotent campaign approval.
- Controlled retry policies.
- Unknown delivery outcome reconciliation.
- Redis remains optional.

### ADR-007: Secure Telegram Authentication Challenge Exchange

**File:** `ADR-007-SECURE-TELEGRAM-AUTH-CHALLENGE-EXCHANGE.md`
**Status:** Proposed — owner approval required

This proposal uses worker-public-key HPKE challenge encryption with Supabase ciphertext metadata and atomic worker claims. It does not change the accepted outbound-only worker architecture.

Implementation is not authorized until worker identity, key enrollment, cryptographic runtime compatibility, and owner approval are resolved.

### ADR-008: Worker Identity and Credential Architecture

**File:** `ADR-008-WORKER-IDENTITY-AND-CREDENTIALS.md`
**Status:** Proposed — owner approval required

This proposal uses an Ed25519 signing identity for authenticated worker requests and a separate X25519 HPKE key for Task 00.2 challenge ciphertext. It requires administrator-approved enrollment, signed canonical requests, nonce replay protection, and per-key revocation.

No service-role credential or static shared worker token is proposed as ordinary worker authentication.

## 4. Current Architecture Summary

```mermaid
flowchart TD
    A[Administrator] --> B[Next.js Dashboard]
    B --> C[Supabase Backend]
    C --> D[(PostgreSQL)]

    E[Windows 11 Laptop] --> F[Docker Desktop]
    F --> G[Python Worker]
    G --> C
    G --> H[Telethon]
    H --> I[Telegram MTProto]

    G --> J[Protected Local Session Storage]
```

## 5. ADR Status Definitions

| Status | Meaning |
|---|---|
| Proposed | Decision is being considered |
| Accepted | Decision has been approved |
| Superseded | Replaced by a newer decision |
| Deprecated | No longer recommended |
| Rejected | Considered and not selected |

An accepted ADR does not prove that its implementation is complete.

Implementation progress must be tracked separately in `docs/DEVELOPMENT_STATUS.md`.

## 6. How to Create a New ADR

Create a new ADR whenever a significant architectural decision changes.

Examples:

- Replacing Supabase.
- Moving the worker to a VPS.
- Introducing Redis.
- Changing Telegram client libraries.
- Changing session storage or encryption architecture.
- Introducing multi-administrator support.
- Replacing the queue mechanism.

Use the following naming convention:

`ADR-NNN-SHORT-DESCRIPTION.md`

Example:

`ADR-007-REDIS-INTRODUCTION.md`

## 7. ADR Template

Every new ADR should follow this structure:

1. Title and identifier.
2. Status.
3. Decision date.
4. Decision owner.
5. Context.
6. Problem statement.
7. Decision.
8. Architecture or implementation details.
9. Alternatives considered.
10. Security considerations.
11. Consequences.
12. Migration implications.
13. Acceptance criteria.
14. Final decision statement.

## 8. Rules for Updating ADRs

- Do not silently rewrite historical decisions.
- Do not change an accepted architecture without recording the reason.
- Superseded ADRs must remain available for historical reference.
- New decisions must receive a unique identifier.
- Update this index when adding or superseding an ADR.
- Update affected technical documentation.
- Update Copilot instructions when necessary.
- Update the development status tracker.

## 9. AI Coding Assistant Instructions

GitHub Copilot and other coding assistants must:

1. Read relevant ADRs before architectural changes.
2. Preserve accepted decisions unless the administrator approves a change.
3. Identify conflicts between proposed code and accepted architecture.
4. Explain the impact of proposed architectural changes.
5. Never introduce unnecessary infrastructure.
6. Never assume that an accepted decision has already been implemented.
7. Request approval before changing security-critical architecture.

## 10. Final Principle

Architecture decisions are part of the project's long-term technical history.

SAGA Engine must remain consistent, secure, maintainable and understandable as it evolves.

All significant architectural changes must be documented before implementation.