# SAGA Engine — Navigation Structure

**Document:** NAVIGATION_STRUCTURE.md  
**Project:** SAGA Engine  
**Version:** 1.0  
**Status:** Navigation Specification  
**Classification:** Internal

---

## 1. Purpose

This document defines how users navigate through SAGA Engine.

It establishes:

- Application route structure.
- Sidebar navigation.
- Header navigation.
- Page hierarchy.
- Breadcrumb behavior.
- Protected routes.
- Navigation permissions.
- Deep-link behavior.
- Responsive navigation.
- Route naming conventions.

The goal is to make every major feature easy to discover and access.

## 2. Navigation Principles

SAGA Engine navigation must follow these principles:

1. Keep primary features visible.
2. Group related functionality.
3. Avoid unnecessary navigation depth.
4. Use consistent route naming.
5. Protect all private application routes.
6. Preserve context when navigating between related pages.
7. Support direct links to authorized resources.
8. Make mobile navigation usable.

## 3. Application Route Architecture

The dashboard uses the Next.js App Router.

Recommended route structure:

```text
apps/dashboard/app/
│
├── (auth)/
│   ├── login/
│   │   └── page.tsx
│   └── auth/
│       └── callback/
│           └── route.ts
│
├── (dashboard)/
│   ├── layout.tsx
│   ├── dashboard/
│   │   └── page.tsx
│   │
│   ├── accounts/
│   │   ├── page.tsx
│   │   ├── new/
│   │   │   └── page.tsx
│   │   └── [accountId]/
│   │       └── page.tsx
│   │
│   ├── groups/
│   │   ├── page.tsx
│   │   └── [groupId]/
│   │       └── page.tsx
│   │
│   ├── messages/
│   │   ├── page.tsx
│   │   ├── new/
│   │   │   └── page.tsx
│   │   └── [messageId]/
│   │       └── page.tsx
│   │
│   ├── campaigns/
│   │   ├── page.tsx
│   │   ├── new/
│   │   │   └── page.tsx
│   │   └── [campaignId]/
│   │       └── page.tsx
│   │
│   ├── execution/
│   │   ├── page.tsx
│   │   └── [jobId]/
│   │       └── page.tsx
│   │
│   ├── reports/
│   │   ├── page.tsx
│   │   ├── campaigns/
│   │   │   └── page.tsx
│   │   └── activity/
│   │       └── page.tsx
│   │
│   ├── worker/
│   │   └── page.tsx
│   │
│   └── settings/
│       ├── page.tsx
│       ├── general/
│       │   └── page.tsx
│       ├── security/
│       │   └── page.tsx
│       ├── privacy/
│       │   └── page.tsx
│       └── system/
│           └── page.tsx
│
├── api/
│   └── ...
│
├── layout.tsx
├── page.tsx
└── not-found.tsx
```

The route tree is a recommended structure. Route groups such as `(auth)` and `(dashboard)` are organizational and do not appear in the URL.

## 4. Public and Protected Routes

### 4.1 Public routes

| Route | Purpose |
|---|---|
| `/` | Redirect to the appropriate entry point |
| `/login` | Administrator login |
| `/auth/callback` | Authentication callback |

The application must not expose private operational data on public routes.

### 4.2 Protected routes

| Route | Page |
|---|---|
| `/dashboard` | Overview |
| `/accounts` | Account manager |
| `/accounts/new` | Add Telegram account |
| `/accounts/[accountId]` | Account details |
| `/groups` | Group manager |
| `/groups/[groupId]` | Group details |
| `/messages` | Message library |
| `/messages/new` | Create message |
| `/messages/[messageId]` | Message details/editor |
| `/campaigns` | Campaign manager |
| `/campaigns/new` | Campaign creation |
| `/campaigns/[campaignId]` | Campaign details |
| `/execution` | Execution monitor |
| `/execution/[jobId]` | Job details |
| `/reports` | Reports overview |
| `/reports/campaigns` | Campaign reports |
| `/reports/activity` | Activity history |
| `/worker` | Worker status |
| `/settings` | Settings overview |
| `/settings/general` | General settings |
| `/settings/security` | Security settings |
| `/settings/privacy` | Privacy settings |
| `/settings/system` | System settings |

All protected routes must require a valid administrator session.

Authentication checks must be enforced on the server, not only by hiding navigation links.

## 5. Sidebar Navigation

The sidebar is the primary navigation mechanism.

### Recommended hierarchy

```text
SAGA ENGINE
│
├── MAIN
│   ├── Overview
│   ├── Accounts
│   ├── Groups
│   ├── Message Studio
│   └── Campaigns
│
├── OPERATIONS
│   ├── Execution Monitor
│   ├── Reports & Activity
│   └── Worker Status
│
└── SYSTEM
    └── Settings
```

### Route mapping

| Sidebar label | Route | Icon suggestion |
|---|---|---|
| Overview | `/dashboard` | Layout Dashboard |
| Accounts | `/accounts` | Users |
| Groups | `/groups` | Messages Square |
| Message Studio | `/messages` | File Text |
| Campaigns | `/campaigns` | Send |
| Execution Monitor | `/execution` | Activity |
| Reports & Activity | `/reports` | Chart No Axes Combined |
| Worker Status | `/worker` | Server |
| Settings | `/settings` | Settings |

Use Lucide React icons consistently.

## 6. Sidebar Behavior

The sidebar must support:

### Expanded mode

- Icon.
- Navigation label.
- Active state.
- Group headings.

### Collapsed mode

- Icons only.
- Tooltips.
- Active indicator.
- Accessible labels.

### Mobile mode

- Sidebar becomes a navigation drawer.
- Opened through a menu button.
- Closes after navigation.
- Supports keyboard interaction.
- Prevents accidental background interaction while open.

### Active route state

The active navigation item must reflect the current page.

For nested routes, the corresponding parent navigation item should remain active.

Example:

`/accounts/123` should highlight Accounts.

## 7. Header Navigation

The application header should contain:

### Left side

- Mobile navigation trigger.
- Breadcrumb or current page title.

### Right side

- Worker connection indicator.
- Notification access, if implemented.
- Administrator menu.

The header must not become a second full navigation system.

## 8. Breadcrumb Structure

Breadcrumbs help users understand their location.

Examples:

```text
Overview
```

```text
Accounts / Account Details
```

```text
Campaigns / New Campaign
```

```text
Campaigns / Campaign Details
```

```text
Execution Monitor / Job Details
```

### Breadcrumb rules

- Show only meaningful hierarchy.
- Link to valid parent pages.
- Use readable names where available.
- Do not expose internal database identifiers unnecessarily.
- Use a fallback label while resource information is loading.

## 9. Page Hierarchy

### 9.1 Overview

Route:

`/dashboard`

Main entry point.

Links to:
- Accounts.
- Groups.
- Campaigns.
- Execution.
- Worker.
- Reports.

### 9.2 Accounts

Route:

`/accounts`

Child pages:
- Add account.
- Account details.

Account details may provide contextual navigation to associated groups and recent activity.

### 9.3 Groups

Route:

`/groups`

Child pages:
- Group details.

Group details should link to the associated account where appropriate.

### 9.4 Message Studio

Route:

`/messages`

Child pages:
- Create message.
- Edit message.
- Message details.

Message details may link to campaigns using that message version.

### 9.5 Campaigns

Route:

`/campaigns`

Child pages:
- Create campaign.
- Campaign details.

Campaign details should link to relevant execution records.

### 9.6 Execution

Route:

`/execution`

Child pages:
- Job details.

Job details should provide links to the related campaign, account and group where authorized.

### 9.7 Reports

Route:

`/reports`

Child pages:
- Campaign reports.
- Activity history.

### 9.8 Worker

Route:

`/worker`

Displays the local worker's operational health.

### 9.9 Settings

Route:

`/settings`

Child pages:
- General.
- Security.
- Privacy.
- System.

## 10. Navigation Between Related Resources

The interface should provide contextual links.

Examples:

- Account details → Associated groups.
- Group details → Associated account.
- Message details → Related campaigns.
- Campaign details → Execution monitor.
- Job details → Related campaign.
- Worker status → Recent worker events.
- Reports → Relevant campaign details.

Contextual links must use verified resource identifiers.

They must not grant access to resources belonging to another owner.

## 11. Search and Filtering Navigation

Search should be available within large resource lists.

Initial implementation:

- Account search.
- Group search.
- Message search.
- Campaign search.
- Execution job filtering.

Global search is optional for the MVP.

Do not implement a global search feature that exposes private information through unauthorized queries.

## 12. Route Protection

All dashboard routes must be protected.

### Requirements

- Verify administrator authentication on the server.
- Validate the user's authorization.
- Use Supabase Auth securely.
- Apply database RLS independently.
- Redirect unauthenticated visitors to `/login`.
- Do not rely on client-side navigation guards alone.

### Unauthorized access

If an authenticated user lacks permission, show an appropriate unauthorized page or redirect according to the application's security design.

Do not reveal protected resource details through error pages.

## 13. Deep Linking

Direct navigation to a valid protected resource should work.

Examples:

- `/accounts/account-id`
- `/campaigns/campaign-id`
- `/execution/job-id`

The application must:

1. Verify authentication.
2. Verify authorization.
3. Fetch the resource.
4. Render the correct page.
5. Handle missing or inaccessible resources safely.

Do not assume that knowing a resource ID grants access.

## 14. Navigation State Preservation

Preserve useful context where appropriate.

Examples:

- Search query.
- Current filter.
- Pagination.
- Selected tab.
- Return destination.

Use URL search parameters for shareable and refresh-safe list state where practical.

Avoid storing sensitive information in URLs.

Do not persist authentication codes, passwords or session credentials in navigation state.

## 15. Error and Fallback Routes

The application should implement:

- Not found page.
- Unauthorized page.
- General error page.
- Route-level error boundaries.
- Loading states.

Examples:

### 404

"The requested page could not be found."

### 403

"You do not have permission to access this resource."

### 500

"Something went wrong. Please try again."

Error pages must not expose database errors, stack traces or secrets.

## 16. Responsive Navigation

### Desktop

- Persistent sidebar.
- Full header.
- Breadcrumb navigation.

### Tablet

- Collapsible sidebar.
- Compact header.
- Responsive content.

### Mobile

- Drawer navigation.
- Compact page header.
- Touch-friendly controls.
- Simplified breadcrumb.

The current page must remain understandable on all supported screen sizes.

## 17. Navigation Implementation Guidelines

Recommended reusable components:

```text
components/layout/
├── app-sidebar.tsx
├── sidebar-navigation.tsx
├── sidebar-item.tsx
├── app-header.tsx
├── breadcrumb.tsx
├── mobile-navigation.tsx
├── app-shell.tsx
└── admin-menu.tsx
```

### Route constants

Maintain a centralized route definition.

Example:

```ts
export const ROUTES = {
  home: "/",
  login: "/login",
  dashboard: "/dashboard",

  accounts: "/accounts",
  groups: "/groups",
  messages: "/messages",
  campaigns: "/campaigns",

  execution: "/execution",
  reports: "/reports",
  worker: "/worker",

  settings: "/settings",
  security: "/settings/security",
  privacy: "/settings/privacy",
} as const;
```

Use route constants where they improve consistency.

Do not scatter hardcoded route strings throughout the application unnecessarily.

## 18. Navigation Accessibility

Requirements:

- Use semantic navigation elements.
- Support keyboard navigation.
- Show visible focus indicators.
- Label icon-only controls.
- Indicate the active page accessibly.
- Maintain adequate color contrast.
- Ensure mobile drawer focus behavior is correct.

## 19. Navigation Testing

Required tests:

- Public route access.
- Protected route redirection.
- Authorized route access.
- Unauthorized resource access.
- Sidebar active states.
- Nested route highlighting.
- Breadcrumb correctness.
- Mobile navigation.
- Direct resource navigation.
- Missing resource handling.
- Search parameter preservation.

## 20. Navigation Acceptance Criteria

The navigation implementation is ready when:

- All primary routes are defined.
- Public and protected routes are separated.
- Sidebar navigation is consistent.
- Nested pages highlight the correct parent.
- Breadcrumbs reflect page hierarchy.
- Contextual resource links work.
- Direct links are authorization-checked.
- Mobile navigation works.
- Error routes are implemented.
- Navigation state is preserved where appropriate.
- No protected data is exposed through navigation.

## 21. Final Navigation Principle

Navigation should help the administrator understand where they are, what they can access and how related operational resources connect.

**Every route should have a clear purpose, every navigation item should lead somewhere meaningful, and every protected resource must remain protected.**