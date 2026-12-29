# ADR-005: Telegram Session Security

- **Project:** SAGA Engine
- **Status:** Accepted
- **Decision Date:** 2026-12-29
- **Decision Owner:** Project Administrator
- **Decision Category:** Security and Credential Management

---

## 1. Context

SAGA Engine manages authenticated Telegram user accounts through Telethon.

Each authenticated account has session material that may allow continued access without repeating the full login process.

If an attacker obtains an active session, they may gain unauthorized access to the associated Telegram account.

The project therefore needs a security architecture that protects:

- Telegram session files.
- Session metadata.
- Encryption keys.
- Temporary authentication information.
- Session backups.
- SQLite auxiliary files.
- Worker configuration and credentials.

The initial deployment runs on a Windows 11 laptop using Docker Desktop.

## 2. Decision

Telegram session material will be stored locally under the control of the Python worker.

Session material must:

1. Never be stored in plaintext in Supabase.
2. Never be exposed to the Next.js browser.
3. Never be committed to GitHub.
4. Be protected at rest using an explicitly verified encryption approach.
5. Be accessible only to the worker process and authorized administrator.
6. Be backed up only through a protected backup procedure.
7. Be revocable and removable through controlled account-management operations.

Encryption keys must be stored separately from encrypted session data.

## 3. Security Architecture

```mermaid
flowchart TD
    A[Administrator] --> B[Next.js Dashboard]
    B --> C[Supabase]

    C --> D[Protected Authentication Request]
    D --> E[Local Python Worker]

    E --> F[Telethon Client]
    F --> G[Telegram MTProto]

    E --> H[Session Security Layer]
    H --> I[Protected Local Session Storage]
    J[Separate Encryption Key Storage] --> H

    I --> K[Encrypted Backup]
```

Supabase stores account metadata and authentication-request status, not raw Telegram session contents.

## 4. Session Storage

Telethon commonly uses SQLite-backed session storage.

The implementation must account for:

- Main session database files.
- Write-ahead log files.
- Shared-memory files.
- Journal files.
- Temporary files.
- Session exports.
- Backup copies.

The worker must use a dedicated persistent storage location.

Example:

```text
/app/data/
    sessions/
        account-<internal-id>/
    logs/
    temporary/
```

Real phone numbers or other unnecessary personal identifiers should not be used as filesystem directory names.

## 5. Encryption at Rest

Telethon's ordinary SQLite session format must not be assumed to provide encryption.

The project must select and verify a suitable protection mechanism before production deployment.

Acceptable approaches may include:

- A vetted encrypted storage layer.
- An encrypted filesystem or volume.
- A verified session-storage implementation that encrypts the complete persisted session state.

The selected implementation must account for SQLite WAL, SHM, journal files, temporary files and backups.

Simply encrypting the main `.session` file while SQLite is actively writing is not an acceptable protection strategy.

If the chosen approach requires temporary plaintext session files during execution, those files must be held in a tightly restricted runtime location, with a documented lifecycle and cleanup strategy.

The implementation must not claim that session data is encrypted at rest until this behavior has been verified.

## 6. Encryption Key Management

Encryption keys must be independent of encrypted session data.

Requirements:

- Generate cryptographically strong keys.
- Do not hardcode keys in source code.
- Do not commit keys to GitHub.
- Do not store keys beside encrypted backups.
- Restrict access to the worker process.
- Document key rotation.
- Document recovery requirements.
- Maintain a protected recovery copy where appropriate.

A lost encryption key may make the corresponding session backups unrecoverable.

The administrator must understand this risk before enabling production backups.

## 7. Windows and Docker Protection

The host machine is part of the security boundary.

Requirements:

- Use a protected Windows administrator account.
- Keep Windows security updates current.
- Enable available device or full-disk encryption where supported.
- Restrict access to the Docker data directory.
- Avoid sharing session directories with unrelated containers.
- Do not mount the Docker socket into the worker container.
- Avoid unnecessary published ports.
- Restrict container filesystem permissions.
- Keep Docker Desktop updated.
- Protect the host against unauthorized physical access.

Windows 11 Home may have device-encryption availability dependent on hardware and configuration. Verify actual host support rather than assuming BitLocker is available.

Docker volumes provide persistence, not automatic encryption.

## 8. Authentication Data Protection

Telegram authentication may involve:

- Phone number.
- Verification code.
- Two-step verification password.
- Temporary challenge identifiers.

These values must be handled through a protected, short-lived authentication workflow.

Requirements:

- Never log verification codes.
- Never log two-step verification passwords.
- Do not place passwords in URLs.
- Do not persist authentication secrets in ordinary delivery-job records.
- Bind challenges to the intended account and request.
- Expire challenges after a limited period.
- Clear temporary values after use.
- Avoid returning secrets to browser-accessible APIs.

## 9. Session Access Control

Only the authorized worker process should access session material during normal operation.

The dashboard may request account operations but must never retrieve the session file or raw session credentials.

The worker must validate the account identity associated with each session before use.

A session must not be silently reused for another account.

## 10. Session Backup

Session backups must be encrypted before leaving the protected runtime environment.

Backup requirements:

- Consistent backup procedure.
- Protected encryption.
- Separate key storage.
- Restricted backup access.
- Defined retention period.
- Backup integrity verification.
- Documented restoration procedure.

For SQLite-backed sessions, the backup procedure must ensure a consistent database state.

A backup must not copy an actively changing database and assume the result is valid.

The worker should use a supported SQLite backup mechanism or a controlled shutdown procedure before backup.

## 11. Session Recovery

When a session becomes corrupted or inaccessible:

1. Stop operations for the affected account.
2. Preserve relevant diagnostic information without exposing secrets.
3. Verify whether a valid protected backup exists.
4. Verify that the required encryption key is available.
5. Restore into the correct account-specific location.
6. Validate the restored session.
7. Reconnect or reauthenticate if necessary.
8. Record the recovery operation in the audit log.

If the encryption key is lost, the system must not pretend that the encrypted session can be recovered.

The administrator may need to authenticate the account again.

## 12. Session Revocation and Deletion

The administrator must be able to:

- Stop new jobs for an account.
- Disconnect its local worker session.
- Remove locally stored session material.
- Remove applicable protected backups according to retention policy.
- Revoke the Telegram authorization where required.
- Record the action in the audit log.

Deleting a local session file does not necessarily revoke the corresponding Telegram authorization.

The system must clearly distinguish local disconnection from Telegram-side revocation.

## 13. Logging Restrictions

Logs must never contain:

- Telegram session strings.
- Raw session database contents.
- API hashes.
- Encryption keys.
- Verification codes.
- Two-step verification passwords.
- Worker authentication tokens.

Logs may contain safe operational metadata such as:

- Internal account ID.
- Operation type.
- Result status.
- Error category.
- Timestamp.
- Correlation ID.

Logs must not expose unnecessary personal information.

## 14. Incident Response

If session material may have been exposed:

1. Stop affected account operations.
2. Isolate the affected worker environment.
3. Revoke the exposed Telegram authorization where possible.
4. Rotate compromised worker credentials.
5. Rotate affected encryption keys when appropriate.
6. Identify affected accounts and stored backups.
7. Review available audit logs.
8. Reauthenticate affected accounts.
9. Restore from verified clean backups if necessary.
10. Document the incident and remediation.

Do not resume affected account operations until the administrator has confirmed that the environment is safe.

## 15. Alternatives Considered

### Option A: Local protected session storage

Store session material on the administrator's machine with verified encryption and restricted access.

Advantages:
- Keeps raw session material outside Supabase.
- Direct control over storage.
- Fits the local Docker architecture.

Disadvantages:
- Requires careful encryption implementation.
- Depends on host security.
- Backup and recovery require additional procedures.

**Decision:** Selected.

### Option B: Plaintext sessions in Supabase

Store raw Telethon session material in ordinary database records.

Advantages:
- Easy synchronization between worker machines.
- Centralized storage.

Disadvantages:
- Increases the impact of database credential compromise.
- Exposes sensitive authentication material to cloud storage.
- Conflicts with the project's local session-custody decision.

**Decision:** Rejected.

### Option C: Plaintext local SQLite sessions

Store ordinary Telethon session files without additional protection.

Advantages:
- Simple implementation.
- Native Telethon compatibility.

Disadvantages:
- Session files can provide continued account access.
- Backups and copied files may expose account credentials.
- Filesystem access becomes a critical security boundary.

**Decision:** Not accepted as the production protection model.

## 16. Consequences

### Positive consequences

- Better control over Telegram session material.
- Reduced exposure to cloud database compromise.
- Separate encryption-key management.
- Clear backup and recovery requirements.
- Defined incident response process.

### Negative consequences

- Additional encryption implementation work.
- More complex backups.
- Encryption-key loss can prevent recovery.
- Local host security becomes essential.
- Production readiness requires verification of the complete storage lifecycle.

## 17. Acceptance Criteria

This decision is considered implemented only when:

- [ ] Session files remain outside Git.
- [ ] Session files are not stored in plaintext in Supabase.
- [ ] A suitable encryption approach has been selected.
- [ ] Encryption at rest has been tested.
- [ ] SQLite auxiliary files are protected.
- [ ] Encryption keys are stored separately.
- [ ] Session access is restricted.
- [ ] Authentication codes and passwords are never logged.
- [ ] Backups are encrypted and consistent.
- [ ] Restoration has been tested.
- [ ] Account disconnection works.
- [ ] Telegram authorization revocation is documented and tested.
- [ ] Incident response procedures are documented.
- [ ] No security control is marked complete without evidence.

## 18. Final Decision Statement

SAGA Engine will keep Telegram session material within the protected local worker environment.

Session data must be protected through a verified encryption strategy, while encryption keys remain separate from the stored session data and backups.

Supabase will store only the application metadata and operational information needed to manage connected accounts.

Session protection, recovery, revocation and incident response are mandatory production requirements.