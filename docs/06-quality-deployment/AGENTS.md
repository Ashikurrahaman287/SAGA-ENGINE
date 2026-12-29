# SAGA Engine — AI Agent Development Instructions

**Document:** AGENTS.md  
**Project:** SAGA Engine  
**Version:** 1.0  
**Status:** Mandatory Development Rules  
**Applies to:** GitHub Copilot, AI Coding Agents and Human Contributors

---

## 1. Project Identity

SAGA Engine is a private Telegram account and group communication management platform.

It provides an administrator with a controlled environment to:

- Connect authorized Telegram accounts.
- Synchronize accessible groups and channels.
- Create and manage message templates.
- Prepare communication campaigns.
- Select authorized accounts and destinations.
- Review and approve campaigns.
- Execute approved communication tasks.
- Monitor delivery outcomes.
- Review operational activity and reports.

SAGA Engine is designed for legitimate, authorized communication.

It must not become a spam platform, unsolicited bulk messaging tool or Telegram restriction-evasion system.

## 2. Primary Development Objective

Build a production-quality application using the architecture and specifications documented in this repository.

The agent must:

1. Read relevant project documentation before implementation.
2. Follow existing architectural decisions.
3. Preserve security and privacy requirements.
4. Write maintainable, testable code.
5. Avoid unnecessary dependencies.
6. Implement real functionality rather than mock production behavior.
7. Validate changes before declaring tasks complete.
8. Document important implementation decisions.

Do not independently redesign the architecture without identifying the impact and proposing an explicit architectural decision.

## 3. Authoritative Documentation

Before implementing a feature, consult the relevant documents.

| Area | Required documentation |
|---|---|
| Product requirements | `docs/01-project-foundation/` |
| System architecture | `docs/02-architecture/` |
| Database and backend | `docs/03-database-backend/` |
| Security and authentication | `docs/04-security/` |
| UI and UX | `docs/05-design/` |
| Testing and deployment | `docs/06-quality-deployment/` |

Important documents include:

- `README.md`
- `PROJECT_OVERVIEW.md`
- `PRODUCT_REQUIREMENTS.md`
- `FEATURE_SPECIFICATION.md`
- `SYSTEM_ARCHITECTURE.md`
- `TECH_STACK.md`
- `DATABASE_SCHEMA.md`
- `SECURITY_POLICY.md`
- `AUTHENTICATION_SPECIFICATION.md`
- `TELEGRAM_INTEGRATION.md`
- `WORKER_SPECIFICATION.md`
- `QUEUE_AND_JOB_PROCESSING.md`
- `DEPLOYMENT_GUIDE.md`
- `BACKUP_AND_RECOVERY.md`
- `MONITORING_AND_LOGGING.md`

If documentation conflicts, identify the conflict before implementing the affected feature.

Do not silently choose an interpretation that changes security, data ownership or system behavior.

## 4. Technology Stack

Use the approved technology stack.

### Dashboard

- Next.js App Router
- React
- TypeScript
- Tailwind CSS
- Lucide React
- Supabase JavaScript client
- Zod for validation where appropriate

### Backend

- Supabase
- PostgreSQL
- Supabase Auth
- Row Level Security
- Database functions and restricted RPCs

### Telegram Worker

- Python
- Telethon
- Docker
- Docker Compose

### Infrastructure

- Vercel for the dashboard.
- Supabase for backend services.
- Local Windows 11 laptop for the worker.
- Docker Desktop for local worker execution.

Redis is optional and must not be introduced as a mandatory dependency without a documented need.

## 5. Repository Structure

Follow the established repository organization.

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

Do not create alternative application roots or duplicate modules without a clear reason.

## 6. Architecture Rules

### 6.1 Dashboard

The Next.js application is the administrator interface.

It must:

- Provide protected administrator access.
- Display real Supabase data.
- Use server-side operations for privileged actions.
- Validate user input.
- Handle errors explicitly.
- Never expose private credentials.
- Never directly access local Telegram session files.

### 6.2 Supabase

Supabase is the cloud data and application backend.

It must:

- Enforce Row Level Security.
- Maintain relational integrity.
- Store campaign and job records.
- Maintain audit records.
- Provide restricted worker operations.
- Enforce valid job-state transitions.
- Support atomic job claiming.

Never rely on frontend-only authorization.

### 6.3 Telegram Worker

The Python worker is responsible for Telegram MTProto operations.

It must:

- Run inside Docker.
- Use Telethon.
- Maintain protected local session storage.
- Authenticate with Supabase using restricted worker credentials.
- Poll for authorized work.
- Validate account and target permissions.
- Execute approved jobs.
- Report outcomes.
- Send heartbeats.
- Handle failures safely.

The worker must not require a publicly accessible inbound endpoint.

### 6.4 System boundaries

Never move Telegram session credentials into:

- The browser.
- Frontend JavaScript.
- Public APIs.
- GitHub.
- Ordinary Supabase database records.
- Public file storage.
- Application logs.

## 7. Security Rules

Security is mandatory, not optional.

The agent must never:

1. Commit real API keys.
2. Expose Supabase service-role credentials to the browser.
3. Hardcode Telegram API credentials.
4. Log Telegram verification codes.
5. Log two-factor authentication passwords.
6. Log session contents.
7. Store encryption keys beside encrypted session backups.
8. Disable RLS to make a feature work.
9. Trust unvalidated client-supplied ownership IDs.
10. Expose worker credentials in frontend responses.
11. Add public access to private worker resources.
12. Bypass authentication for convenience.

All secrets must be provided through approved environment configuration or protected secret storage.

Use `.env.example` for variable names and safe placeholders only.

## 8. Authentication Rules

SAGA Engine has three separate authentication domains:

### Administrator authentication

Use Supabase Auth.

Only the authorized administrator should access protected dashboard functionality.

### Worker authentication

Use a dedicated, restricted worker identity.

Worker credentials must have limited permissions and support revocation or rotation.

### Telegram authentication

Use Telethon and Telegram's official MTProto authentication flow.

Verification codes and 2FA passwords must be handled as temporary secrets.

Do not confuse Telegram authentication with administrator authentication.

## 9. Database Development Rules

All database changes must use version-controlled Supabase migrations.

Never make undocumented production schema changes.

Every migration must consider:

- Existing data.
- Foreign keys.
- Indexes.
- RLS policies.
- Database functions.
- Constraints.
- Rollback or recovery implications.

### Mandatory database rules

- Use appropriate primary keys.
- Define foreign-key relationships.
- Enforce ownership boundaries.
- Add indexes for frequently queried fields.
- Use database constraints for critical invariants.
- Validate state transitions server-side.
- Prevent cross-owner references.
- Use transactions for multi-step critical operations.

Never assume that hiding a UI element protects the underlying database operation.

## 10. Job Processing Rules

The delivery queue must use Supabase PostgreSQL as its initial durable job system.

Redis is not required for the MVP.

### Mandatory behavior

- Jobs must have stable identifiers.
- Job creation must be idempotent.
- Job claiming must be atomic.
- Claims must use server-enforced worker identity.
- Leases must support recovery.
- Job transitions must be validated.
- Retry attempts must be bounded.
- FloodWait must be respected.
- Cancellation must be handled safely.

### Delivery uncertainty

Telegram operations cannot be treated as exactly-once transactions with PostgreSQL.

If a worker crashes after Telegram accepts an operation but before the database records success:

- Preserve the uncertain outcome.
- Do not blindly retry.
- Record available evidence.
- Require reconciliation where appropriate.

Never convert unknown outcomes into confirmed failures or successes without evidence.

## 11. Telegram Compliance Rules

Only authorized Telegram accounts and destinations may be used.

The system must not implement:

- Unsolicited bulk messaging.
- Contact harvesting.
- Unauthorized group joining.
- Spam campaigns.
- Telegram restriction bypass.
- FloodWait evasion.
- Account rotation to evade platform restrictions.
- Unauthorized private-message collection.
- Automated behavior intended to deceive recipients.

All campaign execution must be controlled by administrator approval and applicable Telegram platform rules.

## 12. Frontend Development Standards

The dashboard must be professional, responsive and accessible.

### UI requirements

- Consistent design system.
- Clear navigation.
- Responsive layouts.
- Reusable components.
- Consistent typography.
- Accessible form labels.
- Loading states.
- Empty states.
- Error states.
- Success feedback.
- Confirmation for destructive actions.

### Data requirements

- Never fabricate statistics.
- Never display fake worker health.
- Never show fake Telegram connection states.
- Never show sample delivery results as real production records.
- Clearly distinguish unavailable data from zero values.

Mock data may only be used in explicitly identified development or test environments.

## 13. Python Worker Standards

Use:

- Type hints.
- Clear module boundaries.
- Structured logging.
- Explicit exception handling.
- Configuration validation.
- Asynchronous operations where appropriate.
- Testable service abstractions.

Do not put the entire worker implementation in one file.

Keep these responsibilities separated:

- Account management.
- Authentication.
- Telegram client management.
- Session storage.
- Queue processing.
- Job execution.
- Monitoring.
- Logging.
- Supabase communication.

Never swallow exceptions silently.

## 14. Error Handling

Every significant operation must handle expected failures.

Examples:

- Authentication failure.
- Database connection failure.
- Telegram network failure.
- FloodWait.
- Invalid target.
- Missing permissions.
- Session corruption.
- Worker shutdown.
- Job lease expiration.
- Unknown delivery outcome.

Errors should be categorized and logged without exposing secrets.

User-facing errors must be understandable and must not reveal sensitive internal implementation details.

## 15. Testing Requirements

Every meaningful feature must include appropriate tests.

### Frontend

- Component tests.
- Form validation.
- Authentication behavior.
- Error-state rendering.
- Route protection.

### Backend

- Database constraints.
- RLS policies.
- RPC permissions.
- Job claiming.
- State transitions.
- Ownership isolation.

### Worker

- Account lifecycle.
- Authentication handling.
- Session handling.
- Queue processing.
- Retry logic.
- FloodWait handling.
- Worker heartbeat.
- Recovery behavior.

### Integration

- Dashboard-to-Supabase operations.
- Worker-to-Supabase communication.
- Campaign execution lifecycle.
- Delivery reconciliation.

Never claim that a test passed without actually running it.

## 16. Dependency Management

Before introducing a new dependency:

1. Check whether an existing dependency can solve the problem.
2. Evaluate maintenance status.
3. Evaluate security implications.
4. Consider bundle size and performance.
5. Explain why it is needed.

Do not install unnecessary packages.

Do not use abandoned or unmaintained libraries without explicit justification.

Pin or constrain dependency versions appropriately.

## 17. Environment and Configuration

Use separate environment configurations for development and production.

Never mix real production credentials with test configuration.

Required practices:

- Validate required environment variables at startup.
- Fail safely when required configuration is missing.
- Never print secret values.
- Never commit real environment files.
- Keep configuration documented.
- Rotate credentials when compromised.

The worker must not start normal job processing when required security configuration is invalid.

## 18. Git and Change Management

Use clear, focused commits.

Suggested commit format:

```text
feat: add Telegram account manager
fix: correct worker heartbeat validation
security: restrict worker RPC permissions
test: add delivery queue integration tests
docs: update deployment instructions
refactor: separate Telegram session manager
```

Do not:

- Commit generated secrets.
- Commit session files.
- Commit local databases.
- Commit temporary logs.
- Rewrite unrelated modules unnecessarily.
- Delete existing working functionality without justification.

Keep changes reviewable.

## 19. AI Agent Workflow

Before starting a task:

1. Read the relevant documentation.
2. Inspect the existing implementation.
3. Identify dependencies and affected files.
4. Understand current behavior.
5. Identify security and migration implications.
6. Define acceptance criteria.

During implementation:

1. Make focused changes.
2. Follow existing patterns.
3. Validate inputs.
4. Add appropriate tests.
5. Update documentation when behavior changes.
6. Preserve compatibility where required.

After implementation:

1. Run relevant tests.
2. Run TypeScript checks where applicable.
3. Run linting.
4. Run Python tests and static checks where applicable.
5. Review security-sensitive changes.
6. Report exactly what passed and failed.
7. List remaining limitations.

Do not declare a task complete while required checks remain unverified.

## 20. Prohibited Shortcuts

The agent must not:

- Disable security checks to make tests pass.
- Use fake authentication in production.
- Replace real database operations with hardcoded responses.
- Create fake operational dashboards.
- Bypass RLS.
- Store credentials in source code.
- Automatically retry ambiguous Telegram deliveries.
- Remove error handling to simplify implementation.
- Claim deployment success without verification.
- Modify production infrastructure without explicit authorization.

## 21. Handling Unclear Requirements

If a task conflicts with existing documentation or creates a security concern:

1. Stop the affected implementation.
2. Explain the conflict.
3. Identify the relevant documents.
4. Propose a safe implementation.
5. Request clarification when a material decision cannot be inferred.

Do not invent business rules or silently change approved behavior.

For small implementation details, use reasonable defaults consistent with the existing architecture.

## 22. Documentation Maintenance

When implementation changes affect system behavior, update the relevant documentation.

Examples:

- Database changes → database documentation.
- Authentication changes → authentication specification.
- Worker changes → worker specification.
- Deployment changes → deployment guide.
- Security changes → security policy.
- UI changes → feature specification or design documentation.

Keep documentation aligned with actual implementation.

Do not describe planned features as already implemented.

## 23. Definition of Done

A task is complete only when:

- Requirements are satisfied.
- Architecture is respected.
- Security requirements are maintained.
- Code is maintainable.
- Appropriate tests are implemented.
- Relevant tests pass.
- Errors are handled.
- Documentation is updated where necessary.
- No secrets are exposed.
- The implementation has been reviewed.

## 24. Final Instruction to AI Agents

You are contributing to SAGA Engine, a security-sensitive system that connects authorized Telegram accounts to a cloud-managed application.

Your priority order is:

1. Security.
2. Data integrity.
3. Telegram account protection.
4. Delivery correctness.
5. Reliability.
6. Maintainability.
7. User experience.
8. Performance.

Never sacrifice security or data integrity for implementation speed.

**Build what is specified, verify what is built, document what changes, and never claim functionality that has not been tested.**