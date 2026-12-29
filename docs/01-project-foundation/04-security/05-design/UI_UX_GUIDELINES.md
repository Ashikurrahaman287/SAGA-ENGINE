# SAGA Engine — UI/UX Guidelines

**Document:** UI_UX_GUIDELINES.md  
**Project:** SAGA Engine  
**Version:** 1.0  
**Status:** Design Specification  
**Classification:** Internal

---

## 1. Purpose

This document establishes the user experience and interface design standards for SAGA Engine.

The dashboard must provide a consistent, understandable and efficient experience for managing authorized Telegram accounts and communication campaigns.

The interface should prioritize:

- Clarity.
- Operational visibility.
- Security.
- Simplicity.
- Consistency.
- Responsiveness.
- Accessibility.
- Professional visual presentation.

The application must feel like a professional SaaS administration platform rather than a collection of unrelated management pages.

## 2. Product Design Philosophy

SAGA Engine should follow five core design principles.

### 2.1 Clarity over complexity

The administrator should understand the current state of the system without navigating through multiple pages.

### 2.2 Actions must be predictable

Important operations must have clear labels, confirmations and understandable outcomes.

### 2.3 Security must be visible

Sensitive operations should communicate their security implications.

### 2.4 Information hierarchy

Important operational information should be visually prioritized.

### 2.5 Consistency

Buttons, tables, cards, forms, dialogs and status indicators must behave consistently throughout the application.

## 3. Target User

The initial application has one primary user: the administrator.

The interface is optimized for desktop use because account management, campaign configuration and execution monitoring are administrative tasks.

However, the application must remain usable on tablets and mobile devices.

### Primary user expectations

The administrator should be able to:

- Understand overall system health.
- Check Telegram account connectivity.
- Review synchronized groups.
- Compose messages.
- Configure campaigns.
- Preview campaign targets.
- Approve execution.
- Monitor delivery progress.
- Investigate errors.
- Review historical activity.
- Manage application settings.

## 4. Visual Direction

### 4.1 Overall appearance

SAGA Engine should use a modern, minimal, premium SaaS dashboard aesthetic.

Design references may include the general usability patterns of:

- Linear.
- Vercel Dashboard.
- Stripe Dashboard.
- Supabase Dashboard.

These are inspiration references only. SAGA Engine must have its own visual identity.

### 4.2 Recommended color palette

| Purpose | Color | Hex |
|---|---|---|
| Primary background | Deep navy | `#0B1220` |
| Secondary background | Dark slate | `#111B2E` |
| Card background | Slate | `#172438` |
| Primary accent | Electric blue | `#3B82F6` |
| Secondary accent | Cyan | `#22D3EE` |
| Primary text | White | `#F8FAFC` |
| Secondary text | Muted slate | `#94A3B8` |
| Border | Slate border | `#263449` |
| Success | Green | `#22C55E` |
| Warning | Amber | `#F59E0B` |
| Error | Red | `#EF4444` |

The final design system may adjust these values while preserving consistent contrast and semantic meaning.

### 4.3 Theme support

The initial release should prioritize a polished dark theme.

Light theme support may be introduced later without changing the application's information architecture.

## 5. Typography

Use a modern, readable sans-serif font.

Recommended options:

- Inter.
- Geist Sans.
- Manrope.

### Typography hierarchy

| Element | Recommended treatment |
|---|---|
| Page title | 24–30px, semibold |
| Section title | 18–22px, semibold |
| Card title | 14–16px, medium |
| Body text | 14–15px |
| Secondary text | 12–13px |
| Table text | 13–14px |
| Small labels | 11–12px |

Use consistent line heights and avoid unnecessary font-size variation.

## 6. Application Layout

The dashboard should use a consistent application shell.

### 6.1 Sidebar

The sidebar contains primary navigation.

Recommended structure:

**Main**
- Overview
- Accounts
- Groups
- Message Studio
- Campaigns

**Operations**
- Execution Monitor
- Activity & Reports

**System**
- Worker Status
- Settings

The sidebar should support:

- Active navigation state.
- Collapsed desktop mode.
- Responsive mobile drawer.
- Clear icons.
- Consistent spacing.

### 6.2 Top navigation

The top navigation should contain:

- Current page title or breadcrumb.
- Global worker connection indicator.
- Notification access, if implemented.
- Administrator profile menu.

Avoid placing too many actions in the top navigation.

### 6.3 Main content area

The main content area should:

- Use consistent horizontal padding.
- Maintain readable content width.
- Support responsive layouts.
- Avoid unnecessary nested containers.
- Keep important actions near relevant content.

## 7. Overview Dashboard

The overview page is the primary operational landing page.

It should answer four questions:

1. Are the Telegram accounts connected?
2. Is the local worker running?
3. Are campaigns executing correctly?
4. Are there problems requiring attention?

### Recommended dashboard sections

#### A. System overview cards

- Total Telegram accounts.
- Connected accounts.
- Available groups.
- Active campaigns.
- Pending jobs.
- Successful deliveries.

All displayed values must come from actual application data.

Do not use fabricated statistics or random operational metrics.

#### B. Worker health

Display:

- Worker connection state.
- Last heartbeat.
- Worker version.
- Current workload, where available.
- Last reported error, where appropriate.

Worker status must be calculated from heartbeat freshness and verified health information.

#### C. Account health

Show account status distribution:

- Connected.
- Disconnected.
- Authentication required.
- Restricted.
- Error.

#### D. Recent activity

Display recent operational events:

- Account connected.
- Groups synchronized.
- Campaign approved.
- Execution started.
- Delivery completed.
- Job failed.

#### E. Campaign overview

Show active campaign progress with clear status and progress information.

Progress must reflect actual delivery job records.

## 8. Account Manager

The account management page should provide a clear overview of authorized Telegram accounts.

### Account list

Recommended columns:

- Account.
- Username.
- Masked phone number.
- Connection status.
- Last connected.
- Last synchronization.
- Actions.

### Account actions

- Add account.
- Connect account.
- Reconnect.
- Disconnect.
- Synchronize.
- View details.
- Remove account.

### Account detail view

Display:

- Account metadata.
- Connection health.
- Associated groups.
- Recent activity.
- Authentication status.
- Last successful operation.

Never display raw session credentials or authentication secrets.

### Authentication experience

The account authentication interface should guide the administrator through the supported verification process.

Use clear steps:

1. Enter the required account identifier.
2. Request verification.
3. Enter the verification code.
4. Complete two-step verification when required.
5. Confirm successful connection.

Never display authentication inputs in URLs or browser console logs.

## 9. Group Manager

The group manager should help the administrator understand which groups are available through each connected Telegram account.

### Group list

Recommended fields:

- Group name.
- Group identifier.
- Username.
- Type.
- Associated account.
- Permission status.
- Last synchronized.

### Features

- Synchronize groups.
- Filter by account.
- Search by group name.
- View group details.
- Review sending permissions.
- Select eligible targets.

### Important UX rule

Do not imply that a group is eligible for sending merely because it appears in the synchronized list.

Permission and account eligibility must be checked before campaign execution.

## 10. Message Studio

Message Studio is the message composition interface.

### Required features

- Message editor.
- Character counter.
- Formatting support where implemented.
- Message preview.
- Save draft.
- Update message.
- Version history.

### Message preview

The preview should represent the expected Telegram message formatting as accurately as practical.

Clearly distinguish between:

- Draft content.
- Saved content.
- Approved campaign content.

The administrator should understand which message version a campaign will use.

## 11. Campaign Manager

Campaign creation should follow a guided workflow.

### Recommended campaign wizard

**Step 1 — Campaign information**

- Campaign name.
- Description.
- Optional schedule.

**Step 2 — Message selection**

- Select saved message.
- Review content.
- Confirm version.

**Step 3 — Account selection**

- Select authorized Telegram accounts.
- Display account status.

**Step 4 — Target selection**

- Select eligible groups.
- Display account-to-group associations.
- Validate permissions.

**Step 5 — Review**

Display:

- Message content.
- Selected accounts.
- Selected groups.
- Planned execution settings.
- Relevant warnings.

**Step 6 — Approval**

Require explicit administrator confirmation before creating execution jobs.

### Campaign safety

Before approval:

- Show the full target list.
- Identify unavailable accounts.
- Identify ineligible groups.
- Prevent accidental duplicate submission.
- Display relevant platform restrictions.

After approval, the campaign execution snapshot must remain immutable.

## 12. Execution Monitor

The execution monitor is the operational control center.

### Overview

Display:

- Campaign status.
- Total jobs.
- Pending jobs.
- Processing jobs.
- Successful jobs.
- Failed jobs.
- Unknown outcomes.

### Job table

Recommended columns:

- Job ID.
- Campaign.
- Telegram account.
- Target group.
- Status.
- Attempt count.
- Last update.
- Error category.

### Execution actions

- View job details.
- Pause unclaimed work.
- Cancel eligible work.
- Review failure.
- Retry when safe and authorized.

Do not offer a retry action for an ambiguous delivery outcome without reconciliation or an explicit risk-aware resolution.

### Progress display

Progress indicators must reflect actual job states.

Never represent queued work as completed work.

## 13. Worker Status Interface

The worker status page should clearly distinguish between:

- Online.
- Offline.
- Starting.
- Degraded.
- Error.

Display:

- Worker identifier.
- Last heartbeat.
- Version.
- Host environment label.
- Active jobs.
- Last reported issue.

When the local laptop is offline, the dashboard should show that the worker is unavailable.

Do not imply that the worker continues operating when the laptop is powered off or sleeping.

## 14. Activity and Reports

The reports area should provide historical operational information.

### Recommended sections

- Campaign history.
- Delivery reports.
- Account activity.
- Worker events.
- Security audit records.

### Filtering

Support:

- Date range.
- Campaign.
- Account.
- Group.
- Job status.

### Reporting requirements

- Use actual database records.
- Display accurate timestamps.
- Distinguish failures from unknown outcomes.
- Provide export only to authorized administrators.
- Avoid exposing sensitive credentials.

## 15. Settings

Organize settings into logical categories.

### General

- Application preferences.
- Timezone.
- Date and time formatting.

### Worker

- Worker configuration status.
- Health information.
- Connection diagnostics.

### Security

- Administrator session information.
- Security event history.
- Sensitive operation controls.

### Privacy

- Retention settings.
- Data export.
- Deletion controls.
- Backup information.

### System

- Application version.
- Database connectivity.
- System diagnostics.

## 16. Interaction Design

### 16.1 Buttons

Use consistent button variants:

- Primary: Main action.
- Secondary: Supporting action.
- Destructive: Deletion or irreversible action.
- Ghost: Low-priority navigation or utility action.

Button labels must describe the action clearly.

### 16.2 Forms

Forms should:

- Use clear labels.
- Validate inputs.
- Explain errors.
- Preserve safe user input after validation failures.
- Prevent accidental duplicate submissions.
- Show loading states.

### 16.3 Confirmation dialogs

Use confirmation dialogs for important operations:

- Removing an account.
- Revoking a session.
- Deleting campaign information.
- Approving a campaign.
- Cancelling execution.
- Performing other potentially irreversible operations.

Explain the consequences before confirmation.

### 16.4 Toast notifications

Use toast notifications for short feedback:

- Saved successfully.
- Synchronization started.
- Campaign approved.
- Operation failed.

Critical errors should remain visible on the relevant page instead of disappearing as a toast.

## 17. Loading, Empty and Error States

Every data-driven page must implement appropriate states.

### Loading

Use skeleton loaders where useful.

Avoid blank pages while data loads.

### Empty

Examples:

- No Telegram accounts connected.
- No groups synchronized.
- No saved messages.
- No campaigns created.
- No activity available.

Provide a relevant next action.

### Error

Display:

- What failed.
- Whether data was saved.
- Whether an action may have completed.
- What the administrator can safely do next.

Never hide operational errors behind generic success messages.

### Stale data

If the dashboard cannot refresh worker status or campaign progress, clearly indicate when the displayed information was last updated.

## 18. Responsive Design

### Desktop

Prioritize full dashboard layout with:

- Persistent sidebar.
- Wide data tables.
- Multi-column dashboard cards.
- Detailed operational views.

### Tablet

- Collapsible sidebar.
- Responsive card grid.
- Scrollable tables where necessary.
- Accessible controls.

### Mobile

- Navigation drawer.
- Single-column layouts.
- Compact cards.
- Horizontally scrollable data tables.
- Large touch targets.

Mobile should support monitoring and basic administration, even though complex campaign configuration is primarily desktop-oriented.

## 19. Accessibility

The interface should follow practical accessibility standards.

Requirements:

- Semantic HTML.
- Keyboard navigation.
- Visible focus states.
- Sufficient color contrast.
- Descriptive labels.
- Accessible form errors.
- Meaningful icon labels.
- No color-only status communication.

Target WCAG 2.2 AA where practical.

## 20. Animation and Motion

Use animation to improve feedback, not to distract.

Acceptable examples:

- Sidebar transitions.
- Dialog transitions.
- Skeleton loading.
- Progress updates.
- Subtle card interactions.
- Status changes.

Avoid:

- Excessive motion.
- Continuous decorative animations.
- Unnecessary page transitions.
- Motion that interferes with reading or monitoring.

Respect reduced-motion preferences.

## 21. Technical UI Guidelines

The dashboard implementation should use:

- Next.js App Router.
- TypeScript.
- Tailwind CSS.
- Reusable React components.
- Lucide icons.
- Consistent form validation.
- Shared loading and error components.

Prefer server-side data access for protected information.

Client components should be used only where interaction requires them.

Never place Supabase service-role credentials, Telegram credentials or worker secrets in client-side code.

## 22. Design Quality Assurance

Before accepting a page, verify:

- Layout consistency.
- Responsive behavior.
- Loading states.
- Empty states.
- Error states.
- Keyboard accessibility.
- Form validation.
- Clear action labels.
- Accurate status indicators.
- No exposed sensitive information.
- No fake operational data.

## 23. UI/UX Acceptance Criteria

The UI/UX implementation is acceptable when:

- All primary pages follow the same design language.
- Navigation is understandable.
- The dashboard presents real system information.
- Account management is straightforward.
- Group permissions are understandable.
- Campaign creation is guided.
- Execution monitoring is clear.
- Errors are actionable.
- Sensitive actions require appropriate confirmation.
- Desktop and mobile layouts are usable.
- Accessibility fundamentals are implemented.

## 24. Final Design Principle

SAGA Engine should make complex backend operations feel simple without hiding important system states or security implications.

**The interface must always tell the administrator what is happening, what has happened and what action is safe to take next.**