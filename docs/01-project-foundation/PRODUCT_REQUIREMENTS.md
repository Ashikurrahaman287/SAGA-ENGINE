# SAGA Engine — Product Requirements Document (PRD)

**Project:** SAGA Engine  
**Document:** Product Requirements Document  
**Version:** 1.0  
**Status:** Initial Specification  
**Platform:** Web Dashboard + Local Telegram Worker  
**Primary User:** System Administrator

---

# 1. Purpose of This Document

This document defines the functional and non-functional requirements of SAGA Engine.

It establishes:

- What the platform must do.
- How individual features should behave.
- What administrators can and cannot do.
- How the frontend, backend, and local worker interact.
- Security and reliability expectations.
- Acceptance criteria for completed features.

All development work must follow this specification unless an approved requirement change is documented.

# 2. Product Summary

SAGA Engine is a private multi-account Telegram communication management platform.

It allows one administrator to manage multiple independently authenticated Telegram accounts, organize accessible groups, prepare messages, create communication campaigns, and monitor approved operations through a centralized dashboard.

The web application will run on Vercel, while the Telegram worker will operate locally through Docker Desktop on Windows 11 Home.

Supabase will provide the database and cloud backend services.

# 3. Product Goals

The product must achieve the following:

| ID | Goal | Priority |
|---|---|---|
| PG-01 | Centralized multi-account management | Critical |
| PG-02 | Secure Telegram authentication and session management | Critical |
| PG-03 | Group discovery and organization | Critical |
| PG-04 | Message creation and management | High |
| PG-05 | Campaign creation and execution | Critical |
| PG-06 | Local worker integration | Critical |
| PG-07 | Execution monitoring | High |
| PG-08 | Operational reporting | Medium |
| PG-09 | Audit logging and security controls | Critical |
| PG-10 | Reliable job processing and recovery | Critical |

# 4. User Roles and Permissions

## 4.1 Administrator

The initial product supports one administrator.

The administrator has permission to:

- Access the private dashboard.
- Add and authenticate Telegram accounts.
- View and manage connected accounts.
- Discover and organize accessible groups.
- Create and manage messages.
- Create and configure campaigns.
- Review and approve campaign execution.
- Monitor delivery jobs.
- View reports and activity history.
- Configure system settings.
- Stop active campaign processing.

## 4.2 System Worker

The worker is a backend service, not a human user.

It can:

- Authenticate with the backend using restricted credentials.
- Retrieve eligible jobs.
- Claim jobs atomically.
- Access authorized local Telegram sessions.
- Validate account and target permissions.
- Execute permitted Telegram operations.
- Report execution results.
- Update worker heartbeat information.

The worker must not have unrestricted administrative access to the entire application.

# 5. Functional Requirements

## 5.1 Authentication and Dashboard Access

**Module ID:** AUTH

| ID | Requirement | Priority |
|---|---|---|
| AUTH-01 | The system must provide a private administrator login. | Critical |
| AUTH-02 | Public registration must be disabled. | Critical |
| AUTH-03 | Only the authorized administrator can access protected dashboard routes. | Critical |
| AUTH-04 | Unauthenticated users must be redirected to login. | Critical |
| AUTH-05 | The system must provide secure logout. | High |
| AUTH-06 | Authentication state must be validated server-side. | Critical |
| AUTH-07 | Administrative sessions must follow secure expiration and refresh policies. | High |

**Acceptance criteria:**

- An unauthorized user cannot access protected dashboard data.
- Refreshing a valid authenticated session does not unnecessarily log out the administrator.
- Logout invalidates the application session.
- No service-role credentials are exposed to the browser.

## 5.2 Overview Dashboard

**Module ID:** DASH

| ID | Requirement | Priority |
|---|---|---|
| DASH-01 | Display the total number of registered Telegram accounts. | High |
| DASH-02 | Display connected and disconnected account counts. | High |
| DASH-03 | Display the number of registered groups. | High |
| DASH-04 | Display campaign statistics. | High |
| DASH-05 | Display successful and failed job statistics. | High |
| DASH-06 | Display local worker health. | Critical |
| DASH-07 | Display recent system activities. | Medium |
| DASH-08 | Refresh relevant operational information without requiring a full page reload. | Medium |

**Acceptance criteria:**

- Dashboard figures must come from actual database records.
- Worker status must be based on heartbeat freshness, not simply the last saved status.
- Unavailable worker status must be clearly distinguishable from a healthy worker.
- Loading, empty, and error states must be implemented.

## 5.3 Telegram Account Management

**Module ID:** ACC

| ID | Requirement | Priority |
|---|---|---|
| ACC-01 | Allow the administrator to add an account. | Critical |
| ACC-02 | Support Telegram phone-number authentication. | Critical |
| ACC-03 | Support verification-code authentication. | Critical |
| ACC-04 | Support two-step verification when required. | High |
| ACC-05 | Store account metadata. | High |
| ACC-06 | Display account connection status. | Critical |
| ACC-07 | Allow an account to be disconnected. | High |
| ACC-08 | Allow an account session to be removed or revoked. | Critical |
| ACC-09 | Display relevant authentication and connection errors. | High |
| ACC-10 | Prevent unauthorized session reuse. | Critical |

**Required account information:**

- Internal account ID
- Display name
- Telegram username, when available
- Telegram user ID
- Masked phone number
- Connection status
- Last successful connection
- Session creation date
- Last activity

**Acceptance criteria:**

- An account cannot be marked connected without successful authentication.
- Each account must have an independently managed session.
- Session credentials must remain outside frontend-accessible storage.
- Removing an account must invalidate or securely remove its local session as appropriate.
- Authentication failures must not expose verification codes or sensitive credentials in logs.

## 5.4 Group Management

**Module ID:** GRP

| ID | Requirement | Priority |
|---|---|---|
| GRP-01 | Retrieve groups accessible to authenticated accounts. | Critical |
| GRP-02 | Store group metadata. | High |
| GRP-03 | Associate groups with one or more authorized accounts where applicable. | Critical |
| GRP-04 | Search groups. | Medium |
| GRP-05 | Filter groups by account. | High |
| GRP-06 | Organize groups using categories or tags. | Medium |
| GRP-07 | Enable or disable groups as campaign targets. | High |
| GRP-08 | Refresh group information. | Medium |
| GRP-09 | Detect inaccessible or unavailable targets. | High |

**Group information:**

- Internal group ID
- Telegram chat ID
- Group title
- Group username, if available
- Group type
- Associated accounts
- Permission status
- Last synchronization time
- Campaign eligibility status

**Acceptance criteria:**

- Only groups discovered through authorized account access may be registered.
- Group access must be revalidated before campaign execution.
- Inaccessible groups must not silently remain eligible targets.
- Group synchronization must not create duplicate records for the same Telegram chat.

## 5.5 Message Studio

**Module ID:** MSG

| ID | Requirement | Priority |
|---|---|---|
| MSG-01 | Allow the administrator to create a message. | Critical |
| MSG-02 | Allow messages to be edited. | Critical |
| MSG-03 | Allow messages to be deleted or archived. | High |
| MSG-04 | Save reusable message templates. | High |
| MSG-05 | Provide a message preview. | High |
| MSG-06 | Support Telegram-compatible text formatting. | High |
| MSG-07 | Display message character information where relevant. | Medium |
| MSG-08 | Prevent empty messages from being used in campaigns. | Critical |
| MSG-09 | Preserve message versions or update history where practical. | Medium |

**Acceptance criteria:**

- The administrator can save and reopen a message.
- Preview content must accurately reflect the message that will be submitted.
- Invalid or unsupported formatting must be handled safely.
- A campaign must use a defined message version so later edits do not unexpectedly change an already approved campaign.

## 5.6 Campaign Management

**Module ID:** CMP

| ID | Requirement | Priority |
|---|---|---|
| CMP-01 | Create a campaign. | Critical |
| CMP-02 | Edit draft campaigns. | High |
| CMP-03 | Select a message or message version. | Critical |
| CMP-04 | Select authorized Telegram accounts. | Critical |
| CMP-05 | Select eligible groups. | Critical |
| CMP-06 | Display a campaign summary before execution. | Critical |
| CMP-07 | Require explicit administrator confirmation. | Critical |
| CMP-08 | Create durable delivery jobs after approval. | Critical |
| CMP-09 | Allow draft campaigns to be deleted or archived. | Medium |
| CMP-10 | Support campaign cancellation. | High |
| CMP-11 | Prevent accidental duplicate campaign execution. | Critical |
| CMP-12 | Display campaign progress. | High |

**Campaign information:**

- Campaign ID
- Campaign name
- Message version
- Selected accounts
- Selected groups
- Campaign status
- Creation time
- Approval time
- Start time
- Completion time
- Total jobs
- Successful jobs
- Failed jobs
- Cancelled jobs

**Campaign statuses:**

| Status | Meaning |
|---|---|
| Draft | Campaign is being configured. |
| Pending Approval | Campaign is awaiting administrator confirmation. |
| Queued | Approved jobs are waiting for processing. |
| Running | At least one campaign job is being processed. |
| Paused | Processing has been paused. |
| Completed | All campaign jobs have reached terminal states. |
| Cancelled | Campaign execution was cancelled. |
| Failed | Campaign encountered a terminal failure condition. |

**Acceptance criteria:**

- A campaign cannot execute without explicit approval.
- The campaign must have a valid message and eligible targets.
- Approval must create a defined, auditable execution plan.
- Campaign jobs must not be duplicated by repeated approval requests.
- Cancelling a campaign must prevent unclaimed jobs from starting where possible.
- Already submitted Telegram messages cannot be assumed reversible.

## 5.7 Execution Engine

**Module ID:** EXE

| ID | Requirement | Priority |
|---|---|---|
| EXE-01 | Process approved delivery jobs. | Critical |
| EXE-02 | Claim jobs atomically. | Critical |
| EXE-03 | Validate account availability. | Critical |
| EXE-04 | Validate group access and permissions. | Critical |
| EXE-05 | Execute permitted Telegram operations. | Critical |
| EXE-06 | Record successful execution. | Critical |
| EXE-07 | Record failures and useful error information. | Critical |
| EXE-08 | Handle Telegram rate limits and FloodWait responses. | Critical |
| EXE-09 | Support safe retry behavior. | Critical |
| EXE-10 | Prevent duplicate processing where possible. | Critical |
| EXE-11 | Respect campaign cancellation and emergency stop signals. | Critical |

**Execution requirements:**

- Every job must have a unique identifier.
- Job claims must use atomic database operations or an equivalent concurrency-safe mechanism.
- Job state transitions must be validated.
- Retry policies must distinguish transient failures from permanent failures.
- FloodWait responses must be respected.
- Ambiguous send outcomes must not trigger blind retries.
- The worker must never bypass Telegram restrictions or account-level limitations.

**Acceptance criteria:**

- Two workers cannot independently claim the same job.
- Job execution results are persisted.
- Restarting a worker does not automatically duplicate completed jobs.
- Failures are classified and recorded.
- The worker can safely resume eligible pending work after recovery.

## 5.8 Worker Management

**Module ID:** WRK

| ID | Requirement | Priority |
|---|---|---|
| WRK-01 | Run the Telegram worker locally using Docker. | Critical |
| WRK-02 | Connect to Supabase using restricted credentials. | Critical |
| WRK-03 | Maintain a worker heartbeat. | Critical |
| WRK-04 | Report worker health. | Critical |
| WRK-05 | Restart after recoverable container failures. | High |
| WRK-06 | Report processing errors. | High |
| WRK-07 | Support graceful shutdown. | High |
| WRK-08 | Support emergency processing stop. | Critical |
| WRK-09 | Prevent unauthorized worker instances from processing jobs. | Critical |

**Acceptance criteria:**

- Worker availability is visible in the dashboard.
- A stale heartbeat results in an offline or unknown status.
- Container restart does not destroy durable job records.
- The worker stops accepting new jobs during graceful shutdown.
- Worker secrets are not stored in the Git repository.

## 5.9 Reports and Activity Logs

**Module ID:** REP

| ID | Requirement | Priority |
|---|---|---|
| REP-01 | Display campaign history. | High |
| REP-02 | Display job execution history. | High |
| REP-03 | Display account activity. | Medium |
| REP-04 | Display worker activity. | Medium |
| REP-05 | Display categorized failures. | High |
| REP-06 | Maintain administrator audit logs. | Critical |
| REP-07 | Support filtering by date, account, and campaign. | Medium |

**Acceptance criteria:**

- Logs must include timestamps.
- Sensitive credentials must never be recorded.
- Administrative actions must be attributable to the administrator.
- Operational logs must distinguish between a failed job and a system-level failure.

## 5.10 System Settings and Emergency Controls

**Module ID:** SYS

| ID | Requirement | Priority |
|---|---|---|
| SYS-01 | Provide system configuration. | High |
| SYS-02 | Provide campaign safety settings. | High |
| SYS-03 | Provide emergency stop functionality. | Critical |
| SYS-04 | Configure operational retention policies. | Medium |
| SYS-05 | Display system health information. | High |
| SYS-06 | Provide account disconnection controls. | High |

**Emergency stop behavior:**

When activated:

1. The system must prevent new campaign jobs from being claimed.
2. The worker must stop initiating new Telegram operations.
3. In-flight operations must be handled according to their actual execution state.
4. The system must record the emergency stop event.
5. The dashboard must display the stopped state.

The emergency stop must not falsely report that already submitted messages were recalled.

# 6. Non-Functional Requirements

## 6.1 Security

- Enforce server-side authorization.
- Use Supabase Row Level Security.
- Keep service-role credentials server-side.
- Encrypt Telegram sessions at rest.
- Restrict local session file permissions.
- Keep secrets out of Git and application logs.
- Validate input on trusted execution boundaries.
- Protect authentication and administrative operations.
- Use secure transport for network communication.

## 6.2 Performance

- Dashboard pages should load efficiently.
- Large group lists must support pagination.
- Database queries should use appropriate indexes.
- Campaign execution must not block dashboard responsiveness.
- Long-running operations must execute in the worker rather than the browser.
- UI updates should not require unnecessary full-page reloads.

## 6.3 Reliability

- Job records must survive worker restarts.
- Job claiming must be concurrency-safe.
- Worker heartbeat must identify stale workers.
- Failures must be recoverable where safe.
- Duplicate execution must be minimized.
- Campaign status must reflect actual job states.

## 6.4 Maintainability

- Use a modular project structure.
- Separate frontend, backend, and worker responsibilities.
- Use TypeScript for the Next.js application.
- Use Python for Telegram worker services.
- Maintain database migrations.
- Write automated tests for critical functionality.
- Document architectural changes.

## 6.5 Compatibility

Initial supported environment:

- Windows 11 Home
- Docker Desktop
- Docker Compose
- Modern Chromium-based browsers
- Vercel-hosted Next.js application
- Supabase-hosted PostgreSQL

# 7. Data Requirements

The initial database design should account for these entities:

| Entity | Purpose |
|---|---|
| profiles | Administrator profile |
| telegram_accounts | Connected account metadata |
| telegram_groups | Telegram group metadata |
| account_groups | Account-to-group relationships |
| message_templates | Reusable messages |
| message_versions | Immutable message versions |
| campaigns | Campaign configuration |
| campaign_targets | Approved account and group targets |
| delivery_jobs | Durable execution jobs |
| delivery_logs | Execution outcomes |
| worker_instances | Worker registration and heartbeat |
| audit_logs | Administrative activity |

The database schema must be documented separately before implementation.

Telegram session credentials must not be stored as ordinary plaintext fields in these tables.

# 8. Core Business Rules

The following rules are mandatory:

**BR-01:** Only the authorized administrator can manage the system.

**BR-02:** Each Telegram account must be independently authenticated.

**BR-03:** Only accessible and authorized groups may be selected.

**BR-04:** Campaign execution requires explicit administrator confirmation.

**BR-05:** Campaign jobs must be durably recorded before processing.

**BR-06:** Every delivery job must have a unique identifier.

**BR-07:** Job claims must be atomic.

**BR-08:** Telegram rate limits must be respected.

**BR-09:** Sensitive session information must never be exposed to the frontend.

**BR-10:** Worker availability must be determined using heartbeat information.

**BR-11:** Repeated approval requests must not create duplicate jobs.

**BR-12:** Cancellation must prevent unclaimed work from executing where possible.

**BR-13:** The system must not support unsolicited bulk messaging, spam, or restriction evasion.

**BR-14:** The administrator must be able to stop campaign processing.

**BR-15:** Execution history must be auditable.

# 9. Important Edge Cases

The development team must account for these situations:

| Scenario | Expected Behavior |
|---|---|
| Laptop shuts down | Worker becomes unavailable; jobs remain durable. |
| Docker stops | Worker heartbeat becomes stale. |
| Internet disconnects | Worker reports connection failure and recovers safely. |
| Telegram account expires | Account is marked unavailable; affected jobs are not blindly retried. |
| Telegram FloodWait occurs | Respect the specified waiting period. |
| Group becomes inaccessible | Mark target unavailable and record the failure. |
| Worker crashes during processing | Reconcile job state before retrying. |
| Administrator cancels campaign | Prevent eligible unclaimed jobs from starting. |
| Duplicate approval request | Return the existing campaign execution result. |
| Supabase temporarily unavailable | Avoid unsafe processing and recover when connectivity returns. |
| Telegram send result is ambiguous | Reconcile before retrying to minimize duplicate messages. |
| Session file is missing | Mark account as requiring reauthentication. |

# 10. MVP Scope

The first release must focus on the following features.

| Module | MVP Requirement |
|---|---|
| Authentication | Private administrator login |
| Dashboard | Core system overview |
| Accounts | Multiple account authentication and management |
| Groups | Group discovery and organization |
| Messages | Text message creation and preview |
| Campaigns | Campaign creation and approval |
| Worker | Local Docker worker |
| Execution | Durable job processing |
| Monitoring | Worker and campaign status |
| Logs | Basic execution and audit history |
| Security | Session protection and access controls |

Advanced scheduling, media campaigns, multiple administrators, and external worker hosting are not required for MVP.

# 11. Acceptance Criteria for MVP

The MVP is ready for acceptance when all of the following are demonstrated:

- [ ] Administrator can securely log in.
- [ ] Unauthorized users cannot access the dashboard.
- [ ] Multiple Telegram accounts can be authenticated.
- [ ] Telegram sessions remain protected.
- [ ] Accessible groups can be discovered.
- [ ] Groups can be organized and filtered.
- [ ] Text messages can be created and saved.
- [ ] Campaigns can be configured.
- [ ] Campaign targets can be reviewed before execution.
- [ ] Campaign execution requires confirmation.
- [ ] Approved jobs are saved in Supabase.
- [ ] Local Docker worker can claim and process jobs.
- [ ] Execution results are stored.
- [ ] Campaign progress is displayed correctly.
- [ ] Worker interruptions are detected.
- [ ] Pending work survives worker restarts.
- [ ] Emergency stop works.
- [ ] Critical security tests pass.
- [ ] No sensitive credentials are exposed in the repository or frontend.

# 12. Future Product Considerations

Potential future enhancements include:

- Advanced campaign scheduling.
- Rich media message support.
- More detailed analytics.
- Multiple worker instances.
- Advanced queue infrastructure.
- Additional notification integrations.
- More granular access permissions.
- Additional administrative users.

These features must not delay the completion of the initial MVP.

# 13. Requirement Change Management

Any proposed change to this document must:

1. Identify the affected requirement.
2. Explain the reason for the change.
3. Identify security or architectural implications.
4. Update related documentation.
5. Be reviewed before implementation.

Changes must be reflected in the project documentation and development status.

---

# Final Product Requirement Statement

SAGA Engine must deliver a secure, private, administrator-controlled platform for managing authorized Telegram accounts and organizing legitimate communication operations.

The product must prioritize security, accountability, reliability, and controlled execution over unrestricted automation or unnecessary complexity.