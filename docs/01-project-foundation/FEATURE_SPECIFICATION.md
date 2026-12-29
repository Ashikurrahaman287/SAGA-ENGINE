# SAGA Engine — Feature Specification

**Document:** Feature Specification  
**Version:** 1.0  
**Status:** Initial Specification  
**Project:** SAGA Engine  
**Primary User:** System Administrator  
**Application:** Web Dashboard + Local Telegram Worker

---

# 1. Purpose

This document defines the functional behavior, screens, components, user interactions, and workflows of SAGA Engine.

It serves as the implementation reference for frontend and backend development.

Every feature should be implemented according to its defined behavior, validation rules, security requirements, and acceptance criteria.

# 2. Application Structure

## 2.1 Main Navigation

The authenticated application will use a persistent sidebar navigation.

| Navigation | Route | Purpose |
|---|---|---|
| Overview | `/dashboard` | System overview |
| Accounts | `/accounts` | Telegram account management |
| Groups | `/groups` | Group discovery and organization |
| Message Studio | `/messages` | Message creation and templates |
| Campaigns | `/campaigns` | Campaign management |
| Execution | `/execution` | Job and worker monitoring |
| Reports | `/reports` | Historical performance and logs |
| Settings | `/settings` | System configuration |

The login page will be available separately.

## 2.2 Global Application Layout

The dashboard should contain:

- Persistent sidebar.
- Top navigation bar.
- Page title and contextual description.
- Main content area.
- Worker status indicator.
- Administrator profile menu.
- Notification area.
- Responsive navigation for smaller screens.

The dashboard should not depend on the browser remaining open for background campaign execution.

## 2.3 Global UI States

All data-driven pages must support:

1. Loading state.
2. Successful data state.
3. Empty state.
4. Error state.
5. Permission-denied state where applicable.
6. Offline or unavailable service state.

No page should display fabricated operational statistics as real information.

# 3. Authentication Module

**Module:** AUTH  
**Route:** `/login`

## 3.1 Login Screen

### Interface Elements

- SAGA Engine logo.
- Application title.
- Email input.
- Password input, if password authentication is selected.
- Login button.
- Authentication error message.
- Loading indicator.

### User Workflow

1. Administrator opens the application.
2. Application checks the current authentication session.
3. If authenticated, redirect to `/dashboard`.
4. Otherwise, show the login screen.
5. Administrator submits credentials.
6. Backend validates authentication.
7. Successful authentication redirects to the dashboard.
8. Failed authentication displays a safe error message.

### Requirements

- Public registration must not be available.
- Authentication must be verified server-side.
- Login errors must not disclose sensitive account information.
- Protected routes must reject unauthorized access.

# 4. Overview Dashboard

**Module:** DASH  
**Route:** `/dashboard`

## 4.1 Dashboard Layout

### Section A — Welcome Header

Display:

- Greeting.
- Current date.
- Short system status summary.
- Quick action buttons.

Quick actions:

- Add Account.
- Create Message.
- Create Campaign.

### Section B — Statistics

Display cards for:

| Metric | Description |
|---|---|
| Total Accounts | Registered Telegram accounts |
| Connected Accounts | Accounts currently authenticated and available |
| Total Groups | Registered accessible groups |
| Total Campaigns | Campaigns created |
| Successful Jobs | Successfully completed jobs |
| Failed Jobs | Jobs ending in failure |

Each metric must come from actual database information.

### Section C — Worker Status

Display:

- Worker connection state.
- Last heartbeat.
- Worker version.
- Current processing status.
- Last reported error, if available.

Possible status labels:

- Online
- Offline
- Starting
- Stopping
- Degraded
- Unknown

A stale heartbeat must not be represented as an active worker.

### Section D — Recent Campaigns

Display:

- Campaign name.
- Status.
- Created date.
- Progress.
- Successful jobs.
- Failed jobs.

Clicking a campaign opens its details page.

### Section E — Recent Activity

Display recent administrative and system events.

Examples:

- Telegram account connected.
- Group synchronization completed.
- Campaign created.
- Campaign approved.
- Worker restarted.
- Campaign completed.

# 5. Telegram Account Manager

**Module:** ACC  
**Base Route:** `/accounts`

## 5.1 Account Listing Page

### Interface

- Page heading.
- Add Account button.
- Account search.
- Status filter.
- Account cards or table.
- Pagination when required.

### Account Card Information

- Display name.
- Telegram username.
- Masked phone number.
- Connection status.
- Last connection time.
- Last activity.
- Associated group count.

### Account Actions

- View Details.
- Reconnect.
- Synchronize Groups.
- Disconnect.
- Remove Account.

Destructive actions must require confirmation.

## 5.2 Add Account Workflow

**Route:** `/accounts/add`

### Step 1 — Enter Phone Number

- Select country code.
- Enter phone number.
- Submit authentication request.

### Step 2 — Verify Telegram Code

- Display verification input.
- Submit the code.
- Handle invalid or expired codes.

### Step 3 — Two-Step Verification

If Telegram requires an additional password:

- Display a secure password input.
- Submit the password through the protected worker authentication flow.
- Never persist or log the plaintext password.

### Step 4 — Account Confirmation

Display:

- Account display name.
- Telegram username, when available.
- Masked phone number.
- Authentication status.

Administrator confirms adding the account.

### Step 5 — Save Account

The backend records the account metadata.

The Telegram session is stored in encrypted local storage and associated with the internal account identifier.

### Authentication Security

The browser must not receive a Telegram session string or session file.

Authentication must be coordinated with the local worker using a secure, short-lived, authenticated workflow.

If the local worker is unavailable, the UI must clearly explain that account authentication cannot currently be completed.

## 5.3 Account Details Page

**Route:** `/accounts/[accountId]`

Sections:

1. Account overview.
2. Connection information.
3. Associated groups.
4. Recent activity.
5. Authentication status.
6. Account management actions.

The page must not expose session contents, API secrets, or verification codes.

# 6. Group Manager

**Module:** GRP  
**Route:** `/groups`

## 6.1 Group Listing

Display:

- Group title.
- Group type.
- Telegram username, when available.
- Associated account.
- Access status.
- Campaign eligibility.
- Last synchronization time.

### Filters

- Account.
- Group type.
- Access status.
- Campaign eligibility.
- Search query.

## 6.2 Group Synchronization

The administrator selects one or more connected accounts and starts synchronization.

Workflow:

1. Administrator selects account.
2. Backend creates a synchronization request.
3. Local worker receives the request.
4. Worker retrieves groups accessible to that account.
5. Worker sends metadata to the backend.
6. Backend updates the database.
7. Dashboard displays the updated results.

The process must handle:

- Partial synchronization failures.
- Duplicate groups.
- Deleted or inaccessible groups.
- Account disconnection.
- Worker interruption.

## 6.3 Group Details

**Route:** `/groups/[groupId]`

Display:

- Group title.
- Telegram chat identifier.
- Group type.
- Associated accounts.
- Access status.
- Last synchronization.
- Recent campaign activity.

## 6.4 Group Organization

The administrator can:

- Create categories.
- Assign groups to categories.
- Add tags.
- Search groups.
- Filter groups.
- Enable or disable campaign eligibility.

Disabling a group must prevent it from being selected for new campaign execution.

# 7. Message Studio

**Module:** MSG  
**Route:** `/messages`

## 7.1 Message Listing

Display:

- Message title.
- Content preview.
- Last updated date.
- Message status.
- Version information.

Actions:

- Create.
- Edit.
- Duplicate.
- Archive.
- Delete, where safe.

## 7.2 Message Editor

**Route:** `/messages/new`

### Interface

- Message title.
- Message content editor.
- Formatting controls.
- Preview panel.
- Save Draft button.
- Save Template button.

### Initial Formatting Support

- Bold.
- Italic.
- Underline, if supported by the chosen Telegram formatting mode.
- Strikethrough.
- Inline code.
- Links.
- Line breaks.

The editor must validate Telegram-compatible formatting.

### Preview

The preview must represent the actual message that the worker will send.

Unsupported formatting must be identified before saving.

### Version Management

When a message is edited:

- Create a new version when the message is already referenced by an approved campaign.
- Preserve previous versions.
- Ensure existing campaigns reference their approved message version.

# 8. Campaign Manager

**Module:** CMP  
**Base Route:** `/campaigns`

## 8.1 Campaign Listing

Display:

- Campaign name.
- Campaign status.
- Creation date.
- Selected target count.
- Progress.
- Successful jobs.
- Failed jobs.

Filters:

- Status.
- Date range.
- Message.
- Account.

Actions:

- View.
- Edit draft.
- Duplicate.
- Cancel.
- Archive.

## 8.2 Campaign Creation Wizard

**Route:** `/campaigns/new`

The campaign creation process should use a clear multi-step interface.

### Step 1 — Campaign Information

Inputs:

- Campaign name.
- Optional description.
- Optional internal reference.

Validation:

- Campaign name is required.
- Campaign name must meet defined length limits.

### Step 2 — Select Message

Display available saved messages.

Administrator can:

- Search messages.
- Preview message.
- Select a specific message version.

A campaign cannot proceed without a valid message.

### Step 3 — Select Accounts

Display connected Telegram accounts.

Administrator can:

- Select one account.
- Select multiple accounts.
- View account availability.
- Exclude unavailable accounts.

Only authenticated and eligible accounts may be selected.

### Step 4 — Select Groups

Display eligible groups.

Administrator can:

- Filter by account.
- Search by group title.
- Select specific groups.
- Review account-group relationships.

Only valid account-group combinations may be included.

### Step 5 — Review Campaign

Display:

- Campaign name.
- Message preview.
- Selected accounts.
- Selected groups.
- Total intended operations.
- Relevant account and target warnings.

The administrator must be able to return to previous steps and modify the configuration.

### Step 6 — Confirm Campaign

Display an explicit confirmation screen.

The administrator must confirm that:

- The message is correct.
- The accounts are authorized.
- The selected groups are intended recipients.
- The operation complies with applicable Telegram rules and recipient permissions.

The system must not start execution merely because the wizard was completed.

After confirmation:

1. Backend validates the campaign.
2. An immutable execution snapshot is created.
3. A unique approval operation is recorded.
4. Delivery jobs are created durably.
5. Campaign status becomes Queued.

Repeated confirmation requests must not create duplicate jobs.

## 8.3 Campaign Details

**Route:** `/campaigns/[campaignId]`

Sections:

### Campaign Summary

- Campaign name.
- Status.
- Message.
- Created time.
- Approval time.
- Execution start.
- Completion time.

### Execution Statistics

- Total jobs.
- Pending jobs.
- Processing jobs.
- Successful jobs.
- Failed jobs.
- Cancelled jobs.

### Target Details

- Selected accounts.
- Selected groups.
- Target eligibility.
- Job-level status.

### Controls

- Pause, where supported.
- Resume, where supported.
- Cancel.
- Refresh status.

Controls must reflect actual backend capabilities and execution state.

# 9. Execution Monitor

**Module:** EXE  
**Route:** `/execution`

## 9.1 Execution Overview

Display:

- Active campaigns.
- Pending jobs.
- Processing jobs.
- Successful jobs.
- Failed jobs.
- Worker status.

## 9.2 Job Listing

Each job should display:

- Job identifier.
- Campaign name.
- Account.
- Group.
- Current status.
- Attempt count.
- Last update.
- Error category, when applicable.

## 9.3 Job Details

**Route:** `/execution/[jobId]`

Display:

- Job metadata.
- Campaign reference.
- Account reference.
- Target group.
- Current state.
- Execution timestamps.
- Attempt history.
- Error information.

Sensitive credentials must never appear in job details.

## 9.4 Live Updates

Where appropriate, Supabase Realtime may update:

- Job statuses.
- Campaign progress.
- Worker heartbeat.
- Execution statistics.

Realtime events must not replace server-side authorization checks.

# 10. Reports and Activity

**Module:** REP  
**Route:** `/reports`

## 10.1 Reporting Dashboard

Display:

- Campaign totals.
- Job success and failure summaries.
- Account activity.
- Worker activity.
- Recent errors.

## 10.2 Filters

Support filtering by:

- Date range.
- Campaign.
- Account.
- Group.
- Job status.
- Error category.

## 10.3 Audit Log

Each administrative audit record should include:

- Event ID.
- Actor.
- Action.
- Target entity.
- Timestamp.
- Outcome.
- Safe metadata.

Audit logs must not contain passwords, Telegram verification codes, session strings, or sensitive authentication payloads.

# 11. System Settings

**Module:** SYS  
**Route:** `/settings`

## 11.1 General Settings

- Application information.
- Version information.
- Administrator profile.
- System preferences.

## 11.2 Worker Settings

- Worker status.
- Worker identifier.
- Last heartbeat.
- Worker version.
- Connection diagnostics.

## 11.3 Security Settings

- Authentication configuration.
- Session policies.
- Security event history.
- Account session management.

## 11.4 Emergency Stop

The administrator can activate a global emergency stop.

When active:

- New jobs must not be claimed.
- New Telegram operations must not be initiated.
- In-flight operations must be reconciled.
- The event must be logged.
- The dashboard must show the emergency state.

Restarting the worker must not silently clear an active emergency stop.

# 12. Local Worker Functional Specification

**Service:** Telegram Worker

The worker is responsible for Telegram operations and background processing.

## 12.1 Worker Startup

On startup, the worker must:

1. Load configuration.
2. Validate required environment variables.
3. Establish a secure backend connection.
4. Register its worker identity.
5. Report startup status.
6. Validate access to encrypted session storage.
7. Initialize authorized Telegram clients.
8. Start the heartbeat service.
9. Begin eligible job processing.

If a required dependency is unavailable, the worker must report a meaningful error and avoid unsafe processing.

## 12.2 Worker Job Processing

For each eligible job:

1. Retrieve the job.
2. Atomically claim the job.
3. Validate the job state.
4. Validate the global emergency stop state.
5. Validate account availability.
6. Validate group access and permissions.
7. Validate campaign approval.
8. Execute the permitted Telegram operation.
9. Record the outcome.
10. Release processing resources.

## 12.3 Worker Recovery

The worker must:

- Recover from temporary network failures.
- Handle Telegram disconnections.
- Respect FloodWait.
- Preserve durable job records.
- Reconcile interrupted processing.
- Avoid blind retries after uncertain sends.
- Stop gracefully during shutdown.

## 12.4 Worker Health

The worker must periodically report:

- Worker ID.
- Version.
- Status.
- Last heartbeat.
- Active job count.
- Connected account count.
- Error information.

The backend must calculate availability using heartbeat freshness.

# 13. Notifications

The initial application may provide in-dashboard notifications for:

- Account authentication failure.
- Account disconnection.
- Worker unavailable.
- Worker recovered.
- Campaign completed.
- Campaign failed.
- Emergency stop activated.
- Critical system errors.

Notifications should not reveal sensitive information.

# 14. Design and Interaction Requirements

The application must use a consistent visual system.

## 14.1 Design Direction

Recommended direction:

- Professional SaaS dashboard.
- Minimal interface.
- Clean information hierarchy.
- Consistent spacing.
- Subtle borders.
- Clear status indicators.
- Readable typography.
- Restrained use of accent colors.

## 14.2 Interaction Standards

- Destructive operations require confirmation.
- Long-running operations display progress.
- Buttons display loading states.
- Forms display validation errors.
- Empty states provide useful next actions.
- Errors must explain what happened without exposing internal secrets.
- Tables must support pagination when datasets grow.
- Mobile layouts must remain usable.

## 14.3 Accessibility

- Keyboard-accessible navigation.
- Proper input labels.
- Clear focus indicators.
- Sufficient color contrast.
- Status indicators must not rely only on color.

# 15. Global Validation Rules

The following validations apply throughout the application:

- Validate required inputs.
- Validate identifier formats.
- Enforce message content limits.
- Reject unauthorized account and group references.
- Validate campaign state transitions.
- Prevent duplicate approval operations.
- Reject malformed backend requests.
- Never trust frontend-supplied execution permissions.
- Apply server-side authorization to sensitive operations.

# 16. Global Error Handling

The application must use consistent error categories.

| Category | Example |
|---|---|
| Authentication | Login failure |
| Authorization | Permission denied |
| Validation | Invalid campaign configuration |
| Telegram | Account or API error |
| Worker | Worker unavailable |
| Database | Database operation failed |
| Network | Connection interruption |
| Execution | Delivery job failed |
| Security | Invalid or unauthorized operation |

User-facing messages should be understandable.

Detailed technical diagnostics should be available only through appropriately protected logs.

# 17. Feature Completion Definition

A feature is complete only when:

1. The user interface is implemented.
2. Backend functionality is implemented.
3. Input validation is implemented.
4. Authorization is enforced.
5. Loading and error states exist.
6. Relevant tests pass.
7. Documentation is updated.
8. No sensitive information is exposed.
9. The feature works in the intended deployment environment.

A visually completed screen without working backend functionality must not be considered a completed feature.

---

# Final Implementation Principle

SAGA Engine must behave as one integrated system.

The dashboard, Supabase backend, local worker, and Telegram integration must share consistent states and business rules.

The interface must never claim that an operation succeeded unless the backend or worker has confirmed the corresponding outcome.