# SAGA Engine — Backup and Recovery

**Document:** BACKUP_AND_RECOVERY.md  
**Project:** SAGA Engine  
**Version:** 1.0  
**Status:** Operational Specification  
**Classification:** Internal

---

## 1. Purpose

This document defines the backup, restoration and disaster recovery strategy for SAGA Engine.

The objective is to protect:

- Supabase database records.
- Campaign and delivery history.
- Telegram account metadata.
- Encrypted Telegram session files.
- Worker configuration.
- Encryption keys.
- Application configuration.
- Operational logs and audit records.

The backup system must prioritize confidentiality, integrity and recoverability.

A backup is not considered reliable until its restoration has been tested.

## 2. Recovery Principles

SAGA Engine follows these principles:

1. Backups must be encrypted.
2. Backup access must be restricted.
3. Database and Telegram session backups must be handled separately.
4. Encryption keys must not be stored with encrypted backups.
5. Backup operations must not interrupt active delivery jobs.
6. Restored data must be validated.
7. Recovery actions must be logged.
8. Production backups must never be used casually in development.
9. Recovery must not automatically repeat potentially completed Telegram deliveries.
10. Backup retention must follow an approved policy.

## 3. Data Classification

| Data | Storage | Backup priority |
|---|---|---|
| Administrator profile | Supabase | High |
| Telegram account metadata | Supabase | High |
| Telegram sessions | Local encrypted storage | Critical |
| Campaign records | Supabase | Critical |
| Delivery jobs | Supabase | Critical |
| Delivery logs | Supabase | High |
| Audit logs | Supabase | High |
| Message templates | Supabase | High |
| Worker configuration | Protected local storage | High |
| Encryption keys | Separate secure storage | Critical |
| Temporary authentication codes | Temporary memory only | Do not back up |

Telegram verification codes and two-factor authentication passwords must never be included in backups.

## 4. Backup Architecture

```text
                  SAGA ENGINE
                       |
          +------------+------------+
          |                         |
          v                         v
       SUPABASE                LOCAL WORKER
          |                         |
          v                         v
    Database Backup          Protected Sessions
          |                         |
          v                         v
    Encrypted Backup          Encrypted Backup
          |                         |
          +------------+------------+
                       |
                       v
              SEPARATE STORAGE
                       |
                       v
              RECOVERY PROCESS
```

Database backups and session backups must be independently recoverable.

## 5. Supabase Database Backup

### 5.1 Backup scope

The database backup should include the application data necessary to restore SAGA Engine.

Important tables include:

- `profiles`
- `telegram_accounts`
- `telegram_groups`
- `account_groups`
- `telegram_auth_requests`
- `message_templates`
- `message_versions`
- `campaigns`
- `campaign_targets`
- `delivery_jobs`
- `delivery_logs`
- `worker_instances`
- `audit_logs`

The final backup process must account for all production tables and required database objects.

### 5.2 Supabase-managed backups

Use the backup capabilities available under the selected Supabase plan.

Confirm:

- Backup frequency.
- Retention period.
- Recovery options.
- Point-in-time recovery availability.
- Database size limitations.
- Restore procedure.

Do not assume that every backup feature is included in every plan.

### 5.3 Independent database backups

Where supported and approved, maintain independent database exports.

Potential approaches:

- PostgreSQL logical backup.
- Managed database backup export.
- Approved encrypted backup automation.

Use appropriate PostgreSQL tooling and version compatibility.

A logical export should be validated before being treated as a complete recovery artifact.

### 5.4 Database backup security

- Encrypt backup files.
- Restrict access.
- Avoid public cloud-storage links.
- Do not expose database credentials.
- Maintain backup integrity checks.
- Keep production backups separate from development data.

## 6. Telegram Session Backup

Telegram sessions are among the most sensitive assets in SAGA Engine.

They can provide access to connected Telegram accounts.

### 6.1 Session storage

Session files must remain in protected local storage.

The worker must never upload raw session files to ordinary Supabase tables or public storage.

### 6.2 Encryption requirements

Before a session backup is created:

1. Stop or safely pause session modifications.
2. Ensure session data is consistent.
3. Include required SQLite database files and associated state.
4. Protect the backup with approved encryption.
5. Verify backup integrity.
6. Transfer the encrypted backup to protected storage.

### 6.3 SQLite consistency

Telethon session storage may use SQLite.

The backup mechanism must account for:

- Main database file.
- Write-ahead log.
- Shared-memory file, where applicable.
- Active database writes.

Do not simply copy an active SQLite file and assume the backup is consistent.

Use a SQLite-aware backup or a controlled quiescence process.

### 6.4 Session backup restrictions

Never:

- Email raw session files.
- Upload raw sessions to GitHub.
- Store sessions in frontend-accessible storage.
- Put encryption keys inside the session backup.
- Include session material in application logs.
- Share session archives through public links.

## 7. Encryption Key Management

### 7.1 Key separation

Encryption keys must be stored separately from encrypted session backups.

A suitable arrangement:

```text
Protected Key Storage
        |
        v
Session Encryption Key
        |
        v
Encrypted Session Archive
        |
        v
Separate Protected Backup Storage
```

### 7.2 Key requirements

- Strong cryptographic key generation.
- No hardcoded encryption keys.
- Restricted access.
- Secure recovery process.
- Key rotation support.
- Backup of recovery material.
- Access auditing.

### 7.3 Key loss

If the encryption key is permanently lost, encrypted session backups may become unrecoverable.

The recovery plan must explicitly account for this risk.

### 7.4 Key compromise

If a key is suspected to be compromised:

1. Restrict access to affected backups.
2. Investigate the incident.
3. Generate replacement key material.
4. Re-encrypt data where possible.
5. Revoke affected Telegram sessions if necessary.
6. Record the incident.

Key rotation must not destroy the only recoverable copy of existing data.

## 8. Worker Configuration Backup

Back up non-secret configuration separately from secret credentials.

Examples:

- Docker Compose configuration.
- Dockerfile.
- Worker version information.
- Configuration templates.
- Deployment instructions.
- Required directory structure.

Secret values must be stored in a protected secret-management mechanism.

Do not include real `.env.worker` files in repository backups.

## 9. Backup Schedule

The following schedule is an initial operational proposal.

Final intervals must be adjusted according to the selected Supabase plan, storage capacity and acceptable data-loss window.

| Asset | Proposed frequency |
|---|---|
| Supabase managed backup | According to plan |
| Independent database export | Daily |
| Critical configuration | After approved changes |
| Encrypted session backup | After approved session changes |
| Encryption recovery material | After key creation or rotation |
| Recovery verification | Monthly |
| Full disaster recovery exercise | Quarterly |

Backup schedules must not interfere with active worker operations.

## 10. Backup Retention

Proposed retention policy:

| Backup type | Proposed retention |
|---|---|
| Daily database backup | 14 days |
| Weekly database backup | 8 weeks |
| Monthly database backup | 6 months |
| Session backups | Until replaced and verified |
| Configuration backups | Current and previous stable versions |
| Security incident evidence | According to incident policy |

These are proposed operational targets, not legal requirements.

The administrator must approve the final retention policy.

Expired backups should be securely deleted when no longer required.

## 11. Backup Naming Convention

Use a consistent naming format.

Example:

```text
saga-db-YYYY-MM-DD-HHmm.backup

saga-session-ACCOUNT-ID-YYYY-MM-DD.enc

saga-config-YYYY-MM-DD.zip
```

Never include phone numbers, verification codes or other unnecessary personal information in filenames.

All timestamps should use a documented timezone convention, preferably UTC.

## 12. Backup Verification

A successful backup command does not prove that a backup is restorable.

Each backup should be checked for:

- File existence.
- Expected file size.
- Successful encryption.
- Integrity or checksum.
- Correct timestamp.
- Correct backup version.
- Required contents.
- Access restrictions.

For database backups, perform periodic restoration into an isolated environment.

For session backups, verify decryption and structural integrity without exposing session contents.

## 13. Recovery Scenarios

### Scenario A — Dashboard failure

Symptoms:

- Vercel deployment unavailable.
- Dashboard build failure.
- Application routes not loading.

Recovery:

1. Check Vercel deployment logs.
2. Identify the last stable deployment.
3. Roll back the dashboard.
4. Verify Supabase connectivity.
5. Test administrator authentication.

Database and session data should remain unaffected.

### Scenario B — Supabase database failure

Symptoms:

- Database unavailable.
- Corrupted or missing records.
- Database restoration required.

Recovery:

1. Stop new campaign approvals.
2. Prevent workers from claiming additional jobs.
3. Identify the latest valid backup.
4. Restore into the appropriate recovery environment.
5. Verify schema and migrations.
6. Verify RLS policies and functions.
7. Reconcile campaign and delivery states.
8. Resume worker operations only after validation.

Do not assume that every queued job is safe to execute again.

### Scenario C — Laptop failure

Symptoms:

- Hardware failure.
- Windows corruption.
- Storage failure.
- Laptop unavailable.

Recovery:

1. Obtain a replacement computer.
2. Install Windows and required updates.
3. Install Docker Desktop.
4. Clone the approved repository.
5. Restore protected worker configuration.
6. Recover encryption keys through the approved process.
7. Restore encrypted session backups.
8. Verify session integrity.
9. Re-enroll or authenticate the worker.
10. Verify account connectivity.
11. Reconcile outstanding jobs.
12. Resume controlled operations.

If session recovery fails, reconnect the Telegram account through the approved authentication workflow.

### Scenario D — Session corruption

Symptoms:

- Session cannot be opened.
- SQLite database corruption.
- Account authentication failure.

Recovery:

1. Stop the affected account's operations.
2. Preserve the corrupted session for investigation.
3. Identify the last valid backup.
4. Restore into a controlled environment.
5. Validate account identity.
6. Verify session functionality.
7. Update account status.
8. Record recovery activity.

Do not overwrite the only copy of a corrupted session before investigation.

### Scenario E — Encryption key loss

Symptoms:

- Encrypted backups cannot be decrypted.
- Key recovery is unsuccessful.

Recovery:

1. Search approved key recovery locations.
2. Verify the backup key inventory.
3. Confirm whether another authorized recovery copy exists.
4. If recovery is impossible, mark affected backups unrecoverable.
5. Re-authenticate Telegram accounts where necessary.
6. Generate new encryption material.
7. Create new verified backups.

### Scenario F — Security compromise

Symptoms:

- Worker credentials leaked.
- Encryption key exposed.
- Unauthorized administrator access.
- Telegram session compromise.

Recovery:

1. Activate emergency shutdown.
2. Stop new job processing.
3. Revoke affected credentials.
4. Review audit logs.
5. Revoke affected Telegram sessions where appropriate.
6. Secure clean infrastructure.
7. Restore trusted application configuration.
8. Verify database integrity.
9. Rotate compromised secrets.
10. Document the incident.
11. Resume operations only after approval.

### Scenario G — Accidental campaign or job deletion

Recovery:

1. Stop affected processing if necessary.
2. Identify affected campaign and job records.
3. Review audit logs.
4. Determine whether a database restoration or targeted recovery is appropriate.
5. Recover records through a controlled process.
6. Reconcile delivery outcomes.

Never recreate jobs blindly if the original jobs may already have reached Telegram.

## 14. Delivery Recovery and Reconciliation

Database recovery can create ambiguity about Telegram delivery outcomes.

For example:

- A worker submits a message to Telegram.
- Telegram accepts the operation.
- The worker crashes before recording success.
- The database still shows an unfinished job.

The system cannot safely assume that the message was not delivered.

### Required behavior

- Preserve ambiguous job states.
- Avoid automatic duplicate delivery.
- Record recovery decisions.
- Require review when necessary.
- Use available Telegram-side evidence carefully.
- Maintain an audit trail.

SAGA Engine must not promise exactly-once delivery.

## 15. Recovery Time and Data Loss Objectives

Initial proposed targets:

| Metric | Target |
|---|---|
| Dashboard recovery | Within 2 hours |
| Worker recovery | Within 4 hours |
| Database recovery | Within 4 hours, subject to backup capability |
| Maximum acceptable database data loss | 24 hours for daily independent backups |
| Session recovery | Based on last verified backup or re-authentication |

These are planning targets, not guaranteed service levels.

Actual recovery depends on hardware, provider capabilities, internet access, backup size and key availability.

## 16. Recovery Roles

The initial system has one administrator.

The administrator is responsible for:

- Authorizing recovery.
- Protecting encryption keys.
- Maintaining backups.
- Verifying restored data.
- Approving worker restart.
- Reviewing ambiguous delivery outcomes.
- Recording recovery actions.

No automated process should independently restore production sessions or resume potentially unsafe delivery jobs without appropriate validation.

## 17. Recovery Testing

Perform scheduled recovery tests.

### Monthly checks

- [ ] Verify database backup availability.
- [ ] Verify encrypted session backup availability.
- [ ] Check backup integrity.
- [ ] Verify encryption-key recovery access.
- [ ] Review backup retention.
- [ ] Confirm configuration backups.

### Quarterly exercises

- [ ] Restore a database into an isolated environment.
- [ ] Restore a test session backup using protected recovery procedures.
- [ ] Rebuild the worker container.
- [ ] Verify worker registration.
- [ ] Test recovery of a failed deployment.
- [ ] Review the recovery checklist.
- [ ] Record recovery duration and issues.

Do not use real production accounts for destructive recovery experiments.

## 18. Recovery Audit Logging

Record recovery activities.

Suggested fields:

- Recovery event ID.
- Event timestamp.
- Administrator identity.
- Recovery category.
- Affected component.
- Backup identifier.
- Recovery result.
- Validation result.
- Related incident ID.
- Notes.

Never record passwords, session contents, encryption keys or Telegram verification codes.

## 19. Disaster Recovery Checklist

Before declaring recovery complete:

- [ ] Production database is accessible.
- [ ] Database schema is correct.
- [ ] RLS policies are verified.
- [ ] Authentication works.
- [ ] Campaign records are consistent.
- [ ] Delivery jobs are reconciled.
- [ ] Ambiguous deliveries remain protected.
- [ ] Worker configuration is restored.
- [ ] Encryption keys are available.
- [ ] Telegram sessions are validated.
- [ ] Worker heartbeat is healthy.
- [ ] Audit logging is operational.
- [ ] Emergency stop works.
- [ ] Backup process is functioning.

## 20. Final Policy

SAGA Engine must maintain independently recoverable backups of its cloud database and local worker assets.

The most sensitive recovery assets are Telegram sessions and their encryption keys.

A backup strategy is incomplete if it protects encrypted files but loses the keys required to recover them.

A recovery operation is incomplete if it restores the database but creates unsafe duplicate-delivery behavior.

**Recovery is complete only when the system is secure, operational, validated and its outstanding delivery states are reconciled.**