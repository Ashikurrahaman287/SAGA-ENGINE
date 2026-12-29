# Contributing to SAGA Engine

Thank you for your interest in contributing to SAGA Engine.

SAGA Engine is a security-sensitive Telegram account and group communication management platform. Every contribution must prioritize security, privacy, data integrity and reliable execution.

This document explains how to contribute safely and consistently.

---

## 1. Contribution Principles

All contributions must follow these principles:

1. Security comes first.
2. Protect Telegram account credentials and sessions.
3. Preserve database integrity.
4. Follow the approved system architecture.
5. Write maintainable and testable code.
6. Document meaningful changes.
7. Never introduce unauthorized Telegram automation.
8. Verify changes before submitting them.

## 2. Before Contributing

Read the following documents:

- `README.md`
- `AGENTS.md`
- `.github/copilot-instructions.md`
- `docs/01-project-foundation/`
- Relevant architecture documentation.
- Relevant security documentation.

Understand the affected module before changing it.

If requirements are unclear or conflict with existing specifications, raise the issue before implementation.

## 3. Development Environment

### Dashboard requirements

- Node.js version compatible with the project.
- npm.
- Git.
- VS Code or another suitable editor.

### Backend requirements

- Supabase project.
- Supabase CLI.
- PostgreSQL-compatible development environment.

### Worker requirements

- Python version specified by the worker project.
- Docker Desktop.
- Docker Compose.
- Windows 11 or another supported development environment.

Use the versions specified in project configuration rather than independently upgrading dependencies.

## 4. Repository Setup

Clone the repository:

```bash
git clone https://github.com/Ashikurrahaman287/SAGA-ENGINE.git

cd SAGA-ENGINE
```

Install dashboard dependencies after the dashboard package has been initialized:

```bash
cd apps/dashboard
npm install
```

Configure local environment variables using the documented example files.

Never use production secrets in local development unless explicitly required and securely authorized.

## 5. Branch Strategy

Use the following branch structure:

```text
main
│
├── develop
│
├── feature/
│   ├── dashboard-overview
│   ├── telegram-account-manager
│   └── campaign-manager
│
├── fix/
│   ├── worker-heartbeat
│   └── campaign-status
│
├── security/
│   └── worker-authentication
│
└── docs/
    └── deployment-guide
```

### Branch responsibilities

| Branch | Purpose |
|---|---|
| `main` | Stable production code |
| `develop` | Integration of approved development work |
| `feature/*` | New functionality |
| `fix/*` | Bug fixes |
| `security/*` | Security-related changes |
| `docs/*` | Documentation updates |

For a solo-development MVP, a simpler workflow using `main` and short-lived feature branches is acceptable.

Do not merge unverified code into production.

## 6. Branch Naming

Use lowercase, descriptive branch names.

Examples:

```text
feature/admin-dashboard
feature/telegram-authentication
feature/group-synchronization
feature/message-studio

fix/login-validation
fix/worker-heartbeat

security/session-encryption
security/database-rls

docs/architecture-update
```

Avoid generic names such as:

```text
test
new
update
changes
final
```

## 7. Commit Message Convention

Use clear commit messages.

Recommended format:

```text
type: short description
```

Supported types:

| Type | Purpose |
|---|---|
| `feat` | New feature |
| `fix` | Bug fix |
| `docs` | Documentation |
| `style` | Formatting or visual changes |
| `refactor` | Code restructuring |
| `test` | Tests |
| `security` | Security improvements |
| `perf` | Performance improvements |
| `build` | Build and dependency changes |
| `chore` | Maintenance |

Examples:

```bash
git commit -m "feat: add administrator dashboard"

git commit -m "fix: correct worker heartbeat status"

git commit -m "security: restrict worker database access"

git commit -m "test: add delivery queue integration tests"

git commit -m "docs: update backup recovery guide"
```

## 8. Coding Standards

### TypeScript and React

- Use TypeScript.
- Avoid unnecessary `any`.
- Prefer reusable components.
- Use meaningful variable and function names.
- Keep components focused.
- Separate business logic from UI.
- Validate external input.
- Handle asynchronous errors.
- Follow the existing design system.

### Python

- Use type hints.
- Follow consistent formatting.
- Keep functions focused.
- Use explicit exception handling.
- Avoid global mutable state.
- Use structured logging.
- Separate business logic from infrastructure.

### SQL

- Use migrations.
- Name constraints and indexes clearly.
- Add appropriate foreign keys.
- Enforce RLS.
- Avoid unnecessary privileges.
- Validate ownership and state transitions.

## 9. Security Contribution Rules

Security-sensitive changes require additional care.

Never commit:

- `.env` files containing real secrets.
- `.env.worker`.
- Telegram session files.
- Telegram API hashes.
- Verification codes.
- 2FA passwords.
- Encryption keys.
- Worker tokens.
- Supabase service-role credentials.
- Private database backups.

Before submitting a contribution, inspect the changed files for accidental secret exposure.

### Security-sensitive changes

The following require explicit security review:

- Authentication.
- Authorization.
- RLS.
- Worker registration.
- Telegram session handling.
- Encryption.
- Database RPC functions.
- Job claiming.
- Delivery retry behavior.
- Secret management.
- Backup and recovery.

Do not weaken an existing security control merely to make a test pass.

## 10. Telegram Compliance

All Telegram-related contributions must respect applicable Telegram rules.

Do not submit functionality designed for:

- Unsolicited bulk messaging.
- Contact harvesting.
- Unauthorized group joining.
- FloodWait evasion.
- Restriction bypass.
- Spam automation.
- Unauthorized private-message collection.
- Account rotation to avoid platform restrictions.

Only authorized accounts and destinations may be used.

## 11. Testing Requirements

Every meaningful contribution must include appropriate tests.

### Dashboard

```bash
npm run lint
npx tsc --noEmit
npm run build
```

### Worker

```bash
python -m pytest
```

Use the actual commands defined by the project.

### Database

Verify:

- Migration correctness.
- Foreign-key constraints.
- RLS policies.
- RPC permissions.
- Job state transitions.
- Ownership isolation.

### Integration

Verify affected interactions between:

- Dashboard and Supabase.
- Worker and Supabase.
- Worker and Telegram.
- Campaigns and delivery jobs.

Never test destructive behavior against real production accounts without explicit authorization.

## 12. Pull Request Process

For collaborative development:

1. Create a branch.
2. Implement the approved change.
3. Add or update tests.
4. Run relevant checks.
5. Update documentation.
6. Review changed files.
7. Open a pull request.
8. Describe the implementation.
9. Address review feedback.
10. Merge only after required checks pass.

### Pull request title examples

```text
feat: implement Telegram account manager

fix: resolve delivery job lease recovery

security: improve worker credential validation

docs: add production backup procedures
```

## 13. Pull Request Description Template

Use this template:

### Summary

Describe what changed and why.

### Changes Made

- Change one.
- Change two.
- Change three.

### Related Documentation

List the relevant specifications.

### Testing

- [ ] Unit tests.
- [ ] Integration tests.
- [ ] Type checks.
- [ ] Lint.
- [ ] Build.
- [ ] Security review, where applicable.

### Security Considerations

Describe any changes affecting credentials, authentication, authorization, data storage or Telegram operations.

### Deployment Considerations

Mention migrations, environment variables, configuration changes or operational steps.

### Known Limitations

List anything not yet implemented or verified.

## 14. Database Migration Contributions

Every database change must include a migration.

Before submitting:

- Confirm the migration works on a clean database.
- Check existing-data compatibility.
- Review RLS policies.
- Review indexes.
- Review constraints.
- Review RPC permissions.
- Consider recovery and rollback.

Never make undocumented production-only schema changes.

## 15. Documentation Contributions

Update documentation whenever implementation changes affect system behavior.

Keep these areas synchronized:

- Product requirements.
- Architecture.
- Database schema.
- API specification.
- Worker specification.
- Security policy.
- Deployment guide.
- Monitoring documentation.
- Changelog.

Do not document planned behavior as implemented functionality.

## 16. Reporting Bugs

A useful bug report should include:

- Short title.
- Affected module.
- Steps to reproduce.
- Expected behavior.
- Actual behavior.
- Error messages with secrets removed.
- Environment information.
- Relevant screenshots or logs.
- Whether the issue is reproducible.

Never attach raw Telegram session files, credentials or unredacted sensitive logs.

## 17. Reporting Security Vulnerabilities

Do not publish sensitive vulnerability details in a public issue.

Report privately to the repository owner through an appropriate private security-reporting channel.

Include:

- Affected component.
- Vulnerability description.
- Reproduction steps.
- Potential impact.
- Suggested mitigation, if known.

Do not include live credentials or session files in the report.

## 18. AI-Assisted Contributions

GitHub Copilot and other AI coding agents may assist with development.

AI-generated changes must still be reviewed and tested.

Contributors must:

- Provide relevant documentation to the coding agent.
- Review generated code.
- Verify database changes.
- Inspect authentication and authorization logic.
- Check for secret exposure.
- Run relevant tests.
- Confirm that generated behavior matches requirements.

AI-generated code is not automatically trusted code.

## 19. Release Contributions

Before a release:

- Verify tests.
- Review security-sensitive changes.
- Confirm database migrations.
- Update the changelog.
- Update documentation.
- Assign the release version.
- Confirm deployment configuration.
- Verify recovery procedures.

Only verified functionality should be included in release notes.

## 20. Final Contribution Principle

SAGA Engine is intended to be a reliable long-term system.

Every contributor is responsible for preserving its security, privacy, integrity and maintainability.

**Contribute carefully. Test thoroughly. Protect user accounts. Keep the documentation accurate.**