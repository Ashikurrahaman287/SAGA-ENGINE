# SAGA Engine — Testing Strategy

**Document:** TESTING_STRATEGY.md  
**Project:** SAGA Engine  
**Version:** 1.0  
**Status:** Quality Assurance Specification  
**Classification:** Internal

---

## 1. Purpose

This document defines the testing standards, processes and acceptance criteria for SAGA Engine.

The purpose is to ensure that:

- Application functionality works correctly.
- Database operations remain consistent.
- Telegram account sessions are protected.
- Worker processes operate reliably.
- Campaign execution behaves predictably.
- Security boundaries are enforced.
- Errors are handled safely.
- Production deployment does not introduce preventable failures.

Testing is mandatory throughout development, not only before release.

## 2. Testing Philosophy

SAGA Engine follows a quality-first development approach.

Every feature must be tested at the appropriate level before being considered complete.

The testing process must prioritize:

1. Security.
2. Data integrity.
3. Operational correctness.
4. Reliability.
5. User experience.
6. Performance.

A visually complete feature is not considered finished until its underlying functionality has been verified.

## 3. Testing Architecture

SAGA Engine contains several independently testable components.

| Component | Testing focus |
|---|---|
| Next.js dashboard | UI, navigation, forms, authorization |
| Supabase | Database, RLS, RPC, integrity |
| Python worker | Job processing, recovery, concurrency |
| Telethon integration | Authentication, connection, sending |
| Docker | Startup, persistence, restart behavior |
| Application integration | End-to-end workflows |
| Security | Secrets, access control, session protection |

## 4. Testing Environments

Maintain separate environments.

### 4.1 Local development

Used for everyday development and testing.

Includes:

- Local Next.js dashboard.
- Development Supabase project or isolated test database.
- Local Docker worker.
- Telegram test accounts where available.
- Mocked external dependencies when appropriate.

### 4.2 Staging

Used to validate integrated functionality before production.

Should use:

- Separate Supabase project or isolated staging environment.
- Separate environment variables.
- Dedicated worker configuration.
- Test Telegram accounts.
- Test campaign targets.

Never use production Telegram accounts or real communication targets for uncontrolled tests.

### 4.3 Production

Production must only receive tested and approved changes.

Avoid destructive testing against production data.

## 5. Testing Tools

Recommended testing tools:

### Frontend

- Vitest.
- React Testing Library.
- Playwright.
- TypeScript compiler.
- ESLint.

### Backend and worker

- pytest.
- pytest-asyncio.
- Python type checking where configured.
- Ruff.
- Coverage.py.

### Database

- Supabase CLI.
- PostgreSQL test database.
- SQL migration tests.
- RLS policy tests.

### Infrastructure

- Docker Compose.
- Docker health checks.
- Container restart tests.

The team should use a consistent set of pinned, compatible tool versions.

## 6. Unit Testing

Unit tests verify individual functions and components.

### 6.1 Frontend unit tests

Test:

- Metric card rendering.
- Status badges.
- Form validation.
- Button states.
- Empty states.
- Error messages.
- Navigation components.
- Date formatting.
- Data presentation.

Example:

```ts
describe("StatusBadge", () => {
  it("renders the connected status", () => {
    // Arrange
    // Act
    // Assert
  });
});
```

The example illustrates test structure; actual assertions must be implemented with the project's chosen testing framework.

### 6.2 Backend unit tests

Test:

- Data validation.
- Status mapping.
- Authorization helpers.
- Request validation.
- Campaign calculations.
- Pagination.
- Error mapping.
- Idempotency validation.

### 6.3 Worker unit tests

Test:

- Job state transitions.
- Job validation.
- Retry calculations.
- Lease expiration.
- FloodWait handling.
- Account selection.
- Message formatting.
- Log sanitization.
- Unknown delivery outcomes.

External Telegram operations should be mocked in unit tests.

## 7. Integration Testing

Integration tests verify communication between components.

### Required scenarios

- Next.js server to Supabase.
- Worker to Supabase.
- Supabase RPC functions.
- Worker heartbeat updates.
- Account metadata synchronization.
- Campaign creation.
- Job claiming.
- Job completion updates.
- Audit event creation.

### Integration testing rules

- Use isolated test data.
- Never use production credentials.
- Clean up test resources.
- Verify actual database state.
- Test both successful and failed operations.

## 8. Database Testing

Database testing is critical because Supabase stores the application's operational state.

### 8.1 Schema tests

Verify:

- Required tables exist.
- Required columns exist.
- Data types are correct.
- Constraints are enforced.
- Foreign keys work.
- Indexes exist.
- Migrations execute correctly.

### 8.2 RLS tests

Verify:

- Unauthenticated users cannot access protected records.
- Unauthorized users cannot read private records.
- Unauthorized users cannot modify protected records.
- Worker credentials cannot access administrator-only information.
- Worker functions enforce ownership and permissions.
- Privileged operations cannot be invoked without authorization.

### 8.3 RPC tests

Test:

- Worker registration.
- Worker heartbeat.
- Job claiming.
- Job updates.
- Delivery event recording.
- Campaign approval.
- Campaign cancellation.

### 8.4 Data integrity tests

Verify:

- Campaign snapshots remain immutable after approval.
- Job ownership is consistent.
- Account-group relationships are valid.
- Duplicate job creation is prevented where required.
- Invalid state transitions are rejected.

## 9. Authentication Testing

SAGA Engine has three authentication domains.

Each must be tested separately.

### 9.1 Administrator authentication

Test:

- Valid login.
- Invalid login.
- Expired session.
- Logout.
- Session refresh.
- Protected route access.
- Unauthorized access.
- Server-side authorization.

### 9.2 Worker authentication

Test:

- Worker registration.
- Valid worker identity.
- Invalid credentials.
- Expired or revoked worker credentials.
- Worker ownership verification.
- Unauthorized RPC requests.

### 9.3 Telegram authentication

Test:

- Account connection.
- Verification code submission.
- Incorrect code.
- Expired challenge.
- Two-step verification.
- Incorrect two-step password.
- Successful session creation.
- Session persistence.
- Account disconnection.

Never include real verification codes or passwords in test output.

## 10. Telegram Integration Testing

Telegram integration must be tested carefully.

### Test categories

- API configuration.
- Connection establishment.
- Session loading.
- Session validation.
- Group synchronization.
- Permission checks.
- Message formatting.
- Authorized message execution.
- Error handling.
- FloodWait behavior.
- Disconnection.
- Session revocation.

### Telegram test environment

Use controlled accounts and groups.

Prefer private test groups with authorized participants.

Do not run bulk tests against unrelated public groups.

### Important restrictions

Tests must not:

- Generate unsolicited messages.
- Harvest contacts.
- Attempt to bypass Telegram restrictions.
- Rotate accounts to evade limits.
- Attempt unauthorized group joining.

## 11. Worker Testing

The worker is responsible for reliable execution of approved jobs.

### 11.1 Lifecycle tests

Test:

- Worker startup.
- Configuration loading.
- Supabase connection.
- Telegram client initialization.
- Heartbeat registration.
- Graceful shutdown.
- Restart after failure.

### 11.2 Job processing tests

Test:

- Job discovery.
- Atomic claim.
- Lease assignment.
- Permission validation.
- Message execution.
- Result recording.
- Job completion.
- Job failure.

### 11.3 Concurrency tests

Verify:

- Two workers cannot claim the same active job.
- Expired leases can be recovered safely.
- Concurrent database updates do not corrupt job state.
- Account-specific concurrency limits are enforced.
- Worker shutdown does not leave jobs permanently locked.

### 11.4 Failure tests

Simulate:

- Supabase unavailable.
- Telegram unavailable.
- Internet disconnected.
- Laptop sleep.
- Worker process crash.
- Invalid session.
- Expired authentication.
- Database timeout.

The worker must recover safely when connectivity returns.

## 12. Delivery Reliability Testing

Telegram message execution has an important reliability limitation.

A message may be accepted by Telegram while the worker crashes before recording success in Supabase.

This creates an ambiguous delivery outcome.

### Required tests

1. Worker crashes before sending.
2. Worker crashes during sending.
3. Telegram accepts the message but database update fails.
4. Database update succeeds.
5. Worker restarts with an expired lease.
6. Job recovery encounters an unknown outcome.

### Expected behavior

- Do not blindly resend an ambiguous message.
- Mark uncertain outcomes appropriately.
- Preserve execution evidence.
- Allow administrator review.
- Retry only when safe and authorized.

The system must not claim exactly-once delivery.

## 13. Queue and Job Testing

Test all supported job transitions.

### Required scenarios

- Pending to processing.
- Processing to succeeded.
- Processing to failed.
- Processing to retry scheduled.
- Processing to unknown outcome.
- Retry scheduled to processing.
- Pending to cancelled.
- Lease expiration and recovery.

Invalid transitions must be rejected by server-enforced rules.

### Idempotency tests

Verify that:

- Duplicate campaign approval does not create duplicate execution jobs.
- Repeated API requests do not create duplicate records.
- Worker result updates are safely handled.
- Duplicate event submission does not corrupt delivery history.

Idempotency keys must have a defined scope and retention policy.

## 14. Frontend End-to-End Testing

Playwright should test important administrator workflows.

### Workflow 1 — Administrator login

1. Open login page.
2. Authenticate.
3. Reach dashboard.
4. Verify protected navigation.

### Workflow 2 — Account management

1. Open Accounts.
2. Start account connection.
3. Complete a controlled authentication flow.
4. Verify account metadata.
5. Confirm account status.

### Workflow 3 — Group synchronization

1. Open Groups.
2. Select a connected account.
3. Start synchronization.
4. Verify synchronized groups.
5. Confirm group permissions are displayed correctly.

### Workflow 4 — Message creation

1. Open Message Studio.
2. Create a message.
3. Save the message.
4. Reopen it.
5. Verify saved content.

### Workflow 5 — Campaign creation

1. Open Campaigns.
2. Create a campaign.
3. Select a saved message.
4. Select authorized accounts.
5. Select eligible groups.
6. Review campaign configuration.
7. Approve the campaign.
8. Verify the execution jobs.

### Workflow 6 — Execution monitoring

1. Open Execution Monitor.
2. Inspect jobs.
3. Verify progress.
4. Open a job detail page.
5. Review the outcome.

### Workflow 7 — Worker monitoring

1. Open Worker Status.
2. Verify heartbeat.
3. Stop the test worker.
4. Wait for the configured stale threshold.
5. Verify the dashboard reports offline.
6. Restart the worker.
7. Verify recovery.

### Workflow 8 — Privacy and security

1. Review account information.
2. Verify sensitive values are hidden.
3. Test unauthorized access.
4. Verify protected operations require authorization.

## 15. Security Testing

Security testing must be performed throughout development.

### Required checks

- RLS enforcement.
- Server-side authorization.
- Secret exposure.
- Session file protection.
- Authentication input handling.
- CSRF protections where applicable.
- XSS protections.
- Input validation.
- Dependency vulnerabilities.
- Rate limiting.
- Audit integrity.
- Backup protection.

### Secret scanning

Verify that the repository does not contain:

- Telegram API hashes.
- Telegram session files.
- Supabase service-role keys.
- Worker authentication tokens.
- Encryption keys.
- Passwords.
- Verification codes.

Use automated secret scanning where practical.

If a secret is committed accidentally, removing the file is not sufficient. Revoke or rotate the exposed credential.

## 16. Docker Testing

Test the local worker container.

### Required scenarios

- Container builds successfully.
- Worker starts correctly.
- Environment variables load correctly.
- Session volume persists.
- Logs remain available.
- Container restarts after unexpected termination.
- Health checks reflect actual worker health.
- Graceful shutdown works.
- Container does not expose unnecessary ports.

### Persistence tests

Restart the worker container and verify that protected session data remains available.

Do not assume container filesystem persistence without testing the configured volumes.

## 17. Performance Testing

Performance testing should identify bottlenecks before production.

### Dashboard

Test:

- Initial rendering.
- Database query performance.
- Large table rendering.
- Pagination.
- Repeated refreshes.

### Backend

Test:

- Query response time.
- RPC execution.
- Concurrent job claims.
- Database connection usage.

### Worker

Test:

- Job processing latency.
- Heartbeat reliability.
- Memory usage.
- CPU usage.
- Connection recovery.

### Initial performance targets

| Area | Target |
|---|---|
| Dashboard initial render | Under 2.5 seconds |
| Typical dashboard query | Under 500ms |
| Worker heartbeat interval | Approximately 30 seconds |
| Worker stale threshold | Approximately 120 seconds |
| Dashboard refresh | Configurable |
| API response | Under 1 second for typical operations |

These are initial targets, not guaranteed performance commitments.

Actual performance must be measured under realistic conditions.

## 18. Test Data Management

Use dedicated test fixtures.

### Test data examples

- Test administrator.
- Test Telegram account metadata.
- Test groups.
- Test messages.
- Test campaigns.
- Test delivery jobs.
- Test worker instances.

### Requirements

- Clearly identify test records.
- Avoid mixing test and production records.
- Use synthetic information when possible.
- Remove disposable test data after testing.
- Never place real credentials in fixtures.

## 19. Continuous Integration

GitHub Actions should run automated checks for relevant pull requests and branches.

### Recommended CI stages

1. Checkout repository.
2. Install dependencies.
3. Validate environment configuration.
4. Run frontend lint.
5. Run TypeScript checks.
6. Run frontend unit tests.
7. Run Python lint.
8. Run Python tests.
9. Validate database migrations.
10. Build the Next.js application.
11. Build the Docker worker image.
12. Run additional security checks.

### CI rules

- Failed critical checks must block merging.
- Do not skip tests merely to obtain a successful build.
- Do not use production secrets in pull-request workflows.
- Keep CI output free of credentials.

## 20. Coverage Requirements

Coverage should measure meaningful behavior, not simply maximize percentages.

Suggested targets:

| Area | Initial target |
|---|---:|
| Frontend utility functions | 80% |
| Frontend components | 70% |
| Backend business logic | 85% |
| Worker business logic | 85% |
| Security-critical logic | 90% |
| Database policies and RPC behavior | Critical paths fully tested |

Coverage percentages do not replace manual review or integration testing.

## 21. Release Testing Checklist

Before releasing a new version, verify:

- [ ] Frontend build passes.
- [ ] TypeScript checks pass.
- [ ] ESLint passes.
- [ ] Frontend unit tests pass.
- [ ] Python tests pass.
- [ ] Database migrations are valid.
- [ ] RLS tests pass.
- [ ] Worker image builds.
- [ ] Telegram integration tests pass in the controlled environment.
- [ ] No unresolved critical security issues.
- [ ] Secrets are not exposed.
- [ ] Backup and recovery procedures are verified.
- [ ] Dashboard data is accurate.
- [ ] Critical end-to-end workflows pass.
- [ ] Deployment configuration is reviewed.

## 22. Bug Reporting

Every bug report should include:

- Bug title.
- Environment.
- Affected component.
- Reproduction steps.
- Expected behavior.
- Actual behavior.
- Relevant logs with secrets removed.
- Severity.
- Reproduction status.

### Severity levels

**Critical**

Security breach, credential exposure or serious data corruption.

**High**

Major feature unavailable or unsafe execution behavior.

**Medium**

Important functionality degraded but a workaround exists.

**Low**

Minor visual or usability issue.

## 23. Testing Rules for GitHub Copilot

When generating code, GitHub Copilot must:

1. Include tests for new business logic.
2. Update existing tests when behavior changes.
3. Avoid replacing real tests with superficial assertions.
4. Mock external services in unit tests.
5. Use isolated data for integration tests.
6. Never use production secrets.
7. Test failure paths as well as success paths.
8. Preserve existing test coverage.
9. Avoid weakening security tests to make a build pass.
10. Explain untested behavior clearly.

## 24. Definition of Done

A feature is considered complete only when:

- Requirements are implemented.
- Input validation is present.
- Authorization is verified.
- Error handling is implemented.
- Relevant automated tests pass.
- Security implications are reviewed.
- Documentation is updated.
- No known critical issue remains.

## 25. Final Testing Principle

SAGA Engine must be tested as a complete operational system, not just as a frontend application.

**A feature is not complete because it works once. It is complete when its expected behavior, failure behavior, security boundaries and recovery behavior have been verified.**