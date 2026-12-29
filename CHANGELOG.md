# SAGA Engine — Changelog

All notable changes to SAGA Engine are documented in this file.

The format follows the principles of [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), with Semantic Versioning where practical.

## Versioning Policy

SAGA Engine uses the following version format:

`MAJOR.MINOR.PATCH`

Example: `1.2.3`

- **MAJOR:** Significant architectural changes or incompatible functionality.
- **MINOR:** New backward-compatible features.
- **PATCH:** Backward-compatible bug fixes and improvements.

During initial development, the project may use `0.x.x` versions.

Version `1.0.0` indicates the first production-ready MVP release.

## Change Categories

Use the following categories:

- **Added:** New features.
- **Changed:** Changes to existing functionality.
- **Deprecated:** Features scheduled for removal.
- **Removed:** Removed functionality.
- **Fixed:** Bug fixes.
- **Security:** Security-related changes.

## [Unreleased]

### Added
- Initial SAGA Engine project documentation.
- Product requirements and feature specifications.
- System architecture and data-flow specifications.
- Repository structure and technology stack documentation.
- Docker worker architecture documentation.
- Database schema and relationship specifications.
- API and worker specifications.
- Queue and job-processing specifications.
- Security and authentication policies.
- Telegram integration specification.
- Privacy and data-retention planning.
- UI/UX guidelines and design system.
- Dashboard and navigation specifications.
- Testing and deployment strategies.
- Backup and recovery policy.
- Monitoring and logging specifications.
- AI coding-agent instructions.

### Changed
- No implementation changes recorded yet.

### Fixed
- No fixes recorded yet.

### Security
- Established security requirements for Telegram session protection.
- Established requirements for Supabase Row Level Security.
- Established restrictions on secret handling.
- Established safe job-processing and delivery-reconciliation requirements.

---

## Release History

No official release has been published yet.

Future releases will be recorded below.

### Example release format

## [0.1.0] - YYYY-MM-DD

### Added
- Initial Next.js dashboard.
- Supabase project integration.
- Administrator authentication.
- Initial dashboard layout.

### Changed
- Initial project configuration.

### Fixed
- Initial development fixes.

### Security
- Initial RLS policies.
- Environment-variable protection.

---

## Changelog Maintenance Rules

1. Update this file when a meaningful feature or fix is completed.
2. Do not record planned features as implemented.
3. Record security changes under the Security category.
4. Record breaking changes clearly.
5. Keep entries concise and understandable.
6. Add a release date when a version is actually released.
7. Do not rewrite historical entries without a valid reason.
8. Link related issues or pull requests when available.
9. Keep unreleased changes under `[Unreleased]`.
10. Do not create a release entry merely because code was committed.

## Release Checklist

Before publishing a release:

- [ ] Relevant tests pass.
- [ ] TypeScript checks pass.
- [ ] Lint checks pass.
- [ ] Python worker tests pass.
- [ ] Database migrations are reviewed.
- [ ] RLS policies are verified.
- [ ] Security-sensitive changes are reviewed.
- [ ] Environment variables are documented.
- [ ] Deployment instructions are updated.
- [ ] README is current.
- [ ] Changelog is updated.
- [ ] Release version is assigned.

## Final Principle

The changelog must reflect what actually changed in SAGA Engine.

It is a historical record of verified development work, not a list of promises or planned features.