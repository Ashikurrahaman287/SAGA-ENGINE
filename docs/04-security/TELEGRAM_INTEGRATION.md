# SAGA Engine — Telegram Integration Specification

**Document:** TELEGRAM_INTEGRATION.md  
**Project:** SAGA Engine  
**Integration:** Telegram MTProto  
**Python Library:** Telethon  
**Execution Environment:** Local Docker Worker  
**Version:** 1.0  
**Status:** Architecture Specification

---

## 1. Purpose

This document defines the Telegram integration architecture for SAGA Engine.

The integration enables authorized Telegram user accounts to perform approved communication operations through the Telegram MTProto API.

The system must support:

- Telegram account authentication.
- Account connection management.
- Session persistence.
- Account status verification.
- Group and channel synchronization.
- Permission verification.
- Approved message execution.
- Telegram error handling.
- FloodWait handling.
- Connection recovery.
- Account disconnection.
- Platform compliance.

Telegram integration must remain isolated inside the Python worker.

The Next.js frontend must never communicate directly with Telegram MTProto.

## 2. Integration Architecture

### 2.1 Technology

| Component | Technology |
|---|---|
| Telegram protocol | MTProto |
| Python client | Telethon |
| Runtime | Python |
| Execution | Local Docker worker |
| Account storage | Encrypted local session storage |
| Metadata storage | Supabase PostgreSQL |
| Job coordination | Supabase RPC |
| Monitoring | Worker heartbeat and execution logs |

### 2.2 Architecture diagram

```mermaid id="y7u4am"
flowchart TD
    A[Next.js Dashboard]
    A --> B[Supabase Backend]

    B --> C[Telegram Account Metadata]
    B --> D[Authentication Requests]
    B --> E[Approved Delivery Jobs]

    F[Local Python Worker]
    F --> B

    F --> G[Telethon Client Manager]
    G --> H[Encrypted Session Storage]
    G --> I[Telegram MTProto]

    I --> J[Telegram Servers]

    F --> K[Group Synchronizer]
    F --> L[Message Execution Engine]

    K --> B
    L --> B
```

## 3. Telegram API Configuration

SAGA Engine must use official Telegram API credentials.

### Required configuration

```env
TELEGRAM_API_ID=
TELEGRAM_API_HASH=
```

These values must be obtained through Telegram's official developer platform.

### Security requirements

- Do not hardcode credentials.
- Do not commit credentials to Git.
- Do not expose credentials to frontend code.
- Do not include credentials in logs.
- Store credentials through protected worker configuration.
- Restrict access to the worker container.
- Rotate credentials if exposure is suspected.

The API ID and API hash are application credentials. They are separate from individual Telegram account sessions.

## 4. Telethon Client Architecture

Telethon is responsible for communication with Telegram.

### Client manager responsibilities

- Initialize Telegram clients.
- Load authorized sessions.
- Connect clients.
- Verify authorization.
- Monitor connection state.
- Handle disconnections.
- Reconnect safely.
- Disconnect clients during shutdown.

### Client lifecycle

```mermaid id="zv2fxq"
stateDiagram-v2
    [*] --> Uninitialized
    Uninitialized --> Initializing
    Initializing --> Connecting
    Connecting --> Connected
    Connected --> Authorized
    Authorized --> Disconnected
    Disconnected --> Connecting
    Connected --> ReauthRequired
    Authorized --> ReauthRequired
    Authorized --> Revoked
    Revoked --> [*]
```

### Implementation principles

- Maintain one managed client instance per authorized account.
- Avoid unnecessary client recreation.
- Isolate account failures.
- Use controlled reconnection.
- Validate session authorization before execution.
- Avoid unlimited reconnect loops.

## 5. Telegram Account Lifecycle

### Supported account states

```text
pending
connecting
connected
disconnected
reauth_required
restricted
error
disabled
```

### Account connection process

1. Administrator initiates connection.
2. Authentication request is created.
3. Worker initializes Telethon.
4. Telegram authentication challenge is processed.
5. Worker verifies authorization.
6. Session is protected and persisted locally.
7. Account metadata is saved in Supabase.
8. Dashboard displays the connected state.

### Account disconnection

When an account is disconnected:

1. Prevent new job claims for the account.
2. Stop eligible account operations.
3. Disconnect the Telethon client.
4. Invalidate or remove the local session as appropriate.
5. Update account status.
6. Record the operation in audit logs.

Account disconnection must not silently delete historical campaign records.

## 6. Session Management

### Storage architecture

Telegram session data must remain inside protected local worker storage.

Suggested structure:

```text
local-data/
└── sessions/
    ├── account-uuid-1/
    │   └── protected-session-data
    ├── account-uuid-2/
    │   └── protected-session-data
    └── account-uuid-3/
        └── protected-session-data
```

This is a logical directory structure. The actual implementation must use the selected encrypted storage adapter.

### Session requirements

- Encrypt session data at rest.
- Keep encryption keys separate.
- Restrict filesystem permissions.
- Protect SQLite WAL and journal files if applicable.
- Exclude session files from Git.
- Exclude session contents from application logs.
- Protect backups.
- Support secure revocation.

### Session validation

Before executing a job, verify:

- Session exists.
- Session can be opened.
- Client connection is available.
- Telegram authorization remains valid.
- Account has not been disabled.

A missing or invalid session must result in a safe account status update.

## 7. Telegram Account Authentication

Use Telethon's supported authentication workflow.

### Authentication sequence

```mermaid id="mbx8qj"
sequenceDiagram
    participant Admin
    participant Dashboard
    participant Supabase
    participant Worker
    participant Telegram

    Admin->>Dashboard: Add Telegram account
    Dashboard->>Supabase: Create auth request
    Worker->>Supabase: Retrieve request
    Worker->>Telegram: Begin authentication
    Telegram-->>Worker: Verification challenge
    Worker->>Supabase: Update challenge state
    Admin->>Dashboard: Submit verification input
    Dashboard->>Supabase: Securely submit input
    Worker->>Supabase: Consume challenge input
    Worker->>Telegram: Verify input
    Telegram-->>Worker: Authentication result
    Worker->>Worker: Protect session
    Worker->>Supabase: Update account status
```

### Requirements

- Use official Telegram authentication procedures.
- Never bypass verification.
- Never log verification codes.
- Never expose session strings.
- Support Telegram two-step verification.
- Handle expired challenges.
- Handle revoked authorization.
- Do not mark accounts connected before successful session persistence.

## 8. Account Information Synchronization

The worker may retrieve account information needed for account management.

### Supported metadata

- Telegram account identifier.
- Masked phone number.
- Display name.
- Username, where available.
- Account connection state.
- Last successful connection.
- Last synchronization timestamp.

Only collect metadata needed for legitimate application functionality.

Do not unnecessarily collect private contacts, personal conversations or unrelated account information.

## 9. Group and Channel Synchronization

The group synchronizer retrieves groups and channels accessible to an authorized Telegram account.

### Synchronization objectives

- Discover accessible conversations.
- Identify group and channel types.
- Retrieve conversation identifiers.
- Retrieve titles.
- Retrieve usernames where available.
- Determine relevant account permissions.
- Update account-group relationships.
- Maintain synchronization timestamps.

### Group types

```text
basic_group
supergroup
channel
```

### Synchronization workflow

1. Worker selects an authorized account.
2. Verifies Telegram authorization.
3. Retrieves accessible conversations.
4. Normalizes conversation metadata.
5. Determines relevant permissions.
6. Updates Supabase records.
7. Updates account-group relationships.
8. Records synchronization result.

### Important rules

- Synchronization must not automatically join groups.
- Synchronization must not initiate conversations.
- Synchronization must not bypass private-group access.
- Synchronization must not assume sending permission.
- Existing database records must be reconciled safely.
- Deleted or inaccessible conversations must be handled without destroying historical records.

## 10. Group Permission Verification

Before any message operation, verify the account's current permissions.

### Permission considerations

- Is the account still a member?
- Is the conversation accessible?
- Is the account allowed to send messages?
- Is the account restricted?
- Is the target conversation still valid?
- Is the operation permitted by the campaign?

### Permission states

```text
unknown
allowed
restricted
not_member
no_send_permission
inaccessible
```

Cached permissions may be used for display and preliminary validation, but sensitive execution must use sufficiently fresh information.

If permissions cannot be verified, fail safely rather than assuming access.

## 11. Message Execution

The message execution engine sends approved content to selected conversations.

### Supported MVP operation

Text-message submission to an explicitly selected, accessible Telegram group or channel where the account has the necessary permission.

### Execution sequence

1. Receive a claimed delivery job.
2. Validate campaign approval.
3. Validate job ownership.
4. Load the immutable approved message.
5. Validate account status.
6. Validate target access.
7. Verify sending permissions.
8. Check cancellation state.
9. Submit the message through Telethon.
10. Evaluate Telegram's response.
11. Record the confirmed result or uncertain outcome.
12. Update Supabase.

### Message integrity

The executed content must match the approved campaign snapshot.

The worker must not independently rewrite or modify campaign content.

If content validation fails, do not send.

### Message content validation

Validate:

- Message is not empty.
- Content is within applicable Telegram limits.
- Formatting is valid.
- Required links are valid.
- Unsupported entities are rejected safely.
- The message matches the approved snapshot.

## 12. Message Formatting

The initial implementation should support plain text.

Future support may include:

- Bold.
- Italic.
- Inline links.
- Text links.
- Supported Telegram formatting entities.
- Media attachments.

Formatting must be validated before execution.

Do not interpret arbitrary user-supplied content as executable HTML or code.

Any future media-upload feature must define file type, size, scanning and storage controls separately.

## 13. Telegram Rate Limits

Telegram may restrict operations when accounts perform too many requests or violate platform requirements.

SAGA Engine must use conservative, configurable execution controls.

### Requirements

- Respect Telegram FloodWait responses.
- Do not repeatedly retry restricted operations.
- Do not bypass server-enforced limits.
- Avoid unnecessary concurrent operations.
- Apply account-level scheduling controls.
- Pause affected account operations when necessary.
- Record restriction events.

### FloodWait workflow

```mermaid id="1s5j7q"
flowchart TD
    A[Telegram Operation]
    A --> B{FloodWait?}
    B -->|No| C[Process Result]
    B -->|Yes| D[Read Required Wait]
    D --> E[Pause Affected Account]
    E --> F[Record Restriction]
    F --> G[Set Next Eligible Time]
    G --> H[Resume After Required Wait]
```

The worker must not attempt to evade a FloodWait by switching identities or distributing the restricted activity across accounts.

## 14. Telegram Error Handling

The integration must classify Telegram errors.

| Error category | Expected behavior |
|---|---|
| Authentication error | Require reauthentication |
| Session revoked | Disable affected session |
| FloodWait | Respect required wait |
| Permission denied | Block the job |
| Invalid target | Record failure |
| Conversation inaccessible | Update access status |
| Network interruption | Evaluate execution stage |
| Server error | Apply safe retry policy |
| Unknown result | Mark outcome unknown |

### Error handling principles

- Do not expose raw sensitive exception details.
- Do not retry permanent errors.
- Do not retry uncertain submissions blindly.
- Preserve useful diagnostic information.
- Isolate account-level failures.

## 15. Delivery Outcome Handling

Telegram message submission must be evaluated carefully.

### Confirmed success

If Telegram returns a successful response:

- Record success.
- Store the returned message identifier when appropriate.
- Record execution timestamp.
- Update the delivery job.

### Confirmed failure

If Telegram definitively rejects the operation:

- Record the failure.
- Classify the error.
- Apply retry eligibility rules.

### Unknown outcome

If the connection fails after submission may have occurred:

- Mark the delivery job unknown.
- Do not automatically resend.
- Preserve diagnostic context.
- Attempt reconciliation where reliable evidence exists.
- Require explicit resolution when necessary.

The system cannot guarantee exactly-once delivery across Telegram and PostgreSQL.

## 16. Connection Recovery

The client manager must handle temporary network interruptions.

### Recovery process

1. Detect connection loss.
2. Update account connection state.
3. Pause affected account operations.
4. Apply controlled reconnect backoff.
5. Re-establish connection.
6. Verify authorization.
7. Resume only eligible operations.
8. Update account status.

Do not reconnect indefinitely without monitoring.

A connection recovery must not trigger automatic repetition of uncertain message submissions.

## 17. Telegram Account Concurrency

Initial configuration:

```text
MAX_GLOBAL_CONCURRENCY=2
MAX_PER_ACCOUNT_CONCURRENCY=1
```

### Requirements

- Serialize operations per account initially.
- Avoid conflicting simultaneous operations.
- Use account-specific execution locks.
- Apply conservative operation scheduling.
- Respect Telegram's returned restrictions.
- Keep concurrency configurable.

The system must not interpret account count as permission to increase message throughput.

## 18. Telegram Compliance and Responsible Use

SAGA Engine is intended for authorized organizational and community communication.

All operations must be controlled and legitimate.

### Permitted design principles

- Administrator-approved messages.
- Explicitly selected target groups.
- Authorized Telegram accounts.
- Relevant organizational communication.
- Permission-aware execution.
- Auditable campaigns.
- Respect for recipient expectations.

### Prohibited application behavior

The application must not implement:

- Unsolicited bulk messaging.
- Automated private-message spam.
- Unauthorized group joining.
- Contact harvesting for unsolicited outreach.
- FloodWait evasion.
- Account rotation to circumvent restrictions.
- Automated restriction bypass.
- Unauthorized impersonation.
- Credential theft or session hijacking.
- Circumvention of Telegram platform protections.

The system must respect Telegram's current terms, API requirements and applicable laws.

## 19. Account Disconnection and Session Revocation

When an account is disconnected:

1. Stop claiming new jobs for the account.
2. Cancel eligible unstarted operations.
3. Safely stop account execution.
4. Disconnect the Telethon client.
5. Remove or invalidate local session material.
6. Update Supabase.
7. Record an audit event.

If an account is compromised, the administrator must be able to disable it immediately.

Where appropriate, revoke its active Telegram session through Telegram's official session-management features.

## 20. Integration Monitoring

The dashboard should display:

- Account connection status.
- Last successful connection.
- Last synchronization.
- Group synchronization status.
- Account restrictions.
- Pending reauthentication.
- Recent execution failures.
- Last successful delivery.
- Worker availability.

All displayed status must originate from real system records.

Do not infer that an account is connected solely because its session file exists.

## 21. Integration Security

The Telegram integration must follow these rules:

1. Telegram credentials remain server-side.
2. Session data remains protected locally.
3. Authentication inputs are temporary.
4. Session files are encrypted at rest.
5. Encryption keys are separated from session storage.
6. Verification codes are never logged.
7. Two-step passwords are never logged.
8. Account access is verified before execution.
9. Group permissions are checked.
10. Campaign approval is mandatory.
11. Worker identity is verified.
12. All meaningful operations are auditable.

## 22. Testing Requirements

### Authentication tests

- New account authentication.
- Invalid verification code.
- Two-step verification.
- Expired challenge.
- Session persistence.
- Revoked session.

### Account tests

- Connect.
- Disconnect.
- Reconnect.
- Invalid session.
- Account restriction.
- Account isolation.

### Group tests

- Group synchronization.
- Channel synchronization.
- Permission verification.
- Inaccessible conversation.
- Removed group membership.

### Message execution tests

- Approved text message.
- Empty message rejection.
- Invalid target.
- Permission denial.
- Successful submission.
- FloodWait.
- Network interruption.
- Unknown delivery outcome.

### Security tests

- Session leakage prevention.
- Credential protection.
- Unauthorized account access.
- Cross-account job access.
- Invalid worker authorization.

Use mocks and isolated test accounts for automated tests. Never run destructive integration tests against real production conversations.

## 23. MVP Acceptance Criteria

Telegram integration is ready when:

- Official Telegram API credentials are configured securely.
- Telethon initializes correctly.
- Authorized accounts can authenticate.
- Sessions are protected locally.
- Account status is synchronized.
- Groups and channels can be synchronized.
- Relevant sending permissions are verified.
- Approved text messages can be submitted.
- FloodWait is respected.
- Telegram errors are classified.
- Unknown outcomes are handled safely.
- Account disconnection works.
- Session revocation is supported.
- Security and integration tests pass.

## 24. Future Enhancements

Potential future features:

- Media messages.
- Document attachments.
- Image attachments.
- Rich text formatting.
- Advanced scheduling.
- More detailed account diagnostics.
- Additional authorized worker instances.
- Improved reconciliation workflows.

Each enhancement must have its own security and compliance review before implementation.

## 25. Final Integration Principle

Telegram is an external platform, not an internal database.

SAGA Engine must respect Telegram's authentication, authorization, restrictions and response behavior.

**The worker may coordinate operations, but Telegram remains the authority on account access, conversation permissions and actual message submission.**