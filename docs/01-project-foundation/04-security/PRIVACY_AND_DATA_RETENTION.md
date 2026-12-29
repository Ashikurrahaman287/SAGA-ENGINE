# SAGA Engine — Privacy and Data Retention Policy

**Document:** PRIVACY_AND_DATA_RETENTION.md  
**Project:** SAGA Engine  
**Version:** 1.0  
**Status:** Privacy and Data Governance Specification  
**Classification:** Internal

---

## 1. Purpose

This document defines the privacy and data-handling requirements for SAGA Engine.

The system processes information associated with:

- The administrator.
- Authorized Telegram accounts.
- Telegram groups and channels.
- Campaign messages.
- Delivery jobs.
- Worker operations.
- Authentication challenges.
- Application activity.

The purpose of this policy is to ensure that information is collected, stored, accessed, retained and deleted responsibly.

## 2. Privacy Principles

SAGA Engine must follow these principles:

### 2.1 Data minimization

Collect only information necessary for application functionality.

### 2.2 Purpose limitation

Use collected information only for its documented operational purpose.

### 2.3 Confidentiality

Restrict private information to authorized components.

### 2.4 Storage limitation

Do not retain information longer than necessary.

### 2.5 Accountability

Maintain records of sensitive administrative and operational actions.

### 2.6 Secure deletion

Remove information through controlled and verifiable deletion procedures.

### 2.7 Transparency

The administrator must be able to understand what the application stores and why.

## 3. Data Categories

SAGA Engine handles the following data categories.

| Category | Examples | Sensitivity |
|---|---|---|
| Administrator information | Email, profile ID | Private |
| Telegram account metadata | Account ID, username, masked phone | Sensitive |
| Telegram session material | Session database, authorization keys | Critical |
| Telegram API credentials | API ID and API hash | Critical |
| Authentication challenges | Challenge status and temporary inputs | Critical |
| Group metadata | Group ID, title, username | Private |
| Message content | Approved campaign text | Private |
| Campaign metadata | Campaign name, targets, schedule | Private |
| Delivery information | Job state, timestamps, message ID | Private |
| Worker information | Worker ID, heartbeat | Internal |
| Audit information | Administrative activity | Internal |
| Technical logs | Errors, diagnostics | Internal |

Sensitivity classifications are internal handling labels, not claims of a particular legal classification.

## 4. Data Collection Policy

### 4.1 Administrator information

Collect:

- Administrator user ID.
- Email address.
- Authentication-related metadata.
- Account creation timestamp.
- Last successful login timestamp, where available.

Do not collect unnecessary personal information.

### 4.2 Telegram account information

Collect only information necessary to manage authorized accounts.

Examples:

- Internal account record ID.
- Telegram account identifier.
- Display name.
- Username, where available.
- Masked phone number.
- Account status.
- Connection timestamps.
- Synchronization timestamps.

Do not collect unrelated private conversations or personal contact lists.

### 4.3 Group and channel information

Collect:

- Telegram conversation identifier.
- Conversation title.
- Username, where available.
- Conversation type.
- Relevant permission metadata.
- Associated account identifiers.
- Synchronization timestamps.

Do not collect full conversation histories as part of ordinary group synchronization.

### 4.4 Campaign information

Collect:

- Campaign title.
- Campaign description.
- Approved message content.
- Selected account identifiers.
- Selected target identifiers.
- Campaign approval information.
- Execution timestamps.
- Delivery outcomes.

### 4.5 Worker information

Collect:

- Worker identifier.
- Worker version.
- Worker status.
- Last heartbeat.
- Operational diagnostics.
- Registration information.

Do not collect unnecessary host-level personal information.

## 5. Data Storage Locations

SAGA Engine uses two primary storage environments.

### 5.1 Supabase

Supabase stores application metadata and operational records.

Examples:

- Administrator profile.
- Telegram account metadata.
- Group metadata.
- Campaigns.
- Delivery jobs.
- Delivery logs.
- Worker status.
- Audit logs.

### 5.2 Local Docker worker

The local worker stores protected operational material.

Examples:

- Encrypted Telegram session data.
- Temporary session-processing data.
- Protected local configuration.
- Necessary operational files.

### 5.3 Storage boundary

| Information | Supabase | Local worker |
|---|---|---|
| Account metadata | Yes | Temporary cache if needed |
| Group metadata | Yes | Temporary cache if needed |
| Campaign data | Yes | Execution copy if needed |
| Delivery jobs | Yes | Temporary processing state |
| Telegram session | No plaintext | Encrypted |
| Session encryption key | No | Protected separately |
| Telegram API hash | No public exposure | Protected runtime configuration |
| Worker credential | Restricted verification/provisioning only | Protected runtime configuration |
| Authentication challenge status | Yes | Temporary processing state |
| Temporary authentication input | Restricted protected mechanism | Temporary processing only |

Do not duplicate critical secrets across storage environments unnecessarily.

## 6. Telegram Session Privacy

Telegram session material is highly sensitive.

A session may allow access to an authenticated Telegram account.

### Mandatory requirements

- Session material must remain in protected local storage.
- Session material must be encrypted at rest.
- Encryption keys must be stored separately.
- Session data must never be returned through dashboard APIs.
- Session files must never be committed to Git.
- Session contents must never appear in logs.
- Backups must be encrypted.
- Access must be restricted to the worker process.

### SQLite protection

Where Telethon session storage uses SQLite, protection must include associated database files and temporary files.

The system must not assume that protecting only the main session database is sufficient.

## 7. Authentication Data Retention

Authentication-related information requires special handling.

### Retained information

The system may retain:

- Authentication request ID.
- Request owner.
- Challenge status.
- Creation timestamp.
- Expiration timestamp.
- Safe failure category.
- Successful authentication timestamp.

### Temporary information

Verification codes and two-step passwords must not be retained as ordinary permanent records.

If temporary storage is required:

- Restrict access.
- Apply short expiration.
- Protect the content.
- Delete after consumption.
- Delete after expiration.
- Never include secret values in audit logs.

## 8. Message Privacy

Campaign message content must be treated as private application data.

### Requirements

- Store message content only for documented campaign functionality.
- Restrict access to authorized administrators and worker execution operations.
- Do not expose content through public endpoints.
- Avoid including full message content in technical logs.
- Preserve approved campaign snapshots for reliable execution and auditability.

The system must not collect unrelated private Telegram messages.

## 9. Access Control

### Administrator

The administrator may access authorized application information through the dashboard.

### Worker

The worker may access only the data required for authorized execution.

### Database

Supabase RLS and restricted database functions must enforce access boundaries.

### Public users

No public access to private account, campaign, authentication or execution information is permitted.

## 10. Data Retention Policy

Retention periods must be configurable and documented.

The following are proposed initial retention targets. They must be reviewed before production and may be adjusted to meet operational and legal requirements.

| Data type | Proposed retention |
|---|---|
| Administrator profile | While account remains active |
| Telegram account metadata | While account is connected or retained for history |
| Encrypted Telegram session | Until disconnection or revocation |
| Temporary authentication inputs | Until consumed; maximum challenge lifetime 10 minutes |
| Authentication request metadata | 30 days |
| Group metadata | While relevant to an active account or retained campaign history |
| Campaign records | 12 months |
| Approved message snapshots | 12 months |
| Delivery jobs | 12 months |
| Delivery logs | 12 months |
| Worker heartbeat history | 30 days |
| Application technical logs | 30 days |
| Security audit logs | 12 months |
| Encrypted backups | 30 days, subject to backup policy |

These are initial targets, not automatic deletion guarantees. Implementation must include explicit cleanup jobs and verify actual deletion behavior.

## 11. Data Deletion

Deletion must be handled carefully because some records are linked to operational history.

### 11.1 Telegram account deletion

When an account is permanently removed:

1. Prevent new jobs.
2. Stop account execution.
3. Disconnect the Telegram client.
4. Invalidate the session where appropriate.
5. Remove encrypted local session material.
6. Remove or anonymize account metadata according to retention requirements.
7. Preserve required historical audit records without unnecessary personal information.
8. Record the deletion operation.

### 11.2 Campaign deletion

Campaign deletion must not silently erase important delivery history.

Use controlled deletion or archival behavior.

### 11.3 Authentication data deletion

Expired and consumed temporary authentication inputs must be deleted.

### 11.4 Audit records

Audit records may need to remain available for security and accountability.

Where appropriate, remove unnecessary personal information while preserving the integrity of the audit event.

## 12. Backup and Recovery Privacy

Backups may contain private information.

### Requirements

- Encrypt backup files.
- Restrict backup access.
- Protect backup encryption keys.
- Apply documented expiration periods.
- Delete expired backups.
- Test recovery.
- Avoid public storage locations.

### Session backup

Session backups require stricter protection than ordinary database backups.

The worker must not automatically upload plaintext session files to general-purpose cloud storage.

## 13. Data in Transit

All communication between components must use encrypted transport.

### Required communication channels

- Browser to Vercel-hosted application.
- Next.js server to Supabase.
- Worker to Supabase.
- Worker to Telegram.

Use TLS-protected communication where supported.

Never transmit authentication secrets through unsecured HTTP connections.

## 14. Data in Logs and Diagnostics

Logs must be privacy-aware.

### Prohibited log contents

- Telegram session strings.
- Verification codes.
- Two-step passwords.
- Encryption keys.
- Worker authentication secrets.
- Supabase privileged credentials.
- Unnecessary full phone numbers.
- Unnecessary complete message contents.

### Safe diagnostic information

Examples:

- Job ID.
- Account record ID.
- Error category.
- Worker ID.
- Timestamp.
- Execution status.

Log retention must follow the documented retention policy.

## 15. Data Export

The administrator may require operational exports.

Potential exportable information:

- Account metadata.
- Group metadata.
- Campaign records.
- Delivery reports.
- Audit records.

### Export requirements

- Require administrator authentication.
- Validate export permissions.
- Exclude session credentials.
- Exclude encryption keys.
- Exclude worker secrets.
- Avoid exporting temporary authentication inputs.
- Protect downloaded files.

Exports must not contain secrets simply because the administrator has dashboard access.

## 16. Privacy and Campaign Authorization

SAGA Engine is intended for controlled organizational communication.

The administrator must ensure that:

- Target conversations are appropriate.
- The account is authorized to participate.
- Communication is relevant and legitimate.
- Recipient expectations are respected.
- Platform rules are followed.
- Unnecessary personal information is not included in messages.

The application must not be used as a contact-harvesting or unsolicited bulk-messaging system.

## 17. Privacy Incident Response

Potential privacy incidents include:

- Telegram session exposure.
- Worker credential leakage.
- Database unauthorized access.
- Campaign message disclosure.
- Backup theft.
- Authentication input exposure.
- Accidental publication of environment files.

### Response procedure

1. Identify the incident.
2. Contain affected systems.
3. Revoke compromised credentials.
4. Disconnect affected Telegram accounts where necessary.
5. Review audit records.
6. Identify affected data.
7. Remove unauthorized access.
8. Restore trusted state.
9. Rotate relevant secrets.
10. Document corrective actions.

Where legally required, provide appropriate notifications to affected parties or authorities.

## 18. Privacy Settings

The dashboard should eventually provide privacy-related controls.

Potential settings:

- Data retention configuration.
- Technical log retention.
- Campaign history retention.
- Export operational records.
- Delete disconnected account data.
- Review local session storage status.
- Review backup status.

These controls must not permit deletion of active records required for system integrity without an explicit and safe workflow.

## 19. Privacy Testing

### Required tests

- RLS access restrictions.
- Session data exposure.
- Authentication input cleanup.
- Secret-free logs.
- Data export restrictions.
- Account deletion.
- Campaign archival.
- Retention cleanup.
- Backup protection.
- Cross-owner access prevention.

### Retention tests

Verify that:

- Expired authentication inputs are removed.
- Expired logs are removed.
- Eligible historical records are archived or deleted.
- Active account sessions are not accidentally deleted.
- Database relationships remain consistent after cleanup.

## 20. Privacy Acceptance Criteria

The privacy implementation is ready when:

- Data categories are documented.
- Collection is limited to necessary information.
- Storage locations are defined.
- Telegram sessions are encrypted locally.
- Authentication inputs are temporary.
- Supabase access is restricted.
- Logs are sanitized.
- Retention cleanup is implemented.
- Deletion workflows are tested.
- Backups are protected.
- Export operations exclude secrets.
- Privacy incidents can be investigated.

## 21. Final Privacy Principle

SAGA Engine must collect and retain only the information necessary to operate reliably and securely.

**Telegram sessions, authentication secrets and private account credentials must remain protected independently of ordinary campaign and operational data.**

Privacy must be enforced through application architecture, database policies, worker behavior and verified retention mechanisms—not merely through documentation.