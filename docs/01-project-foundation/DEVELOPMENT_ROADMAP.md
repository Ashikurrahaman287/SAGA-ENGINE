# SAGA Engine — Development Roadmap

**Document:** Development Roadmap  
**Version:** 1.0  
**Status:** Initial Planning  
**Project:** SAGA Engine  
**Development Approach:** Incremental, milestone-based development  
**Primary Development Assistant:** GitHub Copilot

---

# 1. Purpose

This document defines the official development roadmap for SAGA Engine.

It establishes the order in which features must be developed, the dependencies between development stages, and the conditions that must be satisfied before moving to the next stage.

The project will be developed incrementally.

Each stage must be implemented, tested, reviewed, and documented before dependent stages begin.

The roadmap prioritizes:

1. Architecture correctness.
2. Security.
3. Core functionality.
4. Reliable Telegram integration.
5. Stable background processing.
6. Professional user experience.
7. Production readiness.

# 2. Development Strategy

SAGA Engine will follow a milestone-based development approach.

Each milestone contains:

- Development objectives.
- Required implementation tasks.
- Expected deliverables.
- Testing requirements.
- Completion criteria.

GitHub Copilot will assist with implementation, but generated code must be reviewed and tested.

**Important:** Do not ask Copilot to build the entire application in one prompt. Each milestone should be divided into small, verifiable implementation tasks.

# 3. Overall Development Stages

| Stage | Name | Priority |
|---|---|---|
| 00 | Project Documentation and Planning | Critical |
| 01 | Repository and Development Environment | Critical |
| 02 | Frontend Foundation and Design System | Critical |
| 03 | Supabase Backend Foundation | Critical |
| 04 | Administrator Authentication | Critical |
| 05 | Dashboard Implementation | High |
| 06 | Docker and Local Worker Foundation | Critical |
| 07 | Telegram Authentication Integration | Critical |
| 08 | Telegram Account Management | Critical |
| 09 | Group Discovery and Management | High |
| 10 | Message Studio | High |
| 11 | Campaign Management | Critical |
| 12 | Job Processing Engine | Critical |
| 13 | Execution Monitoring | High |
| 14 | Reports and Activity Logs | Medium |
| 15 | Security Hardening | Critical |
| 16 | Integration Testing | Critical |
| 17 | Production Deployment | Critical |
| 18 | Post-Launch Improvements | Medium |

# 4. Stage 00 — Project Documentation and Planning

**Objective:** Establish the project's technical and functional foundation before implementation.

### Tasks

- [ ] Create the project README.
- [ ] Create the project overview.
- [ ] Create the product requirements document.
- [ ] Create the feature specification.
- [ ] Create this development roadmap.
- [ ] Define the system architecture.
- [ ] Define the technology stack.
- [ ] Define the database schema.
- [ ] Define the security policy.
- [ ] Define Telegram integration requirements.
- [ ] Define the worker architecture.
- [ ] Establish GitHub Copilot instructions.
- [ ] Establish architectural decision records.

### Deliverables

- Complete foundational documentation.
- Approved architecture.
- Defined technology decisions.
- Defined security boundaries.
- Initial implementation backlog.

### Completion Gate

Development must not proceed into major feature implementation until foundational architecture and security decisions are documented.

# 5. Stage 01 — Repository and Development Environment

**Objective:** Establish a clean, reproducible development environment.

### Tasks

- [ ] Configure repository structure.
- [ ] Initialize the Next.js application.
- [ ] Configure TypeScript.
- [ ] Configure ESLint.
- [ ] Configure Tailwind CSS.
- [ ] Configure formatting standards.
- [ ] Configure Git ignore rules.
- [ ] Create `.env.example`.
- [ ] Configure GitHub repository conventions.
- [ ] Establish frontend and worker directory boundaries.
- [ ] Configure basic CI checks.

### Expected Structure

```text
SAGA-ENGINE/
├── .github/
├── apps/
│   └── dashboard/
├── services/
│   └── telegram-worker/
├── infrastructure/
│   └── docker/
├── supabase/
│   └── migrations/
├── shared/
│   └── types/
├── docs/
├── .env.example
├── .gitignore
├── README.md
└── package.json
```

### Completion Gate

- Application starts locally.
- TypeScript checks pass.
- Lint checks pass.
- Environment variables are documented.
- No secrets are committed.
- Repository structure is consistent.

# 6. Stage 02 — Frontend Foundation and Design System

**Objective:** Build the shared frontend architecture and visual foundation.

### Tasks

- [ ] Configure the global layout.
- [ ] Build the sidebar.
- [ ] Build the top navigation.
- [ ] Build reusable buttons.
- [ ] Build reusable cards.
- [ ] Build form components.
- [ ] Build modal components.
- [ ] Build table components.
- [ ] Build status badges.
- [ ] Build loading skeletons.
- [ ] Build empty states.
- [ ] Build error states.
- [ ] Configure responsive behavior.
- [ ] Establish typography and spacing tokens.

### Deliverables

- Global dashboard shell.
- Reusable component library.
- Consistent design system.
- Responsive navigation.

### Completion Gate

- Shared components are reusable.
- No major layout inconsistencies.
- Responsive behavior works.
- Accessibility basics are implemented.

# 7. Stage 03 — Supabase Backend Foundation

**Objective:** Establish the database and secure backend integration.

### Tasks

- [ ] Create the Supabase project.
- [ ] Configure database connection.
- [ ] Establish migration workflow.
- [ ] Define database naming conventions.
- [ ] Create initial profile table.
- [ ] Define administrative access policies.
- [ ] Configure Row Level Security.
- [ ] Create server-side database utilities.
- [ ] Configure typed database access.
- [ ] Establish error handling.
- [ ] Define database backup strategy.

### Deliverables

- Connected Supabase project.
- Initial database migrations.
- Secure server-side access.
- RLS policies.
- Database documentation.

### Completion Gate

- Database connection works.
- Unauthorized access is rejected.
- RLS policies are tested.
- Service-role credentials remain server-side.
- Migrations can be applied consistently.

# 8. Stage 04 — Administrator Authentication

**Objective:** Implement private administrator authentication.

### Tasks

- [ ] Configure Supabase Auth.
- [ ] Implement login page.
- [ ] Implement session handling.
- [ ] Implement protected dashboard routes.
- [ ] Implement server-side authorization.
- [ ] Implement logout.
- [ ] Implement authentication error handling.
- [ ] Test session expiration and refresh.
- [ ] Disable public registration.

### Deliverables

- Working administrator login.
- Protected application routes.
- Secure session handling.

### Completion Gate

- Authorized administrator can log in.
- Unauthorized users cannot access protected pages.
- Logout works.
- Server-side authorization is enforced.

# 9. Stage 05 — Dashboard Implementation

**Objective:** Build the operational overview.

### Tasks

- [ ] Implement dashboard statistics.
- [ ] Implement account statistics.
- [ ] Implement group statistics.
- [ ] Implement campaign statistics.
- [ ] Implement job statistics.
- [ ] Implement worker status component.
- [ ] Implement recent campaign list.
- [ ] Implement recent activity list.
- [ ] Implement loading states.
- [ ] Implement empty states.
- [ ] Implement error handling.

### Deliverables

- Functional dashboard.
- Live operational status indicators.
- Database-backed statistics.

### Completion Gate

- Statistics come from actual data.
- Worker status uses heartbeat freshness.
- Dashboard handles empty and unavailable data correctly.

# 10. Stage 06 — Docker and Local Worker Foundation

**Objective:** Establish the local worker environment before integrating Telegram.

### Tasks

- [ ] Create Python worker project.
- [ ] Configure Python dependencies.
- [ ] Create worker Dockerfile.
- [ ] Create Docker Compose configuration.
- [ ] Configure persistent storage volumes.
- [ ] Configure environment variables.
- [ ] Configure worker logging.
- [ ] Implement worker startup.
- [ ] Implement graceful shutdown.
- [ ] Implement worker heartbeat.
- [ ] Implement backend connectivity checks.
- [ ] Configure container restart policy.
- [ ] Document Windows setup.

### Deliverables

- Python worker.
- Docker image.
- Docker Compose environment.
- Persistent local storage.
- Worker health reporting.

### Completion Gate

- Worker starts through Docker Compose.
- Worker connects to the backend.
- Worker heartbeat is recorded.
- Restart behavior works.
- No sensitive session data is committed to Git.

# 11. Stage 07 — Telegram Authentication Integration

**Objective:** Implement secure Telegram account authentication.

### Tasks

- [ ] Configure Telegram API application credentials.
- [ ] Integrate Telethon.
- [ ] Implement authentication request workflow.
- [ ] Implement verification-code handling.
- [ ] Implement two-step verification.
- [ ] Implement account authorization.
- [ ] Implement encrypted session storage.
- [ ] Implement session loading.
- [ ] Implement session validation.
- [ ] Implement account disconnection.
- [ ] Implement session removal.
- [ ] Implement authentication failure handling.

### Security Requirements

- Authentication must be handled through the trusted worker.
- The browser must not receive Telegram session contents.
- Verification codes and two-step passwords must not be logged.
- Session files must be protected at rest.
- API credentials must be kept outside the repository.

### Completion Gate

- One Telegram account can authenticate successfully.
- Session persists across worker restarts.
- Session credentials remain protected.
- Reauthentication works when required.

# 12. Stage 08 — Telegram Account Management

**Objective:** Implement complete account management.

### Tasks

- [ ] Build account listing.
- [ ] Build account details.
- [ ] Implement account metadata storage.
- [ ] Implement account status synchronization.
- [ ] Implement reconnect workflow.
- [ ] Implement disconnect workflow.
- [ ] Implement remove-account workflow.
- [ ] Implement account error reporting.
- [ ] Test multiple account sessions.

### Completion Gate

- Multiple authorized accounts can be managed independently.
- Account status is accurate.
- One account's failure does not automatically break other accounts.
- Session removal is handled securely.

# 13. Stage 09 — Group Discovery and Management

**Objective:** Discover and organize accessible Telegram groups.

### Tasks

- [ ] Implement group synchronization requests.
- [ ] Implement group discovery through Telethon.
- [ ] Implement group metadata storage.
- [ ] Implement account-group relationships.
- [ ] Implement duplicate prevention.
- [ ] Build group listing.
- [ ] Build group details.
- [ ] Implement search and filters.
- [ ] Implement categories and tags.
- [ ] Implement group eligibility controls.
- [ ] Implement permission validation.

### Completion Gate

- Groups can be retrieved from authorized accounts.
- Duplicate group records are prevented.
- Group-account relationships are accurate.
- Inaccessible targets are excluded from new campaign execution.

# 14. Stage 10 — Message Studio

**Objective:** Implement message creation and template management.

### Tasks

- [ ] Build message listing.
- [ ] Build message editor.
- [ ] Implement message validation.
- [ ] Implement message preview.
- [ ] Implement Telegram-compatible formatting.
- [ ] Implement message saving.
- [ ] Implement message editing.
- [ ] Implement message duplication.
- [ ] Implement archiving.
- [ ] Implement message versioning.

### Completion Gate

- Messages can be created and edited.
- Preview matches the intended Telegram content.
- Approved campaigns retain their original message version.

# 15. Stage 11 — Campaign Management

**Objective:** Build campaign configuration and approval workflows.

### Tasks

- [ ] Build campaign listing.
- [ ] Build campaign creation wizard.
- [ ] Implement message selection.
- [ ] Implement account selection.
- [ ] Implement group selection.
- [ ] Implement campaign validation.
- [ ] Implement campaign preview.
- [ ] Implement approval confirmation.
- [ ] Create immutable execution snapshots.
- [ ] Generate durable delivery jobs.
- [ ] Implement duplicate approval protection.
- [ ] Implement campaign cancellation.
- [ ] Implement campaign details.

### Completion Gate

- Campaigns can be configured.
- Invalid targets are rejected.
- Execution requires administrator approval.
- Approved campaigns create unique durable jobs.
- Repeated approval does not duplicate jobs.

# 16. Stage 12 — Job Processing Engine

**Objective:** Implement reliable background execution.

### Tasks

- [ ] Define job states.
- [ ] Implement atomic job claiming.
- [ ] Implement job validation.
- [ ] Implement account selection.
- [ ] Implement group permission checks.
- [ ] Implement Telegram execution.
- [ ] Implement result recording.
- [ ] Implement retry classification.
- [ ] Implement FloodWait handling.
- [ ] Implement job cancellation.
- [ ] Implement interrupted-job recovery.
- [ ] Implement idempotency protections.
- [ ] Implement global emergency stop checks.

### Completion Gate

- Jobs are claimed safely.
- Concurrent workers cannot process the same job independently.
- Completed jobs are not blindly retried.
- Rate limits are respected.
- Execution results are durable.
- Ambiguous outcomes are reconciled safely.

# 17. Stage 13 — Execution Monitoring

**Objective:** Provide visibility into actual campaign execution.

### Tasks

- [ ] Build execution overview.
- [ ] Build job listing.
- [ ] Build job details.
- [ ] Implement campaign progress.
- [ ] Implement worker status.
- [ ] Implement live updates.
- [ ] Implement execution filters.
- [ ] Implement error display.
- [ ] Implement emergency stop interface.

### Completion Gate

- Dashboard reflects actual execution states.
- Worker availability is accurate.
- Campaign progress is calculated from job records.
- Errors are visible without exposing secrets.

# 18. Stage 14 — Reports and Activity Logs

**Objective:** Implement operational reporting.

### Tasks

- [ ] Build campaign history.
- [ ] Build delivery history.
- [ ] Build account activity.
- [ ] Build worker activity.
- [ ] Build failure summaries.
- [ ] Implement audit log storage.
- [ ] Implement report filters.
- [ ] Implement date filtering.
- [ ] Implement pagination.

### Completion Gate

- Historical information is accurate.
- Audit records are attributable.
- Sensitive information is excluded.
- Reporting queries remain efficient.

# 19. Stage 15 — Security Hardening

**Objective:** Review and strengthen the entire application.

### Tasks

- [ ] Review authentication.
- [ ] Review authorization.
- [ ] Review RLS policies.
- [ ] Review API endpoints.
- [ ] Review worker credentials.
- [ ] Review session encryption.
- [ ] Review local file permissions.
- [ ] Review environment variables.
- [ ] Review dependency vulnerabilities.
- [ ] Review input validation.
- [ ] Review logging.
- [ ] Review campaign authorization.
- [ ] Review worker-to-backend communication.
- [ ] Review emergency stop behavior.
- [ ] Review backup and recovery.

### Completion Gate

- Critical security issues are resolved.
- No exposed credentials remain.
- Unauthorized operations are rejected.
- Session storage is protected.
- Security tests pass.

# 20. Stage 16 — Integration Testing

**Objective:** Verify the entire application as one integrated system.

### Test Categories

**Frontend**
- Authentication.
- Navigation.
- Forms.
- Data loading.
- Error states.
- Responsive layouts.

**Backend**
- Database operations.
- RLS.
- Authorization.
- Validation.
- State transitions.

**Telegram Worker**
- Account authentication.
- Session persistence.
- Group synchronization.
- Job processing.
- Rate-limit handling.
- Recovery.

**End-to-End**
- Login.
- Add account.
- Synchronize groups.
- Create message.
- Create campaign.
- Approve campaign.
- Process jobs.
- Review execution results.

### Completion Gate

- Critical automated tests pass.
- End-to-end workflows work.
- Worker restart scenarios are tested.
- Duplicate execution scenarios are tested.
- No unresolved critical security issues remain.

# 21. Stage 17 — Production Deployment

**Objective:** Deploy the first stable release.

### Tasks

- [ ] Configure production Vercel project.
- [ ] Configure production environment variables.
- [ ] Configure production Supabase project.
- [ ] Apply database migrations.
- [ ] Verify RLS policies.
- [ ] Configure production administrator access.
- [ ] Build and test worker Docker image.
- [ ] Configure local Docker environment.
- [ ] Configure encrypted session storage.
- [ ] Configure backup procedures.
- [ ] Configure logging and monitoring.
- [ ] Test recovery procedures.
- [ ] Perform final security review.
- [ ] Perform production smoke tests.

### Deployment Principle

The dashboard and database will be cloud-hosted.

The Telegram worker will remain on the administrator's Windows laptop.

The initial deployment must not introduce Railway, Render, or another paid worker-hosting service.

### Completion Gate

- Dashboard is accessible through the production domain.
- Administrator authentication works.
- Supabase connection works.
- Local worker connects successfully.
- Telegram account operations work.
- Monitoring works.
- Backups are configured.
- Recovery procedures are documented.

# 22. Stage 18 — Post-Launch Improvements

These features may be considered after MVP stability.

- Advanced campaign scheduling.
- Rich media support.
- More detailed analytics.
- Improved reporting.
- Additional worker instances.
- Optional Redis queue infrastructure.
- Enhanced operational notifications.
- More sophisticated campaign controls.

These features must not compromise the security or reliability of the initial platform.

# 23. Development Quality Gates

Every development task must pass the following checks where applicable:

| Gate | Requirement |
|---|---|
| Code Quality | Lint and formatting checks pass |
| Type Safety | TypeScript checks pass |
| Python Quality | Python lint and type checks pass where configured |
| Tests | Relevant automated tests pass |
| Security | No exposed credentials or authorization gaps |
| Database | Migrations and RLS policies verified |
| UI | Loading, empty, and error states implemented |
| Documentation | Related documentation updated |
| Build | Production build succeeds |

A stage must not be marked complete solely because its UI has been implemented.

# 24. Git and Development Workflow

Recommended workflow:

1. Start from the latest stable branch.
2. Create a feature branch for substantial work.
3. Implement one focused task.
4. Run relevant tests.
5. Review the code.
6. Update documentation.
7. Commit changes with descriptive messages.
8. Merge only after checks pass.

Suggested commit prefixes:

- `feat:` New feature.
- `fix:` Bug fix.
- `docs:` Documentation update.
- `refactor:` Code restructuring.
- `test:` Test changes.
- `security:` Security improvement.
- `chore:` Maintenance.

# 25. Milestone Tracking

Maintain a development status file:

`docs/DEVELOPMENT_STATUS.md`

It should track:

- Current stage.
- Completed stages.
- In-progress tasks.
- Pending tasks.
- Known issues.
- Test results.
- Architectural decisions.
- Next implementation task.

Update the status file whenever a milestone changes.

# 26. Final MVP Completion Definition

SAGA Engine MVP is complete only when:

- [ ] All critical MVP modules are implemented.
- [ ] Administrator authentication is secure.
- [ ] Multiple Telegram accounts can be managed.
- [ ] Groups can be discovered and organized.
- [ ] Messages can be created and saved.
- [ ] Campaigns can be configured and approved.
- [ ] Approved jobs are durably stored.
- [ ] Local Docker worker processes eligible jobs.
- [ ] Execution results are visible.
- [ ] Worker interruptions are detected.
- [ ] Recovery mechanisms work.
- [ ] Emergency stop works.
- [ ] Security checks pass.
- [ ] Integration tests pass.
- [ ] Production deployment is verified.
- [ ] Documentation reflects the actual implementation.

---

# Final Development Principle

Build SAGA Engine in verified stages.

Do not sacrifice security, data integrity, or execution reliability to accelerate feature delivery.

Every milestone must produce working, testable, documented functionality before the next dependent milestone begins.