# SAGA Engine — Authentication Specification

**Document:** AUTHENTICATION_SPECIFICATION.md  
**Project:** SAGA Engine  
**Version:** 1.0  
**Status:** Architecture Specification  
**Authentication Model:** Single Administrator + Restricted Worker Identity + Telegram MTProto Authentication

---

## 1. Purpose

This document defines the authentication architecture and implementation requirements for SAGA Engine.

It covers:

- Administrator authentication.
- Dashboard session management.
- Worker authentication.
- Worker enrollment.
- Telegram account authentication.
- Verification-code handling.
- Two-step verification.
- Authentication challenge lifecycle.
- Credential protection.
- Session revocation.
- Authentication failure handling.

The objective is to establish secure and independent authentication boundaries across the application.

## 2. Authentication Architecture

SAGA Engine contains three independent authentication domains.

| Authentication domain | Purpose | Technology |
|---|---|---|
| Administrator | Access the web dashboard | Supabase Auth |
| Worker | Authenticate the local worker | Restricted worker credential |
| Telegram account | Authenticate individual Telegram accounts | Telegram MTProto through Telethon |

### Architecture diagram

```mermaid
flowchart TD
    A[Administrator]
    A --> B[Next.js Dashboard]
    B --> C[Supabase Auth]

    D[Local Docker Worker]
    D --> E[Worker Authentication]
    E --> F[Supabase Backend]

    G[Telegram Account]
    G --> H[Telegram Authentication Manager]
    H --> I[Telethon]
    I --> J[Telegram MTProto]

    B --> K[Authentication Request]
    K --> F
    D --> F
```

### Critical separation

- Administrator authentication must not depend on Telegram authentication.
- Telegram authentication must not grant dashboard access.
- Worker authentication must not grant administrator privileges.
- A Telegram session must never be treated as a dashboard access token.

## 3. Administrator Authentication

### 3.1 Authentication provider

Use Supabase Auth.

The initial application supports one administrator.

Public user registration must be disabled.

The administrator account must be provisioned through a controlled process.

### 3.2 Login flow

```mermaid
sequenceDiagram
    participant Admin
    participant Dashboard
    participant Supabase

    Admin->>Dashboard: Open login page
    Admin->>Dashboard: Submit credentials
    Dashboard->>Supabase: Authenticate
    Supabase-->>Dashboard: Authentication result
    Dashboard->>Dashboard: Verify administrator authorization
    Dashboard-->>Admin: Open dashboard
```

### 3.3 Login requirements

- Validate input.
- Authenticate using Supabase Auth.
- Verify administrator authorization.
- Create a secure authenticated session.
- Redirect unauthorized users.
- Display generic authentication errors.
- Prevent access to protected dashboard routes without authentication.

### 3.4 Session management

Use secure cookie-based session management through the supported Supabase SSR integration.

Production session cookies should use:

- `HttpOnly`
- `Secure`
- Appropriate `SameSite` settings.

The application must correctly handle token refresh and session expiration.

### 3.5 Protected routes

The following application areas require administrator authentication:

```text
/dashboard
/accounts
/groups
/messages
/campaigns
/execution
/reports
/settings
```

Authentication and authorization must be checked server-side.

Hiding navigation links is not sufficient protection.

## 4. Worker Authentication

The local Python worker requires its own identity.

It must authenticate with Supabase independently of the administrator's browser session.

### 4.1 Worker identity

Each worker must have:

- Stable worker identifier.
- Server-verified identity.
- Provisioning status.
- Credential status.
- Registration timestamp.
- Last authentication timestamp.
- Revocation status.

A worker must not be allowed to register an arbitrary identity simply by submitting a `worker_id` in JSON.

### 4.2 Initial enrollment

The initial deployment uses one trusted local worker.

Recommended enrollment process:

1. Administrator initiates worker enrollment from dashboard.
2. Backend generates a short-lived, single-use enrollment challenge.
3. Administrator obtains the enrollment material through a protected setup flow.
4. Worker presents the enrollment material over TLS.
5. Backend validates expiration and single-use status.
6. Backend provisions a restricted worker identity.
7. Worker receives its operational credential.
8. Enrollment challenge becomes invalid.
9. Dashboard displays the worker as enrolled.

### 4.3 Worker credential storage

Worker credentials must be:

- Stored in protected local runtime configuration.
- Excluded from Git.
- Excluded from application logs.
- Restricted to the worker container.
- Revocable by the administrator.

The credential must never be included in frontend code.

### 4.4 Worker authorization

The worker must only access explicitly permitted operations.

Examples:

- Worker registration.
- Heartbeat.
- Account metadata retrieval.
- Job claiming.
- Lease renewal.
- Job status updates.
- Execution event recording.
- Account synchronization status updates.

It must not receive unrestricted administrator access.

### 4.5 Worker authentication failure

If worker authentication fails:

- Do not claim jobs.
- Do not initiate new Telegram operations.
- Report a safe authentication error where possible.
- Retry only according to a controlled authentication policy.
- Require re-enrollment if credentials are revoked.

## 5. Telegram Account Authentication

Telegram account authentication is separate from administrator and worker authentication.

The application uses Telethon to authenticate real Telegram accounts through MTProto.

### Requirements

- Account owner must authorize the connection.
- Authentication must happen through the trusted worker.
- Verification challenges must be temporary.
- Session material must remain protected locally.
- Authentication results must be reflected in Supabase.
- Failed authentication must not create an active account session.

## 6. Telegram Authentication Workflow

### 6.1 Initial account connection

1. Administrator opens Account Manager.
2. Administrator selects Add Telegram Account.
3. Dashboard creates an authentication request.
4. Worker receives the request.
5. Worker initializes a Telethon authentication client.
6. Telegram sends the applicable verification challenge.
7. Worker records safe challenge metadata.
8. Dashboard displays the challenge status.
9. Administrator submits the verification code through the protected workflow.
10. Worker validates the code through Telethon.
11. If required, the worker handles Telegram two-step verification.
12. Worker verifies successful authorization.
13. Worker persists the protected session locally.
14. Worker reports authentication success.
15. Supabase updates account status.
16. Dashboard displays the connected account.

### Sequence diagram

```mermaid
sequenceDiagram
    participant Admin
    participant Dashboard
    participant Supabase
    participant Worker
    participant Telegram

    Admin->>Dashboard: Request account connection
    Dashboard->>Supabase: Create auth request
    Worker->>Supabase: Retrieve authorized request
    Worker->>Telegram: Begin authentication
    Telegram-->>Worker: Verification challenge
    Worker->>Supabase: Update challenge status
    Admin->>Dashboard: Submit verification code
    Dashboard->>Dashboard: Validate administrator and request context
    Dashboard->>Supabase: Publish encrypted challenge ciphertext
    Worker->>Supabase: Atomically claim encrypted challenge
    Supabase-->>Worker: Ciphertext and claim nonce
    Worker->>Worker: Decrypt locally
    Worker->>Telegram: Submit verification code
    Telegram-->>Worker: Authentication result
    Worker->>Worker: Protect local session
    Worker->>Supabase: Record account status
    Dashboard-->>Admin: Show connection result
```

## 7. Authentication Request Lifecycle

Use the `telegram_auth_requests` database table.

### Suggested states

```text
created
queued
processing
awaiting_code
awaiting_password
authenticated
failed
expired
cancelled
```

### Required fields

| Field | Purpose |
|---|---|
| id | Authentication request ID |
| owner_id | Authorized administrator |
| account_id | Associated account, when created |
| worker_id | Assigned worker |
| status | Current challenge state |
| challenge_type | Verification challenge type |
| expires_at | Challenge expiration |
| attempts | Number of attempts |
| max_attempts | Attempt limit |
| created_at | Creation timestamp |
| updated_at | Last update timestamp |

Do not store plaintext verification codes or two-step passwords in ordinary authentication request records.

### Challenge rules

- Challenges must have short expiration periods.
- Challenges must be associated with the initiating administrator.
- A challenge must not be usable by another administrator.
- Cancelled challenges must be invalidated.
- Expired challenges must be rejected.
- Attempt limits must be enforced server-side.
- Challenge state transitions must be validated.

## 8. Verification Code Handling

Verification codes are sensitive authentication inputs.

### Requirements

- Accept codes only for an active challenge.
- Verify request ownership.
- Validate challenge expiration.
- Limit repeated attempts.
- Avoid storing codes permanently.
- Do not log submitted codes.
- Clear temporary input after processing.
- Prevent reuse of consumed challenges.

### Important architecture consideration

The dashboard must not communicate directly with Telegram.

Verification input must travel through the protected backend-to-worker authentication workflow.

Use short-lived, access-controlled challenge input storage.

Do not put verification codes in:

- URL parameters.
- Browser console logs.
- Analytics events.
- Application error messages.
- Persistent frontend local storage.

## 9. Two-Step Verification

Some Telegram accounts use an additional password.

### Workflow

1. Telegram indicates that two-step verification is required.
2. Worker updates challenge status.
3. Dashboard displays the additional verification requirement.
4. Administrator provides the password through a protected input.
5. Worker retrieves the short-lived input.
6. Worker submits it through Telethon.
7. Telegram confirms or rejects the authentication.
8. Temporary authentication material is cleared.

### Security requirements

- Never log passwords.
- Never store passwords in the normal account table.
- Never save passwords in the session directory as plaintext configuration.
- Never return passwords to the browser after submission.
- Enforce attempt limits.
- Clear temporary input after use.

## 10. Authentication Input Transport

**Proposed architecture:** See `TELEGRAM_AUTH_CHALLENGE_SECURITY.md`. The proposed design uses worker-public-key encryption for short-lived verification inputs between the Next.js server and local worker.

### Required properties

- TLS-protected communication.
- Authenticated administrator authorization.
- Authenticated worker retrieval.
- Challenge-bound access.
- Short expiration.
- Single-use consumption where possible.
- Restricted database permissions.
- No plaintext logging.

The proposed implementation remains unapproved and unimplemented. Supabase may store ciphertext and non-secret challenge metadata only. A normal dashboard role or ordinary worker role must not retrieve plaintext or bypass the restricted claim/consume RPCs.

### Unresolved dependencies

- Concrete worker identity and credential verification are not yet approved.
- A worker public-key registration and revocation process is not yet implemented.
- The exact HPKE runtime libraries and key compatibility tests are not yet selected.
- The 5-minute TTL and attempt limits require owner approval.

These unresolved items must not be interpreted as implementation authorization.
- No exposure through general account APIs.

### Storage approach

The initial architecture may use a dedicated protected challenge-input mechanism.

If temporary inputs are stored in PostgreSQL:

- Restrict access through RLS and narrowly scoped RPC functions.
- Do not allow ordinary dashboard queries to retrieve pending secret values.
- Allow only the authenticated worker to consume the appropriate input.
- Clear consumed and expired inputs.
- Consider application-level encryption where the threat model requires it.

The actual transport and encryption implementation must be documented and tested before production.

## 11. Telegram Session Persistence

After successful authentication, the worker must securely persist the session.

### Requirements

- Session data remains local.
- Session files are encrypted at rest.
- Encryption keys are stored separately.
- Filesystem permissions are restricted.
- Session contents are never exposed through APIs.
- Session material is excluded from Git.
- Backups are encrypted.

The implementation must account for Telethon's SQLite session files and any WAL, journal or temporary files.

A successful login must not be marked complete until session persistence and authorization verification succeed.

## 12. Authentication State Synchronization

Supabase stores safe account metadata.

Example:

```json
{
  "account_id": "account-uuid",
  "status": "connected",
  "phone_number_masked": "+8801******123",
  "last_authenticated_at": "2026-12-29T13:00:00Z",
  "last_connected_at": "2026-12-29T13:00:00Z"
}
```

This example is illustrative.

Do not store session strings in the account record.

Account status should be updated only after the worker verifies the actual local Telegram client state.

## 13. Logout and Revocation

### 13.1 Administrator logout

- Invalidate the application session.
- Clear secure authentication cookies through the supported Supabase flow.
- Redirect to the login page.
- Ensure protected server operations reject the expired session.

Administrator logout must not automatically disconnect Telegram accounts.

### 13.2 Worker revocation

- Revoke worker credentials.
- Reject future worker authentication.
- Stop new job claims.
- Signal safe shutdown where possible.
- Preserve execution records.

### 13.3 Telegram account disconnection

- Stop new jobs for the account.
- Disconnect its client.
- Invalidate or remove its local session.
- Update Supabase status.
- Record an audit event.

Where appropriate, use Telegram's own session management to revoke the session remotely.

## 14. Authentication Failure Handling

| Failure | Required behavior |
|---|---|
| Invalid administrator credentials | Reject login |
| Expired administrator session | Require reauthentication |
| Unauthorized administrator | Deny dashboard access |
| Invalid worker credential | Reject worker request |
| Revoked worker credential | Stop worker operations |
| Expired enrollment challenge | Reject enrollment |
| Invalid Telegram code | Report safe challenge error |
| Expired Telegram challenge | Require new authentication |
| Invalid two-step password | Allow only controlled attempts |
| Session persistence failure | Do not mark account connected |
| Telegram authorization revoked | Mark account reauthentication required |
| Backend unavailable | Pause sensitive operations |

Do not expose internal stack traces or sensitive authentication details to users.

## 15. Authentication Rate Limits

Apply controlled limits to:

- Administrator login attempts.
- Worker enrollment attempts.
- Worker authentication failures.
- Telegram account authentication attempts.
- Verification-code attempts.
- Two-step verification attempts.
- Authentication challenge creation.

Rate limits must be enforced server-side.

Repeated failures should trigger temporary blocking or additional verification where appropriate.

Do not use unlimited retries.

## 16. Database Security

Authentication-related tables must have RLS enabled.

### `telegram_auth_requests`

Only authorized administrator operations may create or inspect appropriate request metadata.

The worker must only access requests assigned to its authenticated identity and permitted scope.

### Temporary authentication inputs

Access must be restricted to dedicated secure functions.

Ordinary frontend clients must not have direct unrestricted SELECT access.

### Worker credentials

Do not store reusable worker secrets in plaintext in generally accessible tables.

Use an appropriate credential verification and revocation design.

### Audit logs

Record:

- Authentication request created.
- Challenge issued.
- Verification attempted.
- Authentication succeeded.
- Authentication failed.
- Challenge expired.
- Challenge cancelled.
- Worker enrolled.
- Worker revoked.
- Account disconnected.

Never record the secret values themselves.

## 17. Frontend Requirements

### Administrator login page

Must include:

- Email input.
- Password input.
- Sign-in button.
- Loading state.
- Validation feedback.
- Authentication error feedback.

### Telegram account authentication interface

Must include:

- Account connection status.
- Authentication progress.
- Verification code input when needed.
- Two-step password input when needed.
- Challenge expiration information.
- Retry or restart action.
- Cancel authentication action.

### Worker interface

Must include:

- Worker enrollment status.
- Authentication status.
- Credential status.
- Last successful heartbeat.
- Revocation status.

### UX security

- Never prefill sensitive credentials.
- Do not reveal secrets in error messages.
- Clear temporary authentication inputs when appropriate.
- Use masked account information.
- Prevent duplicate authentication submissions.

## 18. Testing Requirements

### Administrator tests

- Successful login.
- Invalid login.
- Session expiration.
- Unauthorized route access.
- Logout.
- Session refresh.

### Worker tests

- Valid worker authentication.
- Invalid worker authentication.
- Revoked credential.
- Invalid worker identity.
- Expired enrollment challenge.
- Unauthorized RPC access.

### Telegram authentication tests

- Successful code verification.
- Invalid code.
- Expired challenge.
- Two-step verification.
- Incorrect password.
- Cancelled authentication.
- Session persistence failure.
- Reauthentication requirement.

### Security tests

- Verification input leakage.
- Cross-owner challenge access.
- Unauthorized challenge consumption.
- Worker impersonation.
- Replay of consumed challenge.
- Secret exposure through logs.
- Unauthorized session file access.

## 19. Acceptance Criteria

Authentication is MVP-ready when:

- Administrator login works securely.
- Public registration is disabled.
- Dashboard authorization is enforced server-side.
- Worker authentication is independent.
- Worker identity is verified.
- Worker credentials are revocable.
- Telegram authentication is handled by Telethon.
- Verification challenges expire.
- Two-step verification works securely.
- Authentication inputs are protected.
- Session persistence is secure.
- Telegram sessions remain outside Supabase plaintext storage.
- Logout and revocation work.
- Authentication events are auditable.
- Automated authentication tests pass.

## 20. Final Authentication Principle

SAGA Engine must treat administrator credentials, worker credentials and Telegram account sessions as three separate security assets.

**No authentication domain may silently inherit the authority of another.**

Every authentication request must be verified, scoped, temporary where appropriate, auditable and revocable.