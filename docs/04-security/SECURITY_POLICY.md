# SAGA Engine — Security Policy

**Document:** SECURITY_POLICY.md  
**Project:** SAGA Engine  
**Security Classification:** Internal  
**Version:** 1.0  
**Status:** Mandatory Engineering Specification

---

## 1. Purpose

This document establishes the security standards and requirements for SAGA Engine.

SAGA Engine handles sensitive information, including:

- Telegram account metadata.
- Telegram authentication information.
- Telegram session credentials.
- Campaign messages.
- Group and channel metadata.
- Worker authentication credentials.
- Administrative activity.
- Execution history.

The application must protect this information against unauthorized access, disclosure, modification, misuse and loss.

Security is a core architectural requirement, not an optional feature.

## 2. Security Objectives

SAGA Engine must maintain:

### 2.1 Confidentiality

Sensitive information must only be accessible to authorized components and users.

### 2.2 Integrity

Campaigns, account information, job states and execution records must not be modified by unauthorized actors.

### 2.3 Availability

The system must recover safely from application crashes, worker interruptions and temporary backend outages.

### 2.4 Accountability

Sensitive operations must be auditable.

### 2.5 Least privilege

Every component must receive only the permissions required to perform its responsibilities.

## 3. Security Architecture

```mermaid
flowchart TD
    A[Administrator]
    A --> B[Next.js Dashboard]

    B --> C[Supabase Authentication]
    B --> D[Authorized Server Operations]

    D --> E[PostgreSQL + RLS]

    F[Local Docker Worker]
    F --> G[Restricted Worker Identity]
    G --> E

    F --> H[Encrypted Local Session Storage]
    H --> I[Telegram MTProto]

    E --> J[Audit Logs]
    F --> J
```

### Security boundaries

The system has four primary security boundaries:

1. Browser and frontend.
2. Next.js server and Supabase.
3. Local Docker worker and Supabase.
4. Local session storage and Telegram.

Sensitive information must not cross these boundaries without an explicitly designed secure mechanism.

## 4. Threat Model

The development team must consider the following threats.

| Threat | Potential impact | Required protection |
|---|---|---|
| Unauthorized dashboard access | Account and campaign compromise | Strong authentication |
| Database exposure | Sensitive information leakage | RLS and restricted access |
| Telegram session theft | Telegram account compromise | Encryption and filesystem protection |
| Secret leakage | Backend compromise | Secret management |
| Malicious API requests | Unauthorized operations | Server-side validation |
| Duplicate job execution | Duplicate messages | Atomic job claiming |
| Worker compromise | Unauthorized execution | Least privilege and isolation |
| Browser data exposure | Session or credential leakage | Never expose sessions |
| Dependency vulnerability | Application compromise | Dependency auditing |
| Backup theft | Long-term data exposure | Encrypted backups |
| Log leakage | Information disclosure | Sanitized logging |
| Cross-account access | Unauthorized account operations | Ownership validation |

Security controls must be tested, not merely documented.

## 5. Administrator Authentication

SAGA Engine is initially a single-administrator application.

### Requirements

- Dashboard routes must require authentication.
- Administrative operations must require an authenticated administrator.
- Public registration must be disabled.
- Administrative access must be explicitly provisioned.
- Unauthorized users must not access private application data.
- Authentication failures must be logged safely.
- Sessions must be handled securely.

### Session security

Use secure authentication cookies where supported.

Production cookies should use:

- `HttpOnly`
- `Secure`
- Appropriate `SameSite` policy.

Do not store long-lived administrator access tokens in browser local storage.

### Authorization

Authentication alone does not grant permission to perform every operation.

Sensitive operations must verify administrative authorization on the server.

## 6. Supabase Security

Supabase is responsible for application data persistence and backend authorization.

### 6.1 Row Level Security

Enable RLS on all application tables containing private or administrative information.

Required protection includes:

- Profiles.
- Telegram accounts.
- Telegram groups.
- Account-group relationships.
- Authentication requests.
- Message templates.
- Message versions.
- Campaigns.
- Campaign targets.
- Delivery jobs.
- Delivery logs.
- Worker instances.
- Audit logs.

### 6.2 Ownership validation

Every user-owned record must be scoped to its owner.

Database relationships must prevent cross-owner references.

A user must not be able to associate:

- Another owner's Telegram account.
- Another owner's group.
- Another owner's campaign.
- Another owner's delivery job.

### 6.3 Restricted database functions

Sensitive database functions must:

- Verify the caller's identity.
- Validate ownership.
- Validate state transitions.
- Restrict executable operations.
- Avoid trusting caller-supplied worker identity.
- Use safe transaction boundaries.

Where `SECURITY DEFINER` is required, explicitly set a safe `search_path`, fully qualify referenced objects, revoke unnecessary default execution privileges and grant access only to intended roles.

### 6.4 Service role protection

The Supabase service-role key must never be exposed to browser code.

It must never use a `NEXT_PUBLIC_` environment variable.

Do not include privileged credentials in:

- Client-side bundles.
- Browser responses.
- Public source maps.
- Repository files.
- Frontend logs.

## 7. Worker Authentication and Authorization

The local worker communicates with Supabase using a restricted identity.

### Requirements

- Worker identity must be server-issued or provisioned through a secure enrollment process.
- Worker credentials must be independently revocable.
- Worker authentication must be verified server-side.
- Worker ID must not be trusted merely because it appears in a JSON request.
- Worker operations must be restricted to permitted RPC functions.
- Worker credentials must not grant unrestricted administrator access.

### Worker permissions

The worker should be allowed to:

- Register its authenticated identity.
- Publish heartbeat.
- Retrieve authorized account metadata.
- Claim eligible jobs.
- Renew valid leases.
- Update owned job execution states.
- Record execution events.
- Report account and synchronization status.

It should not receive unrestricted access to:

- Administrator authentication records.
- Unrelated user data.
- Arbitrary account ownership changes.
- Security configuration.
- Other workers' credentials.

### Credential revocation

If the worker credential is compromised:

1. Revoke the credential.
2. Reject further worker requests.
3. Investigate recent activity.
4. Review affected jobs and accounts.
5. Rotate related secrets if necessary.
6. Re-enroll the trusted worker.

## 8. Telegram Session Security

Telegram sessions are among the most sensitive assets in SAGA Engine.

A stolen session may allow another party to access the associated Telegram account.

### 8.1 Storage policy

Telegram session material must remain in protected local worker storage.

It must not be stored in plaintext in Supabase.

It must not be exposed to the Next.js frontend.

### 8.2 Encryption at rest

Use authenticated encryption with a reviewed cryptographic library and an appropriate key-management design.

The encryption key must be stored separately from encrypted session data.

Possible architecture:

- Encrypted session files or encrypted session database.
- Encryption key supplied through protected worker runtime configuration.
- Strict access permissions.
- No encryption key committed to Git.

### 8.3 Telethon session considerations

Telethon's default SQLite session storage may create:

- Main session database files.
- Write-ahead log files.
- Shared-memory files.
- Journal files.

Protect all related files.

Do not assume that encrypting only the primary database file protects temporary SQLite files.

The implementation must either:

1. Use a properly encrypted session storage adapter; or
2. Ensure session storage is encrypted through a supported database encryption approach.

Do not claim session encryption is implemented until the storage mechanism and key-handling behavior have been verified.

### 8.4 Session access

- Restrict session directory permissions.
- Do not mount session volumes into unrelated containers.
- Do not expose session directories through the dashboard.
- Do not include session files in Git.
- Protect backups.
- Securely remove revoked session material.
- Do not print session contents during debugging.

### 8.5 Account revocation

When an administrator disconnects an account:

1. Stop new jobs for that account.
2. Safely disconnect its Telegram client.
3. Revoke or invalidate the local session as appropriate.
4. Remove protected local session material.
5. Update Supabase account status.
6. Record an audit event.

Where possible, the administrator should also review and revoke the relevant session through Telegram's own active-session management.

## 9. Telegram Authentication Security

Authentication must be handled through a controlled challenge workflow.

### Requirements

- Verification codes must never be logged.
- Two-step verification passwords must never be logged.
- Challenge records must expire.
- Authentication requests must be bound to an authorized administrator.
- The worker must verify challenge ownership.
- Cancelled challenges must not be reusable.
- Authentication attempts must be rate-limited.
- Authentication input must not be stored in plaintext unnecessarily.

### Browser restrictions

The browser must never receive:

- Telegram session strings.
- Session database files.
- Encryption keys.
- Long-lived worker credentials.
- Raw authentication secrets.

Authentication codes and two-step passwords should be handled through short-lived, access-controlled operations.

## 10. Application Security

The Next.js application must follow secure development practices.

### Input validation

Validate all user input on the server.

Use a schema validation library such as Zod.

Validate:

- Account identifiers.
- Group identifiers.
- Campaign identifiers.
- Message content.
- Authentication requests.
- Pagination parameters.
- Scheduling values.
- State transition requests.

Client-side validation is useful for usability but is not a security boundary.

### API security

Every sensitive API route must:

- Authenticate the request.
- Verify authorization.
- Validate input.
- Apply appropriate rate limits.
- Avoid exposing internal errors.
- Return only necessary information.

### XSS protection

- Avoid unsafe HTML rendering.
- Sanitize user-controlled rich text where HTML is supported.
- Use framework protections.
- Do not insert untrusted content into raw HTML.

### CSRF protection

Sensitive cookie-authenticated state-changing operations must have appropriate CSRF protections.

Use secure cookie settings, origin validation and framework-supported protections where applicable.

### SQL injection

Use parameterized queries and supported database clients.

Never construct SQL by concatenating untrusted user input.

### SSRF

If future features fetch external URLs, validate destinations and block access to private, loopback and internal network addresses.

Do not add arbitrary server-side URL fetching without a defined security requirement.

## 11. Secret Management

Secrets must be managed through protected environment configuration or a dedicated secret-management solution.

### Sensitive values

Examples include:

- Supabase service-role key.
- Worker authentication credentials.
- Telegram API credentials.
- Session encryption keys.
- Any future integration secrets.

### Environment files

Use:

```text
.env.example
.env.local
.env.worker
```

Rules:

- `.env.example` contains placeholders only.
- Real `.env` files must be ignored by Git.
- Production credentials must not be committed.
- Secrets must not appear in screenshots or public issue reports.
- Rotate credentials if exposure is suspected.

### Frontend environment variables

Only intentionally public values may use the `NEXT_PUBLIC_` prefix.

Never use this prefix for:

- Service-role keys.
- Telegram API secrets.
- Worker credentials.
- Session encryption keys.

## 12. Docker and Host Security

The worker runs on a Windows 11 host through Docker Desktop.

### Requirements

- Use trusted base images.
- Pin image versions.
- Run the container as a non-root user where practical.
- Avoid privileged container mode.
- Avoid mounting the Docker socket.
- Mount only required directories.
- Restrict filesystem write access.
- Protect environment files.
- Keep Docker Desktop and WSL2 updated.
- Restrict host access to the session volume.

### Network restrictions

The worker requires outbound connectivity to:

- Supabase.
- Telegram services.
- Approved infrastructure endpoints.

It does not require a publicly accessible inbound worker API for the MVP.

Do not expose unnecessary worker ports.

### Container isolation

The worker must not accept commands from arbitrary external clients.

Only authenticated, authorized backend instructions and validated internal operations may initiate work.

## 13. Logging and Data Protection

Logs must support debugging without exposing secrets.

### Prohibited log contents

Never log:

- Telegram session strings.
- Encryption keys.
- Passwords.
- Verification codes.
- Supabase privileged credentials.
- Complete authentication payloads.

Avoid logging full phone numbers and unnecessary personal data.

### Safe logging

Use structured logs with:

- Timestamp.
- Component.
- Event type.
- Severity.
- Job ID.
- Account ID.
- Worker ID.
- Sanitized error code.

Message contents should not be logged by default.

## 14. Audit Logging

Sensitive operations must generate audit records.

Examples:

- Administrator login.
- Account added.
- Account disconnected.
- Group synchronization requested.
- Campaign created.
- Campaign approved.
- Campaign cancelled.
- Worker enrolled.
- Worker credential revoked.
- Job manually reconciled.
- Security configuration changed.

Audit records should contain:

- Event ID.
- Actor identity.
- Action.
- Target record.
- Timestamp.
- Safe metadata.
- Outcome.

Audit records must not contain authentication secrets.

Ordinary administrators must not be able to silently rewrite audit history.

## 15. Backup Security

Backups may contain sensitive information.

### Requirements

- Encrypt backups.
- Restrict backup access.
- Protect encryption keys separately.
- Avoid uploading raw session files to public cloud storage.
- Test restoration.
- Define retention periods.
- Remove obsolete backups securely.

The database backup strategy and local session backup strategy must be documented separately.

## 16. Dependency Security

All application dependencies must be reviewed and maintained.

### Next.js dependencies

- Use supported versions.
- Monitor security advisories.
- Run package audits.
- Remove unused dependencies.
- Review major version changes.

### Python dependencies

- Pin production dependency versions.
- Use trusted package sources.
- Audit dependency vulnerabilities.
- Avoid installing arbitrary Git dependencies.
- Review Telethon and cryptography updates.

### Docker images

- Use trusted official or verified images.
- Pin image tags or digests where appropriate.
- Rebuild periodically.
- Review base image vulnerabilities.

## 17. Rate Limiting and Abuse Prevention

SAGA Engine must enforce operational limits.

### Dashboard

Apply limits to:

- Login attempts.
- Authentication requests.
- Campaign creation.
- Campaign approval.
- Account connection requests.
- Sensitive administrative operations.

### Worker

Apply controls to:

- Job claiming.
- Account concurrency.
- Telegram operations.
- Reconnection attempts.
- Group synchronization.
- Authentication attempts.

### Platform compliance

The application must not:

- Send unsolicited spam.
- Automate unauthorized messaging.
- Bypass Telegram restrictions.
- Evade FloodWait.
- Rotate accounts to evade restrictions.
- Circumvent platform safety mechanisms.

All campaign operations must be explicitly approved and directed to authorized targets.

## 18. Incident Response

Security incidents must be handled systematically.

### Incident categories

- Administrator credential compromise.
- Worker credential compromise.
- Telegram session exposure.
- Database unauthorized access.
- Secret leakage.
- Malicious campaign execution.
- Unexpected account activity.
- Backup exposure.

### Response process

1. Identify the incident.
2. Contain the affected component.
3. Revoke compromised credentials.
4. Disable affected worker or account operations.
5. Review relevant audit records.
6. Determine affected data and accounts.
7. Restore trusted state if necessary.
8. Rotate exposed secrets.
9. Verify system integrity.
10. Document the incident and corrective actions.

### Emergency stop

SAGA Engine must provide a way to stop new execution immediately.

Emergency stop must:

- Prevent new job claims.
- Prevent new campaign execution.
- Signal the worker to stop safely.
- Preserve execution records.
- Avoid blindly interrupting already submitted external operations.

## 19. Security Testing

Security must be included in the development lifecycle.

### Required checks

- RLS policy tests.
- Authorization tests.
- Worker identity verification.
- Cross-owner access tests.
- Secret leakage tests.
- Session encryption tests.
- API validation tests.
- Authentication abuse tests.
- Dependency audits.
- Docker configuration review.
- Audit log integrity tests.

### Before production

The team must review:

- All database policies.
- All privileged RPC functions.
- All environment variables.
- Worker credentials.
- Session storage.
- Authentication flows.
- Backup protection.
- Publicly exposed routes.
- Deployment configuration.

## 20. Security Acceptance Criteria

The application cannot be considered production-ready until:

- Administrator authentication is enforced.
- Public registration is disabled.
- RLS is enabled and tested.
- Privileged keys remain server-side.
- Worker identity is verified.
- Worker permissions are restricted.
- Telegram sessions are protected at rest.
- Session encryption and key management are verified.
- Authentication secrets are never logged.
- Docker does not expose unnecessary services.
- Job ownership is validated.
- Duplicate execution protections are implemented.
- Unknown outcomes are handled safely.
- Audit logging works.
- Backup protection is configured.
- Dependency security checks pass.
- Emergency stop is tested.

## 21. Security Development Rules

Every developer and coding agent working on SAGA Engine must follow these rules:

1. Never commit real secrets.
2. Never expose Telegram sessions to frontend code.
3. Never disable RLS to solve application bugs.
4. Never use service-role credentials in browser code.
5. Never trust client-supplied ownership information.
6. Never trust worker IDs without authentication.
7. Never bypass database state validation.
8. Never blindly retry uncertain Telegram operations.
9. Never bypass Telegram platform restrictions.
10. Never silently suppress security errors.
11. Never create public worker endpoints without an approved requirement.
12. Never mark an unverified security feature as implemented.

## 22. Final Security Principle

SAGA Engine must be designed around the assumption that credentials, devices, networks and individual components can eventually be compromised.

The system must therefore use defense in depth, least privilege, encryption, verified identities, auditable operations and controlled recovery.

**The security of a Telegram account must never depend solely on the secrecy of the dashboard URL or the assumption that the local laptop is safe.**