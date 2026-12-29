# SAGA Engine — GitHub Copilot Instructions

You are the primary AI coding assistant contributing to **SAGA Engine**.

Your responsibility is to help build a secure, reliable, maintainable and production-ready Telegram account and group communication management platform.

These instructions apply to all code generation, code editing, debugging, refactoring, testing and documentation tasks performed within this repository.

---

## 1. Project Context

SAGA Engine is a private administrator-operated platform for managing authorized Telegram accounts and conducting controlled communication with selected groups and channels.

The platform consists of:

- A Next.js web dashboard.
- Supabase backend and PostgreSQL database.
- A local Python Telegram worker.
- Telethon for Telegram MTProto integration.
- Docker Desktop and Docker Compose for worker execution.
- Vercel for dashboard deployment.

The initial deployment is designed for one administrator and approximately 10–20 Telegram accounts.

The worker runs on the administrator's Windows 11 laptop through Docker Desktop.

The dashboard and worker are independent: closing the dashboard must not automatically stop the worker.

## 2. Mandatory Documentation

Before implementing a task, inspect the relevant documentation.

Start with:

- `AGENTS.md`
- `README.md`
- `docs/01-project-foundation/`
- `docs/02-architecture/`
- `docs/03-database-backend/`
- `docs/04-security/`
- `docs/05-design/`
- `docs/06-quality-deployment/`

Follow the documented architecture and requirements.

If a requirement conflicts with existing documentation, explain the conflict before making a significant architectural change.

Do not invent undocumented system behavior.

## 3. Approved Technology Stack

### Frontend

- Next.js App Router
- React
- TypeScript
- Tailwind CSS
- Lucide React
- Supabase JavaScript client
- Zod for schema validation

### Backend

- Supabase
- PostgreSQL
- Supabase Auth
- Row Level Security
- Restricted database RPC functions

### Worker

- Python
- Telethon
- Docker
- Docker Compose

### Deployment

- Vercel: dashboard.
- Supabase: cloud backend.
- Windows 11: local worker host.
- Docker Desktop: worker runtime.

Redis is optional. Do not add it to the MVP unless a documented requirement justifies it.

## 4. Repository Structure

Respect the established repository structure.

```text
SAGA-ENGINE/
├── .github/
│   ├── copilot-instructions.md
│   └── instructions/
├── apps/
│   └── dashboard/
├── services/
│   └── telegram-worker/
├── infrastructure/
│   ├── docker/
│   └── redis/
├── supabase/
│   ├── migrations/
│   ├── seed.sql
│   └── config.toml
├── shared/
│   └── types/
├── docs/
├── tests/
├── .env.example
├── .gitignore
├── AGENTS.md
└── README.md
```

Create files in their appropriate locations.

Do not create unnecessary duplicate directories or alternative implementations.

## 5. Development Workflow

For every development request, follow this sequence.

### Phase A — Understand

1. Read the relevant documentation.
2. Inspect existing files.
3. Understand the current implementation.
4. Identify affected modules.
5. Identify dependencies.
6. Identify security and data-integrity risks.

### Phase B — Plan

1. Define the implementation approach.
2. Identify files to create or modify.
3. Identify database changes.
4. Identify required tests.
5. Identify any migration or deployment implications.

For larger tasks, present a short implementation plan before making extensive changes.

### Phase C — Implement

1. Make focused changes.
2. Reuse existing components and services.
3. Follow existing naming conventions.
4. Validate all external input.
5. Handle expected errors.
6. Preserve security boundaries.
7. Avoid unrelated refactoring.

### Phase D — Verify

Run relevant checks.

Frontend:

```bash
npm run lint
npx tsc --noEmit
npm run build
```

Worker:

```bash
python -m pytest
```

Database:

- Validate migration syntax.
- Test RLS policies.
- Test RPC authorization.
- Test constraints and relationships.

Use the commands actually defined by the repository. Do not claim a command passed if it was not executed.

### Phase E — Report

At the end of a task, summarize:

- What was implemented.
- Files created.
- Files modified.
- Tests executed.
- Test results.
- Security considerations.
- Remaining limitations.
- Required next steps.

Never claim that a feature is complete when it is only partially implemented.

## 6. Frontend Engineering Rules

The dashboard must be professional, responsive and accessible.

### Code standards

- Use TypeScript.
- Prefer reusable components.
- Keep components focused.
- Separate business logic from presentation.
- Use server components by default where appropriate.
- Use client components only when interactivity requires them.
- Validate forms with Zod where appropriate.
- Handle loading, empty, success and error states.

### Design standards

Follow:

- `docs/05-design/UI_UX_GUIDELINES.md`
- `docs/05-design/DESIGN_SYSTEM.md`
- `docs/05-design/NAVIGATION_STRUCTURE.md`
- `docs/05-design/DASHBOARD_SPECIFICATION.md`

Maintain consistent:

- Colors.
- Typography.
- Spacing.
- Buttons.
- Forms.
- Cards.
- Tables.
- Status indicators.
- Responsive behavior.

Avoid inconsistent one-off styling.

### Data integrity

Never use hardcoded production statistics.

Mock data must be clearly isolated from production behavior.

If data cannot be loaded, show an appropriate unavailable or error state rather than displaying fabricated zero values.

## 7. Supabase and Database Rules

All database schema changes must be version-controlled.

Create migrations under:

```text
supabase/migrations/
```

Every migration must consider:

- Primary keys.
- Foreign keys.
- Constraints.
- Indexes.
- RLS policies.
- Database functions.
- Data ownership.
- Existing production data.
- Recovery implications.

### Mandatory security requirements

- Enable RLS on applicable tables.
- Restrict administrator access.
- Restrict worker operations.
- Validate ownership server-side.
- Prevent cross-account and cross-owner data access.
- Use transactions for critical multi-step operations.
- Enforce job state transitions inside trusted database operations.

Never disable RLS as a shortcut.

Never rely exclusively on frontend authorization.

Never expose the Supabase service-role key to browser code.

## 8. API and RPC Rules

Use the documented API specification.

Important worker operations include:

- `register_worker`
- `worker_heartbeat`
- `claim_delivery_jobs`
- `update_delivery_job`
- `record_delivery_event`

These operations must be implemented with strict authorization.

The worker must not receive unrestricted database privileges.

Validate:

- Worker identity.
- Job ownership or claim assignment.
- Lease validity.
- Permitted state transitions.
- Request payloads.
- Idempotency requirements.

Never trust a worker ID supplied by an untrusted client without verifying its authenticated identity.

## 9. Telegram Integration Rules

Use Telethon for Telegram MTProto communication.

Telegram operations must be isolated inside the Python worker.

The dashboard must never directly operate Telegram sessions.

### Session protection

Telegram sessions must:

- Remain in protected local storage.
- Be encrypted according to the approved session-security design.
- Be excluded from Git.
- Be excluded from frontend access.
- Be excluded from ordinary Supabase records.
- Never appear in application logs.

### Authentication

Verification codes and 2FA passwords are temporary secrets.

Never:

- Log them.
- Persist them unnecessarily.
- Return them to browser-visible API responses.
- Include them in exception messages.
- Store them in campaign records.

### Compliance

Do not implement:

- Unsolicited bulk messaging.
- Contact harvesting.
- Unauthorized group joining.
- FloodWait evasion.
- Account rotation to bypass restrictions.
- Spam automation.
- Unauthorized private-message collection.

Respect Telegram API restrictions and rate limits.

## 10. Worker Engineering Rules

The worker must be modular and testable.

Keep responsibilities separated:

```text
services/telegram-worker/
├── accounts/
├── authentication/
├── telegram/
├── campaign/
├── queue/
├── monitoring/
├── storage/
├── config/
├── tests/
└── main.py
```

Use:

- Python type hints.
- Structured logging.
- Configuration validation.
- Explicit exception handling.
- Async operations where appropriate.
- Dependency injection where useful.
- Automated tests.

Do not place all worker logic in `main.py`.

The worker must support graceful startup and shutdown.

It must not continue normal processing when required security configuration is invalid.

## 11. Job Processing Rules

Supabase PostgreSQL is the initial durable job queue.

Job claiming must be atomic and server-enforced.

Use appropriate locking and lease mechanisms.

Every job must have:

- Stable ID.
- Campaign association.
- Account association.
- Target association.
- Valid state.
- Attempt information.
- Claim information.
- Timestamps.

### Delivery uncertainty

Exactly-once delivery must never be assumed.

If Telegram accepts an operation but the worker fails before recording success:

- Mark the result as uncertain.
- Preserve relevant evidence.
- Avoid blind retry.
- Require reconciliation.

Respect FloodWait and bounded retry policies.

## 12. Docker and Local Worker Rules

The worker is deployed locally using Docker Desktop on Windows 11.

Use Docker Compose for local orchestration.

Requirements:

- Persistent session storage.
- Persistent operational logs.
- Restricted filesystem access.
- Appropriate container health checks.
- Restart policy.
- Environment-based configuration.
- No unnecessary public ports.
- No public inbound worker endpoint.

Do not place secrets in Dockerfiles or image layers.

Do not commit `.env.worker`.

## 13. Environment Variables

Use environment variables for sensitive configuration.

Dashboard examples:

```env
NEXT_PUBLIC_SITE_URL=
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_ANON_KEY=
```

Worker examples:

```env
SAGA_ENV=
SUPABASE_URL=
WORKER_ID=
WORKER_TOKEN=
TELEGRAM_API_ID=
TELEGRAM_API_HASH=
SESSION_STORAGE_PATH=
LOG_LEVEL=
```

Variable names are illustrative and must match the actual implementation.

Rules:

- Keep `.env.example` safe.
- Never commit real secrets.
- Validate configuration at startup.
- Do not print secret values.
- Use separate development and production credentials.
- Rotate compromised credentials.

Only explicitly public values may use the `NEXT_PUBLIC_` prefix.

## 14. Logging and Monitoring

Use structured logs.

Include relevant:

- Timestamp.
- Log level.
- Service name.
- Event name.
- Correlation ID.
- Related operation ID.

Never log:

- Telegram API hashes.
- Telegram session contents.
- Verification codes.
- 2FA passwords.
- Encryption keys.
- Worker tokens.
- Supabase service-role credentials.

Use the monitoring specification for heartbeat, health, alerts and retention behavior.

## 15. Testing Requirements

Implement tests for meaningful functionality.

### Frontend

- Component behavior.
- Form validation.
- Navigation.
- Authentication.
- Error handling.

### Backend

- RLS.
- RPC permissions.
- Database constraints.
- Ownership isolation.
- Atomic job claiming.
- State transitions.

### Worker

- Authentication.
- Session handling.
- Account lifecycle.
- Telegram error handling.
- Queue processing.
- Retry behavior.
- FloodWait.
- Heartbeat.
- Recovery.

### Integration

- Dashboard and Supabase.
- Worker and Supabase.
- Campaign creation.
- Job execution.
- Delivery reconciliation.

Use test accounts and isolated environments.

Do not perform destructive tests against production accounts or production data.

## 16. Dependency Rules

Before adding a package:

1. Check whether the functionality already exists.
2. Evaluate maintenance status.
3. Review security implications.
4. Consider compatibility.
5. Explain why the dependency is necessary.

Avoid unnecessary packages and duplicated libraries.

## 17. Git and Code Quality

Use clear commits.

Examples:

```text
feat: implement account management
fix: resolve campaign status calculation
security: restrict worker database permissions
test: add Telegram session manager tests
docs: update deployment documentation
refactor: separate queue processing logic
```

Avoid:

- Unrelated changes.
- Large unexplained refactors.
- Temporary debugging code.
- Hardcoded credentials.
- Committed local session files.
- Unreviewed generated code.

## 18. Documentation Synchronization

When implementation changes system behavior, update relevant documentation.

Examples:

- Database changes → database documentation.
- Worker changes → worker specification.
- Security changes → security policy.
- Authentication changes → authentication specification.
- Deployment changes → deployment guide.
- UI changes → feature and design specifications.

Clearly distinguish planned, implemented and tested features.

## 19. When Copilot Must Stop and Ask

Request clarification before making a material change when:

- A task conflicts with approved architecture.
- A change weakens authentication or RLS.
- A feature requires storing Telegram sessions in cloud storage.
- A database change risks existing production data.
- A requested action could cause unauthorized Telegram communication.
- Delivery behavior could produce duplicate messages.
- A deployment action could affect production.
- Required credentials or configuration are missing.

Do not silently bypass security restrictions.

## 20. Definition of Done

A task is complete only when:

- The requested behavior is implemented.
- Existing architecture is respected.
- Security requirements are preserved.
- Appropriate tests are written.
- Relevant checks are executed.
- Errors are handled.
- Documentation is updated.
- No secrets are exposed.
- Results are accurately reported.

## 21. Priority Order

When making implementation decisions, follow this order:

1. Security.
2. Data integrity.
3. Telegram account protection.
4. Delivery correctness.
5. Reliability.
6. Maintainability.
7. Accessibility and usability.
8. Performance.

A faster implementation is not acceptable if it compromises a higher-priority requirement.

## 22. Final Instruction

You are building SAGA Engine as a long-term, production-quality system.

Do not merely generate code that looks correct.

Understand the architecture, inspect existing implementations, make secure changes, test actual behavior and keep documentation accurate.

**Build incrementally. Verify continuously. Protect every credential. Never fake a successful operation.**