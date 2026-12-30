# SAGA Engine — Dashboard Specification

**Document:** DASHBOARD_SPECIFICATION.md  
**Project:** SAGA Engine  
**Version:** 1.0  
**Status:** Functional UI Specification  
**Classification:** Internal

---

## 1. Purpose

This document defines the functional and visual requirements of the SAGA Engine Overview Dashboard.

The dashboard is the primary landing page after administrator authentication. Task 03 provides the navigation and visual foundation only; module states, backend values, and external service status remain honest placeholders until their implementation tasks are approved and completed.

It must provide a clear overview of:

- Telegram account health.
- Local worker health.
- Group availability.
- Campaign activity.
- Delivery performance.
- Pending operations.
- Recent system events.
- Issues requiring administrator attention.

The dashboard must display real application data, not placeholder statistics or fabricated operational information.

## 2. Dashboard Route

**Route:** `/dashboard`

**Access:** Authenticated administrator only.

**Page title:** Overview

**Page description:** Monitor your Telegram accounts, communication campaigns and worker operations.

## 3. Dashboard Layout

The dashboard should follow this structure:

```text
┌──────────────────────────────────────────────────────────────┐
│ Sidebar             │ Header: Overview       Worker Status   │
│                     ├────────────────────────────────────────┤
│ Overview            │ Welcome / Page Description              │
│ Accounts            │                                        │
│ Groups              │ SYSTEM METRICS                         │
│ Message Studio      │ ┌────────┐ ┌────────┐ ┌────────┐        │
│ Campaigns           │ │Accounts│ │ Groups │ │Campaign│        │
│                     │ └────────┘ └────────┘ └────────┘        │
│ Operations          │ ┌────────┐ ┌────────┐ ┌────────┐        │
│ Execution Monitor   │ │Pending │ │Success │ │ Failed │        │
│ Reports & Activity  │ └────────┘ └────────┘ └────────┘        │
│ Worker Status       │                                        │
│                     │ WORKER HEALTH                           │
│ System              │ ┌────────────────────────────────────┐ │
│ Settings            │ │ Worker status / heartbeat / version│ │
│                     │ └────────────────────────────────────┘ │
│                     │                                        │
│                     │ ACCOUNT HEALTH                          │
│                     │ ┌────────────────────────────────────┐ │
│                     │ │ Account status summary             │ │
│                     │ └────────────────────────────────────┘ │
│                     │                                        │
│                     │ CAMPAIGN ACTIVITY                      │
│                     │ ┌──────────────────┐ ┌───────────────┐ │
│                     │ │ Campaign overview│ │ Delivery chart│ │
│                     │ └──────────────────┘ └───────────────┘ │
│                     │                                        │
│                     │ RECENT ACTIVITY                        │
│                     │ ┌────────────────────────────────────┐ │
│                     │ │ Latest operational events          │ │
│                     │ └────────────────────────────────────┘ │
└──────────────────────────────────────────────────────────────┘
```

This is a logical layout, not a requirement to reproduce the ASCII proportions exactly.

## 4. Dashboard Sections

### 4.1 Welcome Header

Display:

- Page title.
- Short description.
- Current date.
- Relevant quick actions.

Recommended quick actions:

- Add Telegram Account.
- Create Message.
- Create Campaign.

Quick actions must navigate to the correct workflow.

### 4.2 System Metric Cards

Display six primary metrics.

| Metric | Data source | Calculation |
|---|---|---|
| Total Accounts | `telegram_accounts` | Total retained account records |
| Connected Accounts | `telegram_accounts` | Accounts currently verified as connected |
| Total Groups | `telegram_groups` | Total relevant synchronized groups |
| Active Campaigns | `campaigns` | Campaigns currently running |
| Pending Jobs | `delivery_jobs` | Jobs in pending or retry-scheduled state |
| Successful Deliveries | `delivery_jobs` | Jobs with succeeded status |

Metric definitions must remain consistent throughout the application.

### Metric card requirements

Each card should display:

- Metric name.
- Current value.
- Supporting icon.
- Optional secondary information.
- Relevant navigation link.

Use tabular numerals.

Do not show percentage comparisons unless the underlying historical data supports the comparison.

## 5. Worker Health Widget

The worker health widget is one of the most important dashboard sections.

### Information to display

- Worker name or identifier.
- Current health status.
- Last heartbeat.
- Worker version.
- Current processing activity.
- Last reported operational error, where appropriate.

### Worker status rules

| Status | Meaning |
|---|---|
| Online | Recent heartbeat and healthy worker report |
| Starting | Worker is initializing |
| Offline | Heartbeat is stale or missing |
| Degraded | Worker is reporting operational problems |
| Error | Worker has reported a critical failure |

### Heartbeat calculation

Worker status must be derived from the latest trusted heartbeat.

Recommended initial policy:

- Fresh heartbeat: within 60 seconds.
- Potentially stale: 60–120 seconds.
- Offline: more than 120 seconds without a heartbeat.

These thresholds should be configurable and tested against the actual heartbeat interval.

A worker reporting a critical failure must not be displayed as healthy merely because its heartbeat is recent.

### Important behavior

If the laptop is powered off, sleeping or disconnected from the internet, the dashboard must show the worker as offline after the configured timeout.

Do not persist an online status indefinitely.

## 6. Telegram Account Health Widget

Display the overall condition of connected Telegram accounts.

### Account categories

- Connected.
- Disconnected.
- Authentication Required.
- Restricted.
- Error.

### Suggested visualization

Use a compact distribution chart or status summary.

### Account data

Read from:

`telegram_accounts`

### Requirements

- Display accurate status counts.
- Link to the account manager.
- Highlight accounts requiring attention.
- Never expose session credentials.
- Avoid exposing complete phone numbers.

The connected count must represent verified account health, not merely the existence of a saved session file.

## 7. Campaign Overview Widget

Display campaign information relevant to current operations.

### Information

- Campaign name.
- Campaign status.
- Selected account count.
- Selected target count.
- Execution progress.
- Last updated timestamp.

### Campaign statuses

- Draft.
- Pending Approval.
- Approved.
- Queued.
- Running.
- Paused.
- Completed.
- Failed.
- Cancelled.

### Campaign summary

Prioritize campaigns requiring attention:

1. Running campaigns.
2. Paused campaigns.
3. Campaigns with failures or unknown outcomes.
4. Recently completed campaigns.

The administrator should be able to open a campaign detail page directly.

## 8. Delivery Performance Widget

Display the delivery outcome distribution.

### Primary categories

- Succeeded.
- Failed.
- Pending.
- Processing.
- Retry Scheduled.
- Unknown Outcome.
- Cancelled.

### Data source

`delivery_jobs`

### Calculation

For a selected reporting period:

\[
\text{Success Rate} =
\frac{\text{Succeeded Jobs}}
{\text{Eligible Completed Jobs}}
\times 100
\]

For this metric, eligible completed jobs are succeeded plus failed jobs.

Unknown outcomes must be shown separately and must not be counted as successes.

### Visualization

Recommended:

- Donut chart for delivery outcome distribution.
- Bar chart for delivery activity over time.

### Reporting filters

- Last 24 hours.
- Last 7 days.
- Last 30 days.
- Custom range.

All filters must use consistent timezone handling.

## 9. Recent Activity Widget

Display the latest operational events.

### Possible event types

- Telegram account connected.
- Telegram account disconnected.
- Group synchronization completed.
- Message created.
- Campaign created.
- Campaign approved.
- Execution started.
- Delivery succeeded.
- Delivery failed.
- Worker heartbeat lost.
- Worker recovered.
- Security-related administrative action.

### Data source

Primarily:

- `audit_logs`
- `delivery_logs`
- `worker_instances`

The application must define a safe unified event representation when combining these sources.

### Activity item fields

- Event title.
- Event category.
- Related resource.
- Timestamp.
- Outcome.

### Requirements

- Show the newest events first.
- Display readable timestamps.
- Avoid exposing secrets.
- Provide a link to relevant details when available.

## 10. Alerts and Attention Required

The dashboard should include a dedicated attention section when important issues exist.

### Possible alerts

- Worker offline.
- Telegram account disconnected.
- Authentication required.
- Campaign execution failure.
- Unknown delivery outcome.
- Repeated worker errors.
- Pending authentication request.
- Database connectivity problem.

### Alert behavior

- Use appropriate severity.
- Explain the issue.
- Link to the relevant page.
- Avoid duplicate alerts for the same unresolved issue.
- Remove or resolve alerts when the underlying condition changes.

Do not generate alerts from unverified assumptions.

## 11. Quick Actions

The dashboard should provide access to common tasks.

| Action | Destination |
|---|---|
| Add Account | `/accounts/new` |
| View Accounts | `/accounts` |
| View Groups | `/groups` |
| Create Message | `/messages/new` |
| Create Campaign | `/campaigns/new` |
| Monitor Execution | `/execution` |
| View Reports | `/reports` |
| Worker Details | `/worker` |

Quick actions must respect the application's authorization rules.

## 12. Dashboard Data Architecture

The dashboard should retrieve information from protected server-side data access functions.

Suggested structure:

```text
apps/dashboard/
├── app/
│   └── (dashboard)/
│       └── dashboard/
│           └── page.tsx
│
├── components/
│   └── dashboard/
│       ├── welcome-header.tsx
│       ├── metric-grid.tsx
│       ├── metric-card.tsx
│       ├── worker-health-card.tsx
│       ├── account-health-card.tsx
│       ├── campaign-overview.tsx
│       ├── delivery-performance.tsx
│       ├── recent-activity.tsx
│       └── attention-required.tsx
│
└── lib/
    └── dashboard/
        ├── queries.ts
        ├── calculations.ts
        ├── types.ts
        └── mappers.ts
```

Components should receive typed data through props.

Avoid embedding database queries directly into visual components.

## 13. Database Data Sources

| Dashboard section | Primary source |
|---|---|
| Account metrics | `telegram_accounts` |
| Group metrics | `telegram_groups` |
| Campaign metrics | `campaigns` |
| Delivery metrics | `delivery_jobs` |
| Delivery activity | `delivery_logs` |
| Worker health | `worker_instances` |
| Recent administrative activity | `audit_logs` |

The final query design must follow the actual database schema and canonical status values.

## 14. Performance Requirements

The dashboard should load efficiently.

### Requirements

- Use server-side data fetching for protected dashboard data.
- Avoid unnecessary database queries.
- Avoid fetching complete message content for summary widgets.
- Use aggregate queries for counts.
- Apply pagination to activity lists.
- Avoid N+1 query patterns.
- Use appropriate database indexes.
- Fetch only required columns.
- Handle partial data failures gracefully.

### Initial performance targets

| Metric | Target |
|---|---|
| Dashboard initial render | Under 2.5 seconds on a healthy connection |
| Typical summary query | Under 500ms |
| Activity widget | Latest 10–20 records |
| Dashboard refresh | Configurable |
| Visual layout shift | Minimal |

These are engineering targets, not guaranteed service-level commitments.

## 15. Dashboard Refresh Strategy

The dashboard must reflect changing operational data.

### Refreshable information

- Worker health.
- Account health.
- Campaign status.
- Job counts.
- Recent activity.

### Recommended strategy

Use:

- Initial server-side data loading.
- Supabase Realtime where appropriate.
- Controlled polling for information that requires freshness.
- Manual refresh control.

Do not rely on Realtime as the only source of truth.

The database remains authoritative.

### Stale data indicator

If fresh data cannot be obtained, display the last successful update time.

Never silently present old operational information as current.

## 16. Loading States

Use skeleton loaders for:

- Metric cards.
- Worker health.
- Account health.
- Campaign overview.
- Charts.
- Recent activity.

Each widget should be able to load independently where practical.

## 17. Empty States

### No Telegram accounts

"Connect an authorized Telegram account to start managing your communication operations."

Action: Add Account.

### No synchronized groups

"No groups are available yet."

Action: Synchronize Groups.

### No campaigns

"No campaigns have been created yet."

Action: Create Campaign.

### No activity

"No recent activity is available."

### Worker not registered

"No worker has registered with SAGA Engine yet."

Action: View Worker Setup.

## 18. Error Handling

A widget failure should not necessarily prevent the entire dashboard from rendering.

Examples:

- Worker data unavailable.
- Campaign query failed.
- Account summary unavailable.
- Activity history unavailable.

Each widget should display a meaningful error state.

Do not show fake zero values when the query itself failed.

A zero count and a failed query are different states.

## 19. Dashboard Security

The dashboard must:

- Require administrator authentication.
- Use server-side authorization.
- Respect Supabase RLS.
- Avoid exposing service-role keys.
- Avoid exposing Telegram session data.
- Mask sensitive account information.
- Exclude authentication secrets.
- Prevent unauthorized resource access.

The dashboard must not directly communicate with Telegram using credentials stored in browser code.

## 20. Dashboard Testing Requirements

### Functional tests

- Metric calculations.
- Account status counts.
- Campaign status counts.
- Worker health calculation.
- Delivery success rate.
- Unknown outcome handling.
- Recent activity ordering.
- Quick action navigation.

### Integration tests

- Supabase query behavior.
- RLS restrictions.
- Worker heartbeat updates.
- Campaign execution updates.
- Database failure handling.

### UI tests

- Loading state.
- Empty state.
- Error state.
- Responsive layout.
- Chart rendering.
- Accessibility.
- Navigation links.

## 21. Dashboard Acceptance Criteria

The dashboard is ready when:

- All required widgets are implemented.
- Metrics come from actual database records.
- Worker status uses heartbeat freshness.
- Account health reflects verified states.
- Campaign progress is accurate.
- Unknown delivery outcomes are distinguished.
- Recent activity is accurate.
- Alerts are actionable.
- Loading and error states exist.
- Responsive behavior works.
- Sensitive information remains protected.
- Performance targets are reasonably achieved.

## 22. Future Enhancements

Potential future dashboard improvements:

- Customizable widget layout.
- Advanced campaign analytics.
- Account reliability trends.
- Worker resource monitoring.
- Scheduled campaign calendar.
- Exportable operational reports.
- More advanced alert management.

These features are not required for the initial MVP.

## 23. Final Dashboard Principle

The SAGA Engine dashboard is an operational control center.

It must provide accurate information, highlight important issues and make the next appropriate action clear.

**Never prioritize attractive dashboard numbers over operational truth.**