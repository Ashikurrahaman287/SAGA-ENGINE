# SAGA Engine

**A Centralized Multi-Account Telegram Communication Management Platform**

> One Dashboard. Multiple Accounts. Unified Communication.

SAGA Engine is a privately operated communication management platform designed to centralize the management of multiple Telegram user accounts through a unified web dashboard.

The platform enables an administrator to connect authenticated Telegram accounts, organize accessible groups, prepare communication messages, manage campaigns, and monitor execution results from a single interface.

The application uses a cloud-hosted dashboard and database, while Telegram account operations are executed through a locally hosted Docker environment.

---

## 1. Project Vision

The vision of SAGA Engine is to create a reliable, secure, and centralized platform for managing legitimate organizational communications across multiple Telegram user accounts.

Instead of manually switching between Telegram accounts and repeating communication tasks, administrators can coordinate authorized communications through one controlled interface.

SAGA Engine prioritizes:

- Centralized account management.
- Organized group management.
- Efficient message preparation.
- Controlled communication campaigns.
- Reliable background execution.
- Transparent activity monitoring.
- Secure account session management.

## 2. Core Capabilities

### Account Management
- Connect multiple Telegram user accounts.
- Authenticate accounts through Telegram's supported authentication process.
- Manage account sessions securely.
- Monitor account connection status.
- Disconnect or revoke account sessions.

### Group Management
- Discover groups accessible to connected accounts.
- Maintain an organized group directory.
- Associate accounts with authorized groups.
- Monitor account-group access status.

### Message Studio
- Compose communication messages.
- Create reusable message templates.
- Import message content through supported file formats.
- Preview messages before campaign execution.

### Campaign Management
- Create communication campaigns.
- Select authorized accounts and destination groups.
- Review campaign details before confirmation.
- Schedule permitted communications.
- Pause or cancel pending campaign operations.

### Execution Monitoring
- Monitor campaign execution.
- Track successful and failed operations.
- Handle Telegram API errors and rate limits.
- Maintain execution history.

### Analytics and Reporting
- View communication statistics.
- Review campaign history.
- Monitor worker availability.
- Export supported activity reports.

## 3. Technology Stack

| Component | Technology |
|---|---|
| Frontend | Next.js |
| Frontend Hosting | Vercel |
| Backend and Database | Supabase |
| Database | PostgreSQL |
| Authentication | Supabase Auth |
| Telegram Integration | Telegram MTProto API |
| Telegram Client | Python + Telethon |
| Local Containerization | Docker |
| Container Orchestration | Docker Compose |
| Job Management | Supabase-backed job processing |
| Optional Queue | Redis |
| Development Environment | Windows 11 |

## 4. System Architecture

SAGA Engine follows a hybrid cloud-and-local architecture.

### Cloud Infrastructure

The cloud infrastructure is responsible for:
- Hosting the Next.js dashboard.
- Administrator authentication.
- Storing application data.
- Managing campaign records.
- Maintaining group and account metadata.
- Synchronizing worker status and execution results.

### Local Infrastructure

The local Windows computer is responsible for:
- Running Docker containers.
- Maintaining Telegram user-account sessions.
- Processing authorized communication jobs.
- Executing Telegram API operations.
- Synchronizing execution results with Supabase.

The local worker communicates with Supabase through authenticated outbound connections. No publicly exposed worker endpoint is required for the initial architecture.

## 5. Initial Deployment Model

The initial deployment targets a single administrator operating the platform from a Windows 11 laptop intended to remain powered on continuously.

The initial account capacity target is 10–20 Telegram accounts.

The dashboard is deployed through Vercel, while the Telegram automation worker runs locally through Docker Desktop.

## 6. Security Principles

Security is a fundamental requirement of SAGA Engine.

The platform must follow these principles:

- Never expose Telegram session credentials to the frontend.
- Protect Telegram session files through encryption and restricted access.
- Never commit secrets, API hashes, tokens, or session files to GitHub.
- Apply Supabase Row Level Security.
- Protect administrative operations.
- Maintain activity and execution logs.
- Implement secure account disconnection.
- Respect Telegram API restrictions and rate limits.
- Never implement spam, unsolicited bulk messaging, or restrictions-bypass mechanisms.

## 7. Repository Structure

The repository is organized into the following primary directories:

```text
SAGA-ENGINE/
├── .github/
│   └── copilot-instructions.md
├── apps/
│   └── dashboard/
│       ├── app/
│       ├── components/
│       ├── lib/
│       ├── public/
│       ├── styles/
│       ├── types/
│       ├── package.json
│       └── package-lock.json
├── services/
│   └── telegram-worker/
│       └── README.md
├── shared/
│   └── types/
│       └── README.md
├── infrastructure/
│   └── README.md
├── scripts/
│   └── README.md
├── supabase/
│   ├── migrations/
│   └── README.md
├── tests/
│   └── README.md
├── docs/
├── README.md
├── AGENTS.md
├── CHANGELOG.md
├── CONTRIBUTING.md
├── .env.example
└── .gitignore
```

The final directory structure may evolve as the architecture is implemented and documented.

## 8. Local Environment Setup

Dashboard:

```powershell
cd apps/dashboard
Copy-Item .env.local.example .env.local
npm install
npm run dev
```

Task 04 provides browser/server Supabase client foundations. Optional Supabase values may remain unset; without a configured project, the dashboard displays `Not configured`. No real Supabase or Telegram credential is required for dashboard initialization or tests.

Worker:

```powershell
cd services/telegram-worker
Copy-Item .env.worker.example .env.worker
```

The worker template contains no static token, service-role key, signing key, HPKE key, Telegram API credential, or session file. ADR-007 and ADR-008 remain Proposed and are not implementation authorization.

See `docs/03-database-backend/ENVIRONMENT_CONFIGURATION.md` and `docs/04-security/SECRET_MANAGEMENT.md` for variable boundaries and secret-handling rules.

## 9. Development Status

**Current Stage:** Task 04 — Supabase Integration Foundation

| Development Area | Status |
|---|---|
| Product planning | Documented |
| System architecture | Documented |
| Database design | Documented |
| Security specification | Documented; implementation decisions remain unresolved |
| UI/UX design | Documented |
| Frontend development | Dashboard and Supabase foundation implemented; operational features not started |
| Worker development | Placeholder and environment template only; implementation not started |
| Integration testing | Not started |
| Production deployment | Not started |

## 10. Development Philosophy

SAGA Engine follows a documentation-first, modular development approach.

Every major implementation phase must have:
- Clear technical specifications.
- Defined acceptance criteria.
- Appropriate security considerations.
- Testing requirements.
- Updated development documentation.

GitHub Copilot may assist with implementation, but architectural and security decisions must follow the approved project documentation.

## 11. Important Project Constraints

1. The application is initially designed for private, single-administrator use.
2. Telegram operations must be performed through authenticated user accounts.
3. Local Docker infrastructure is responsible for Telegram account operations.
4. Supabase is the central application database.
5. Vercel hosts the frontend, not the persistent Telegram worker.
6. The system must remain maintainable and extensible.
7. Telegram's terms, API rules, and anti-abuse restrictions must be respected.

## 12. Future Development Possibilities

Potential future enhancements include:

- Advanced campaign analytics.
- Additional communication integrations.
- Enhanced worker monitoring.
- Multiple administrator support.
- Advanced scheduling and approval workflows.
- Improved operational reporting.

These features are not part of the initial implementation unless formally approved.

---

## Project Identity

**Product Name:** SAGA Engine

**Category:** Communication Management Software

**Primary Integration:** Telegram

**Deployment Model:** Cloud Dashboard + Local Docker Worker

**Repository:** https://github.com/Ashikurrahaman287/SAGA-ENGINE

**Development Approach:** Documentation-First Engineering

---

*SAGA Engine — One Dashboard. Multiple Accounts. Unified Communication.*