# ADR-003: Telegram MTProto Integration

- **Project:** SAGA Engine
- **Status:** Accepted
- **Decision Date:** 2026-12-29
- **Decision Owner:** Project Administrator
- **Decision Category:** External Platform Integration

---

## 1. Context

SAGA Engine is designed to manage authorized Telegram user accounts for legitimate organizational communication.

The platform needs to support:

- Connecting authorized Telegram user accounts.
- Maintaining account authentication sessions.
- Retrieving accessible group and channel information.
- Synchronizing account and group metadata.
- Sending administrator-approved messages to authorized destinations.
- Tracking execution outcomes.
- Handling account restrictions and Telegram API errors.
- Revoking or disconnecting accounts securely.

The project requires user-account functionality rather than a bot-only workflow.

## 2. Decision

SAGA Engine will integrate with Telegram through its MTProto API.

The implementation will use:

- **Language:** Python.
- **Client library:** Telethon.
- **Protocol:** Telegram MTProto.
- **Credentials:** Telegram API ID and API hash.
- **Authentication:** Telegram user-account authentication.
- **Execution environment:** Local Docker worker.

Each connected Telegram account will have its own authenticated session.

The system will operate only with accounts the administrator owns or is explicitly authorized to manage.

## 3. Architecture

```mermaid id="u7g3mz"
flowchart TD
    A[Administrator Dashboard] --> B[Supabase]
    B --> C[Local Python Worker]
    C --> D[Account Manager]
    D --> E[Telethon Client]
    E --> F[Telegram MTProto API]

    D --> G[Protected Session Storage]
    C --> H[Job Processor]
    H --> E
    H --> B
```

## 4. Why MTProto Instead of Telegram Bots?

Telegram bots and Telegram user accounts serve different purposes.

The initial SAGA Engine requirements involve authorized user accounts and their accessible groups.

A bot-only integration would not satisfy that requirement.

### Telegram Bot API

Advantages:
- Straightforward bot authentication.
- Official bot-focused API.
- Suitable for bot commands and automated interactions.

Limitations:
- A bot is not a Telegram user account.
- Bot permissions and group visibility differ from user-account capabilities.
- It cannot replace the administrator's personal or organizational account session.

**Decision:** Not selected as the primary integration.

### Telegram MTProto

Advantages:
- Supports authenticated Telegram user accounts.
- Provides account-level functionality through Telegram's client protocol.
- Supports account-specific group and channel access.
- Compatible with Telethon.
- Fits the local worker architecture.

Disadvantages:
- Requires careful authentication and session security.
- More complex account lifecycle management.
- Requires careful handling of rate limits and platform restrictions.
- Account operations must comply with Telegram's terms and policies.

**Decision:** Selected.

## 5. Selected Integration Components

| Component | Technology |
|---|---|
| Telegram protocol | MTProto |
| Python library | Telethon |
| API credentials | Telegram API ID and API hash |
| Account sessions | Individual protected sessions |
| Runtime | Docker |
| Worker orchestration | Python |
| Persistent job state | Supabase PostgreSQL |
| Execution reporting | Supabase restricted RPC |

## 6. Account Authentication

Each Telegram account must be connected through a controlled authentication workflow.

Expected lifecycle:

1. Administrator starts an account connection request.
2. Worker receives the approved authentication request.
3. Worker initiates the Telegram authentication process.
4. Telegram verification challenge is handled through a protected workflow.
5. If required, the account's two-step verification password is submitted securely.
6. Worker completes authentication.
7. Session data is persisted in protected local storage.
8. Worker reports the account's connection status.
9. Dashboard displays the account metadata and status.

### Authentication security

- Verification codes must not be logged.
- Two-step verification passwords must not be logged.
- Authentication challenges must expire.
- Challenges must be bound to the correct account request.
- Temporary authentication inputs must not be stored as ordinary database records.
- Session material must never reach browser-accessible code.
- Authentication errors must not reveal secrets.

The detailed authentication process is defined in `AUTHENTICATION_SPECIFICATION.md`.

## 7. Session Management

Each connected Telegram account must have an independently managed session.

Session requirements:

- Separate session identity per account.
- Persistent storage.
- Encryption at rest.
- Encryption keys stored separately from encrypted data.
- Restricted filesystem permissions.
- Safe handling of SQLite WAL, SHM and journal files.
- Protected backups.
- Controlled session restoration.
- Account disconnect and revocation support.

Session material must never be committed to GitHub or stored in plaintext in Supabase.

The implementation must verify that the selected encryption approach protects the complete session state, including temporary database files and backups.

## 8. Account Lifecycle

The system will support the following conceptual states:

| State | Meaning |
|---|---|
| pending_auth | Authentication has been requested |
| authenticating | Telegram authentication is in progress |
| connected | Account is authenticated and usable |
| disconnected | Account is not currently connected |
| reconnect_required | Authentication must be restored |
| restricted | Account operation is restricted |
| revoked | Session has been revoked or invalidated |
| error | An unexpected account error occurred |

The exact database enum or constraint definitions must remain consistent with the database schema.

Account status must be derived from actual worker and Telegram observations, not simply from a previously saved dashboard value.

## 9. Group and Channel Synchronization

The worker may synchronize groups and channels accessible to the connected account.

The synchronization process must:

1. Query the authenticated account's accessible destinations.
2. Retrieve permitted metadata.
3. Normalize destination identifiers.
4. Update the corresponding Supabase records.
5. Maintain account-to-group relationships.
6. Record synchronization timestamps.
7. Report partial or failed synchronization.

The system must not perform unauthorized group joining, contact harvesting, or collection of unrelated private data.

A destination must be associated with an account only when access and permissions have been verified.

## 10. Message Execution

The initial implementation supports administrator-approved text messages.

The workflow:

1. Administrator creates or selects a message.
2. Administrator selects authorized accounts.
3. Administrator selects accessible destinations.
4. Dashboard displays a preview.
5. Administrator confirms execution.
6. Supabase creates an immutable campaign snapshot and delivery jobs.
7. Worker claims eligible jobs.
8. Worker validates account and destination access.
9. Telethon submits the approved message.
10. Worker records the result in Supabase.

The worker must not silently change the approved message or destination.

Any material campaign change must require a new approval or an explicitly controlled amendment workflow.

## 11. Telegram Rate Limits and Restrictions

The integration must respect Telegram's platform limits.

Requirements:

- Handle Telegram FloodWait responses.
- Respect the wait duration provided by Telegram.
- Avoid aggressive request concurrency.
- Avoid repeated failed authentication attempts.
- Avoid automatic account rotation to bypass restrictions.
- Stop or pause affected work when an account becomes restricted.
- Record meaningful failure reasons.
- Require administrator review when appropriate.

The system must never attempt to bypass Telegram restrictions or anti-abuse mechanisms.

## 12. Error Handling

The integration must handle at least:

- Network interruption.
- Authentication failure.
- Session expiration.
- Invalid account credentials.
- Invalid or inaccessible destination.
- Insufficient destination permissions.
- FloodWait.
- Account restriction.
- Telegram server errors.
- Worker crash.
- Ambiguous message-delivery outcome.

### Unknown delivery outcome

A critical case occurs when Telegram may have accepted a message but the worker fails before recording the result.

The system must not assume that the message was not sent.

Such jobs must enter an unknown or reconciliation state and must not be automatically resent without an appropriate verification or administrator decision.

## 13. Account Disconnect and Revocation

The administrator must be able to:

- Disconnect an account from SAGA Engine.
- Stop new jobs for that account.
- Allow safe handling of currently executing work.
- Remove or invalidate its local session.
- Revoke the Telegram authorization where required.
- Record the action in the audit log.

Disconnecting an account from SAGA Engine and revoking its Telegram authorization are separate operations and must be clearly distinguished in the interface.

## 14. Compliance Boundaries

SAGA Engine is intended for legitimate, authorized communication.

The system must not support:

- Unsolicited bulk messaging.
- Spam campaigns.
- Unauthorized group joining.
- Contact harvesting.
- Restriction or FloodWait bypass.
- Account rotation to evade enforcement.
- Impersonation or deceptive identity practices.
- Unauthorized access to accounts or private destinations.

Campaign targeting must be based on destinations the administrator is authorized to manage and communicate with.

The administrator remains responsible for ensuring that communication is appropriate and permitted.

## 15. Alternatives Considered

### Option A: Telethon

Advantages:
- Python-based.
- MTProto support.
- Suitable for the local Python worker.
- Supports independent account sessions.
- Fits the selected architecture.

Disadvantages:
- Requires secure session handling.
- Authentication and account lifecycle logic must be implemented carefully.
- Library compatibility and maintenance must be monitored.

**Decision:** Selected.

### Option B: Telegram Bot API

Advantages:
- Official bot interface.
- Simpler authentication model.
- Suitable for bot-centric automation.

Disadvantages:
- Does not provide the required user-account workflow.

**Decision:** Not selected as the primary integration.

### Option C: Another MTProto Client

Other MTProto client libraries may be evaluated later.

The current architecture will isolate Telegram-specific operations behind a service interface to reduce unnecessary coupling.

**Decision:** Deferred.

## 16. Consequences

### Positive consequences

- Supports the required user-account model.
- Enables account-specific destination access.
- Fits the Python worker architecture.
- Keeps Telegram sessions outside the browser.
- Supports controlled account-level execution.

### Negative consequences

- Higher authentication complexity.
- Sensitive session management responsibilities.
- More operational care required.
- Dependence on Telegram API behavior and platform restrictions.

## 17. Acceptance Criteria

This decision is considered implemented only when:

- [ ] Telegram API credentials are configured securely.
- [ ] Telethon initializes successfully.
- [ ] One authorized account can authenticate.
- [ ] Session data is protected at rest.
- [ ] Session data survives container restart.
- [ ] Authentication challenges are handled securely.
- [ ] Account metadata synchronization works.
- [ ] Authorized group metadata synchronization works.
- [ ] Approved text messages can be executed safely.
- [ ] FloodWait is handled correctly.
- [ ] Unknown delivery outcomes are not blindly retried.
- [ ] Account disconnection and revocation are tested.
- [ ] Sensitive authentication information is excluded from logs.
- [ ] Compliance controls are enforced.

## 18. Final Decision Statement

SAGA Engine will use Telegram's MTProto API through Telethon in its local Python worker.

This approach satisfies the project's requirement to manage authorized Telegram user accounts rather than relying exclusively on bots.

All account sessions will remain in protected local storage, while Supabase will maintain application metadata, campaign state, execution jobs and audit