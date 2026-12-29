# SAGA Engine — Design System

**Document:** DESIGN_SYSTEM.md  
**Project:** SAGA Engine  
**Version:** 1.0  
**Status:** Design Specification  
**Classification:** Internal

---

## 1. Purpose

This document defines the visual foundations and reusable interface components of SAGA Engine.

It establishes a shared design language for all dashboard pages and components.

The objective is to ensure that:

- Every page looks consistent.
- Components are reusable.
- Visual hierarchy is predictable.
- UI development is faster.
- Future features follow established patterns.
- The application maintains a professional SaaS appearance.

This document is the implementation reference for the dashboard's visual system.

## 2. Design Identity

### Product identity

**Name:** SAGA Engine

**Design personality:**
- Modern.
- Professional.
- Technical.
- Minimal.
- Reliable.
- Secure.

### Visual direction

The interface should use a dark navy foundation with blue and cyan accents.

It should feel like a premium operational control panel.

Avoid excessive gradients, decorative illustrations, oversized typography and unnecessary visual effects.

## 3. Color System

All colors must be defined through centralized design tokens.

Do not independently invent colors inside individual components.

### 3.1 Core colors

| Token | Hex | Usage |
|---|---|---|
| `background` | `#0B1220` | Main application background |
| `surface` | `#111B2E` | Secondary surfaces |
| `card` | `#172438` | Cards and panels |
| `card-hover` | `#1C2B42` | Interactive card hover |
| `border` | `#263449` | Borders and dividers |
| `primary` | `#3B82F6` | Primary actions |
| `primary-hover` | `#2563EB` | Primary hover |
| `secondary` | `#22D3EE` | Secondary accent |
| `text-primary` | `#F8FAFC` | Main text |
| `text-secondary` | `#94A3B8` | Supporting text |
| `text-muted` | `#64748B` | Muted labels |

### 3.2 Semantic colors

| Token | Hex | Meaning |
|---|---|---|
| `success` | `#22C55E` | Successful operations |
| `success-bg` | `#14532D` | Success background |
| `warning` | `#F59E0B` | Warnings |
| `warning-bg` | `#78350F` | Warning background |
| `danger` | `#EF4444` | Errors and destructive actions |
| `danger-bg` | `#7F1D1D` | Error background |
| `info` | `#38BDF8` | Informational state |
| `info-bg` | `#0C4A6E` | Information background |

### 3.3 Color usage rules

- Primary blue is reserved for important actions and active interface elements.
- Cyan is a supporting accent, not a replacement for primary blue.
- Green indicates verified success.
- Amber indicates a warning or condition requiring attention.
- Red indicates an error or destructive operation.
- Gray indicates neutral or inactive information.

Do not communicate status through color alone. Include text or icons.

## 4. Typography System

### 4.1 Font family

Preferred font:

**Geist Sans**

Fallback:

`Inter, ui-sans-serif, system-ui, sans-serif`

For code, identifiers and technical values, use a monospace font.

### 4.2 Typography scale

| Token | Size | Weight | Usage |
|---|---:|---|---|
| `text-xs` | 12px | 400 | Metadata |
| `text-sm` | 14px | 400 | Secondary text |
| `text-base` | 16px | 400 | Main body |
| `text-lg` | 18px | 500 | Card headings |
| `text-xl` | 20px | 600 | Section headings |
| `text-2xl` | 24px | 600 | Page headings |
| `text-3xl` | 30px | 700 | Major dashboard headings |

### 4.3 Typography rules

- Use sentence case for page titles.
- Avoid excessive uppercase text.
- Use medium weight for navigation labels.
- Use semibold for important headings.
- Use tabular numerals for metrics and counters.
- Use monospace for IDs, timestamps and technical identifiers when appropriate.

## 5. Spacing System

Use a consistent 4px spacing foundation.

| Token | Value |
|---|---:|
| `space-1` | 4px |
| `space-2` | 8px |
| `space-3` | 12px |
| `space-4` | 16px |
| `space-5` | 20px |
| `space-6` | 24px |
| `space-8` | 32px |
| `space-10` | 40px |
| `space-12` | 48px |
| `space-16` | 64px |

### Spacing rules

- Standard card padding: 20–24px.
- Standard section gap: 24–32px.
- Form field gap: 16px.
- Button horizontal padding: 14–18px.
- Table cell padding: 12–16px.

Use existing spacing tokens instead of arbitrary values.

## 6. Border Radius

| Token | Value | Usage |
|---|---:|---|
| `radius-sm` | 6px | Small controls |
| `radius-md` | 8px | Buttons and inputs |
| `radius-lg` | 12px | Cards |
| `radius-xl` | 16px | Large panels |
| `radius-2xl` | 20px | Dialogs and prominent surfaces |
| `radius-full` | 9999px | Pills and avatars |

Maintain a consistent radius hierarchy.

## 7. Shadows and Elevation

The dark interface should use subtle elevation.

| Level | Usage |
|---|---|
| None | Flat sections |
| Small | Buttons and compact cards |
| Medium | Dropdowns and popovers |
| Large | Dialogs and modals |

Avoid heavy shadows that make the interface appear visually cluttered.

Use borders as the primary method of separating adjacent dark surfaces.

## 8. Iconography

Use **Lucide React**.

### Rules

- Maintain consistent icon sizes.
- Use 16px icons for compact controls.
- Use 18–20px icons for navigation.
- Use 20–24px icons for larger interface elements.
- Avoid mixing unrelated icon styles.
- Provide accessible labels for icon-only controls.

Icons should support meaning rather than replace clear text labels.

## 9. Layout Tokens

### 9.1 Application shell

Recommended desktop layout:

- Sidebar width: 248px.
- Collapsed sidebar width: 72px.
- Header height: 64px.
- Main content padding: 28–32px.
- Main content minimum width: flexible.

### 9.2 Responsive breakpoints

| Breakpoint | Width | Behavior |
|---|---:|---|
| Small | 640px | Mobile layout |
| Medium | 768px | Tablet layout |
| Large | 1024px | Compact desktop |
| Extra large | 1280px | Full dashboard |
| Wide | 1536px | Expanded dashboard |

These breakpoints are design targets. Components must still work between them.

## 10. Button System

All buttons must use shared variants.

### Primary button

Used for the main action.

Examples:
- Add Account.
- Create Campaign.
- Save Changes.
- Approve Campaign.

### Secondary button

Used for supporting actions.

Examples:
- Cancel.
- View Details.
- Synchronize.

### Outline button

Used for lower-priority actions.

### Ghost button

Used for compact interface actions.

### Destructive button

Used for potentially irreversible operations.

Examples:
- Delete Account.
- Revoke Session.
- Delete Campaign.

### Button states

Every button must support:

- Default.
- Hover.
- Focus.
- Active.
- Disabled.
- Loading.

A loading button must prevent accidental repeated submissions.

## 11. Input System

Standard input components must support:

- Label.
- Placeholder.
- Helper text.
- Validation message.
- Disabled state.
- Focus state.
- Error state.

### Input types

- Text.
- Email.
- Password.
- Search.
- Number.
- Date.
- Textarea.
- Select.
- Checkbox.
- Radio.

### Security requirements

- Password fields must mask input.
- Sensitive fields must not be written to browser logs.
- Do not persist authentication secrets in local storage.
- Avoid exposing sensitive values in error messages.

## 12. Card System

Cards are used for grouped information.

### Metric card

Displays:

- Metric title.
- Metric value.
- Optional comparison.
- Supporting icon.

### Status card

Displays:

- System component.
- Current status.
- Last updated timestamp.
- Relevant action.

### Information card

Displays grouped operational details.

### Card rules

- Use consistent padding.
- Maintain consistent borders.
- Avoid unnecessary gradients.
- Avoid excessive card nesting.
- Use meaningful headings.

## 13. Table System

Tables are essential for account, group, campaign and job management.

### Standard table structure

- Table header.
- Table body.
- Rows.
- Cells.
- Optional actions column.

### Table behavior

Support:

- Sorting where useful.
- Filtering.
- Search.
- Pagination.
- Empty states.
- Loading states.
- Responsive overflow.

### Row behavior

Rows should support a subtle hover state.

Do not make an entire row clickable when it contains multiple independent actions unless interaction is unambiguous.

### Data formatting

- Use consistent timestamp formatting.
- Truncate long identifiers visually.
- Provide a way to inspect full identifiers when necessary.
- Use tabular numerals for numerical values.

## 14. Badge and Status System

Use consistent status badges.

### Account statuses

- Connected.
- Disconnected.
- Authentication Required.
- Restricted.
- Error.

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

### Job statuses

- Pending.
- Processing.
- Succeeded.
- Failed.
- Retry Scheduled.
- Unknown Outcome.
- Cancelled.

### Worker statuses

- Online.
- Offline.
- Starting.
- Degraded.
- Error.

Every status must have:

- Consistent label.
- Semantic color.
- Optional supporting icon.
- Clear meaning.

The UI must use the canonical backend status values rather than inventing alternate status strings.

## 15. Dialog and Modal System

Dialogs are used for important actions.

Examples:

- Account authentication.
- Account removal.
- Campaign approval.
- Execution cancellation.
- Security confirmation.

### Dialog structure

1. Title.
2. Description.
3. Main content.
4. Supporting information.
5. Action buttons.

### Behavior

- Close through an explicit close control.
- Support keyboard interaction.
- Manage focus correctly.
- Prevent accidental background interaction.
- Clearly identify destructive actions.

For irreversible operations, confirmation must be explicit.

## 16. Notification System

Use a shared notification system.

### Notification categories

- Success.
- Information.
- Warning.
- Error.

### Examples

Success:
"Campaign approved successfully."

Information:
"Group synchronization started."

Warning:
"Worker has not reported a recent heartbeat."

Error:
"Unable to connect the selected Telegram account."

Notifications must be truthful and based on actual operation results.

## 17. Progress Indicators

Use progress indicators for:

- Campaign execution.
- Group synchronization.
- Account authentication.
- Data loading.

Campaign progress must be derived from real job states.

A job with an unknown delivery outcome must not be counted as successful.

## 18. Empty States

Every data-driven section must have a meaningful empty state.

Examples:

**No accounts**

"Connect an authorized Telegram account to get started."

**No groups**

"No groups have been synchronized yet."

**No campaigns**

"Create your first campaign to begin."

**No execution history**

"No execution activity is available."

Empty states should provide a relevant action when appropriate.

## 19. Skeleton Loading System

Use skeleton components for loading data.

Examples:

- Metric card skeleton.
- Table row skeleton.
- Account card skeleton.
- Campaign list skeleton.
- Dashboard section skeleton.

Skeleton dimensions should approximate the final component to reduce layout shifts.

## 20. Navigation Components

Navigation should use reusable components.

Required elements:

- Sidebar.
- Navigation group.
- Navigation item.
- Active item indicator.
- Breadcrumb.
- Mobile navigation drawer.

Navigation icons and labels must remain consistent throughout the application.

## 21. Form Layout Patterns

Use consistent form patterns.

### Standard form

- Page or section heading.
- Description.
- Form fields.
- Validation.
- Action buttons.

### Multi-step form

Used for campaign creation and complex authentication workflows.

Must include:

- Step indicator.
- Current step.
- Back action.
- Continue action.
- Validation.
- Review before final submission.

Do not discard safe user input when moving between steps.

## 22. Charts and Data Visualization

Charts should be simple and readable.

Potential chart types:

- Bar chart.
- Line chart.
- Donut chart.
- Area chart.

Use charts for actual operational information.

Examples:

- Delivery outcomes over time.
- Campaign performance.
- Account activity.

Do not create visualizations from fabricated statistics.

Every chart should include:

- Clear title.
- Understandable labels.
- Meaningful units.
- Empty state.
- Accessible textual context.

## 23. Design Tokens Implementation

Centralize design tokens in the dashboard theme configuration.

Suggested CSS variable structure:

```css
:root {
  --background: #0B1220;
  --surface: #111B2E;
  --card: #172438;
  --card-hover: #1C2B42;

  --border: #263449;

  --primary: #3B82F6;
  --primary-hover: #2563EB;
  --secondary: #22D3EE;

  --text-primary: #F8FAFC;
  --text-secondary: #94A3B8;
  --text-muted: #64748B;

  --success: #22C55E;
  --warning: #F59E0B;
  --danger: #EF4444;
  --info: #38BDF8;

  --radius-sm: 6px;
  --radius-md: 8px;
  --radius-lg: 12px;
  --radius-xl: 16px;
}
```

This is a foundational example. The implementation may adapt token naming to the installed Tailwind and CSS configuration.

## 24. Component Organization

Suggested component structure:

```text
components/
├── ui/
│   ├── button.tsx
│   ├── input.tsx
│   ├── textarea.tsx
│   ├── select.tsx
│   ├── checkbox.tsx
│   ├── badge.tsx
│   ├── card.tsx
│   ├── dialog.tsx
│   ├── table.tsx
│   ├── skeleton.tsx
│   └── tooltip.tsx
│
├── layout/
│   ├── app-sidebar.tsx
│   ├── app-header.tsx
│   ├── app-shell.tsx
│   ├── page-header.tsx
│   └── mobile-navigation.tsx
│
├── dashboard/
│   ├── metric-card.tsx
│   ├── worker-status-card.tsx
│   ├── account-health-card.tsx
│   └── recent-activity.tsx
│
└── shared/
    ├── status-badge.tsx
    ├── empty-state.tsx
    ├── error-state.tsx
    ├── loading-state.tsx
    └── confirm-dialog.tsx
```

Components must remain reusable and must not contain unrelated business logic.

## 25. Component Development Rules

Every reusable component should:

- Have a clear responsibility.
- Use typed props.
- Support accessible interaction.
- Use centralized design tokens.
- Handle relevant states.
- Avoid unnecessary dependencies.
- Avoid duplicated styling.
- Remain independent of unrelated database operations.

Page-level components should compose reusable components rather than duplicate their implementations.

## 26. Design Quality Checklist

Before accepting a component, verify:

- Correct colors.
- Correct typography.
- Consistent spacing.
- Consistent radius.
- Appropriate iconography.
- Responsive behavior.
- Keyboard accessibility.
- Loading state.
- Empty state.
- Error state.
- Disabled state.
- No unnecessary animation.
- No exposed sensitive information.

## 27. Design System Acceptance Criteria

The design system is ready when:

- Design tokens are centralized.
- Typography is consistent.
- Spacing is consistent.
- Button variants are implemented.
- Input components are reusable.
- Cards are reusable.
- Tables follow common patterns.
- Status badges use canonical states.
- Dialogs are accessible.
- Loading and empty states are standardized.
- Navigation is reusable.
- Responsive behavior is defined.

## 28. Final Design Principle

Every interface component must contribute to clarity, usability or operational understanding.

**Build one consistent system, not a separate visual language for every page.**