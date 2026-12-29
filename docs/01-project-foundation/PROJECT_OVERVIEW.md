# SAGA Engine — Project Overview

**Project Name:** SAGA Engine  
**Project Type:** Private Multi-Account Telegram Communication Management Platform  
**Project Status:** Initial Development  
**Repository:** https://github.com/Ashikurrahaman287/SAGA-ENGINE

---

## 1. Project Introduction

SAGA Engine is a private, centralized platform designed to manage multiple authorized Telegram user accounts through a single web-based dashboard.

The platform will allow an administrator to connect Telegram accounts, manage their accessible groups, prepare messages, organize communication campaigns, and monitor message execution from one place.

Instead of manually switching between multiple Telegram accounts and repeating communication tasks, SAGA Engine will provide a unified management environment.

The platform will use a cloud-hosted web dashboard alongside a locally operated Telegram automation worker.

## 2. Project Vision

To build a reliable, secure, and scalable communication management system that simplifies legitimate multi-account Telegram operations.

SAGA Engine aims to make communication:

- Centralized — manage multiple accounts from one dashboard.
- Organized — manage groups, messages, and campaigns systematically.
- Controlled — require administrator authorization before campaign execution.
- Observable — monitor execution status and delivery outcomes.
- Secure — protect Telegram sessions and sensitive credentials.
- Reliable — handle worker interruptions and recoverable processing failures.

## 3. Primary Objectives

The project has the following objectives:

1. Build a centralized web dashboard for managing multiple Telegram accounts.
2. Integrate Telegram user accounts through the official MTProto-compatible client ecosystem.
3. Allow the administrator to discover and organize groups accessible to connected accounts.
4. Provide a message editor for preparing and managing reusable messages.
5. Create campaigns by selecting authorized accounts and groups.
6. Process approved campaign jobs through a locally hosted worker.
7. Monitor delivery status, errors, account health, and worker availability.
8. Maintain activity records and operational audit logs.
9. Protect account sessions and sensitive information throughout the system.

## 4. Target User

### Primary User: System Administrator

The initial version is designed for one administrator.

The administrator will have access to:

- Dashboard overview
- Telegram account management
- Group management
- Message creation and editing
- Campaign creation
- Campaign approval and execution
- Execution monitoring
- Reports and activity history
- System configuration

There will be no public registration or multi-tenant customer functionality in the initial release.

## 5. Core Product Modules

### 5.1 Overview Dashboard

A centralized overview of the entire system.

Expected information:

- Total connected Telegram accounts
- Active and disconnected accounts
- Total registered groups
- Campaigns created
- Campaigns currently running
- Successful and failed delivery jobs
- Local worker connection status
- Recent system activities

### 5.2 Telegram Account Manager

A module for managing authorized Telegram user accounts.

Expected capabilities:

- Add a Telegram account.
- Authenticate through Telegram.
- Support phone-number and verification-code authentication.
- Manage multiple account sessions.
- Display account connection status.
- Disconnect an account.
- Revoke or remove an account session.
- Display relevant account errors and restrictions.

Each account must be independently authenticated and authorized.

### 5.3 Group Manager

A module for organizing Telegram groups accessible to connected accounts.

Expected capabilities:

- Retrieve accessible groups.
- Display group information.
- Associate groups with connected accounts.
- Organize groups using categories or tags.
- Search and filter groups.
- Enable or disable groups for campaign targeting.
- Maintain group and account relationship records.

Only groups where the connected account has the appropriate access and permission may be targeted.

### 5.4 Message Studio

A dedicated environment for preparing Telegram messages.

Expected capabilities:

- Create messages.
- Edit existing messages.
- Save reusable message templates.
- Organize messages.
- Preview message content.
- Support appropriate Telegram formatting.
- Maintain message history.

The initial version will prioritize text messages. Additional media capabilities may be introduced later.

### 5.5 Campaign Manager

A campaign represents an organized communication operation.

The administrator should be able to:

1. Create a campaign.
2. Select a prepared message.
3. Select authorized Telegram accounts.
4. Select eligible groups.
5. Review the selected targets.
6. Preview the campaign.
7. Confirm execution.
8. Monitor the campaign.

Campaigns must support draft, scheduled, queued, running, completed, cancelled, and failed states where applicable.

### 5.6 Execution Monitor

The execution monitor provides visibility into campaign processing.

Expected information:

- Current campaign status
- Total jobs
- Pending jobs
- Processing jobs
- Successful jobs
- Failed jobs
- Account-specific execution status
- Worker availability
- Relevant error information

The dashboard must distinguish between a campaign being queued and a campaign actually being executed.

### 5.7 Reports and Activity

The reporting module will provide operational visibility.

Expected capabilities:

- Campaign history
- Delivery job history
- Account activity
- Success and failure summaries
- Worker activity
- Error logs
- Administrative audit history

### 5.8 System Settings

The settings module will contain administrative configuration.

Potential settings:

- System preferences
- Worker configuration
- Campaign safety controls
- Data retention configuration
- Security settings
- Emergency stop control

## 6. Technology Overview

| Component | Technology |
|---|---|
| Frontend | Next.js |
| Frontend Language | TypeScript |
| Styling | Tailwind CSS |
| Deployment | Vercel |
| Database | Supabase PostgreSQL |
| Authentication | Supabase Auth |
| Backend Services | Supabase |
| Telegram Integration | Python + Telethon |
| Telegram Protocol | MTProto |
| Local Runtime | Docker Desktop |
| Container Management | Docker Compose |
| Operating System | Windows 11 Home |
| Optional Queue | Redis |

The technology stack may evolve as the project develops, but changes must be documented before implementation.

## 7. System Operating Model

SAGA Engine will use a hybrid cloud-and-local architecture.

### 7.1 Cloud Environment

The cloud environment will host:

- Next.js dashboard on Vercel
- Supabase authentication
- PostgreSQL database
- Campaign and job records
- Account and group metadata
- Execution history
- Worker status information

### 7.2 Local Environment

The administrator's Windows laptop will host:

- Docker Desktop
- Docker Compose
- Python Telegram worker
- Telethon integration
- Local encrypted Telegram session storage
- Job processing services
- Optional Redis instance

### 7.3 Telegram Environment

Telegram accounts will communicate through Telegram's MTProto API using Telethon.

Each account must be authenticated independently.

The worker will execute approved operations using the corresponding authorized account session.

### 7.4 Communication Flow

The expected operating flow is:

1. Administrator accesses the web dashboard.
2. Administrator creates a campaign.
3. Campaign information is stored in Supabase.
4. Approved delivery jobs are created.
5. The local worker retrieves eligible jobs.
6. The worker validates account and group permissions.
7. The worker executes the authorized operation through Telegram.
8. Execution results are recorded in Supabase.
9. The dashboard displays updated campaign information.

The local worker must initiate outbound connections to Supabase and Telegram. The initial architecture does not require a publicly accessible inbound worker endpoint.

## 8. Deployment Model

The first release will use the following deployment arrangement:

| Service | Hosting |
|---|---|
| Web dashboard | Vercel |
| Database | Supabase |
| Authentication | Supabase |
| Telegram worker | Administrator's laptop |
| Telegram sessions | Encrypted local storage |
| Optional Redis | Local Docker container |

The worker is dependent on the administrator's laptop.

Therefore:

- The laptop must be powered on.
- Docker Desktop must be running.
- The worker container must be healthy.
- Internet connectivity must be available.

The worker will not process jobs while the laptop is powered off or unavailable.

The dashboard and cloud database can remain accessible independently of the local worker.

## 9. Initial Scale

The initial target is:

- One administrator.
- Approximately 10–20 Telegram accounts.
- Multiple authorized Telegram groups.
- One local worker environment.
- One centralized dashboard.

The architecture should avoid unnecessary complexity while allowing future expansion.

Redis is optional for the initial release. Supabase can act as the durable job ledger and coordination layer until measured workload justifies additional queue infrastructure.

## 10. Security and Privacy Principles

Security is a foundational requirement.

The system must follow these principles:

### Telegram Session Security

- Telegram session credentials must never be exposed to the browser.
- Telegram session files must not be committed to GitHub.
- Sessions must be encrypted at rest.
- Session access must be restricted to the local worker.
- Sensitive credentials must never appear in application logs.

### Database Security

- Enable Row Level Security on appropriate Supabase tables.
- Restrict access to administrative data.
- Never expose the Supabase service-role key in frontend code.
- Use appropriately scoped worker credentials.
- Validate all operations on the server or worker side.

### Campaign Security

- Require explicit administrator confirmation before execution.
- Validate account and group permissions.
- Provide an emergency stop mechanism.
- Record execution and administrative activities.
- Respect Telegram platform restrictions and rate limits.
- Handle Telegram FloodWait responses appropriately.

### Privacy

- Collect only information necessary for system operations.
- Avoid storing unnecessary Telegram personal information.
- Define retention and deletion policies.
- Protect operational logs and account metadata.

## 11. Product Boundaries

### Included in Initial Release

- Private administrator dashboard
- Multiple Telegram account management
- Telegram authentication
- Group discovery and management
- Message Studio
- Campaign creation
- Campaign confirmation
- Local Docker worker
- Job processing
- Execution monitoring
- Basic reporting
- Security and audit logging

### Not Included in Initial Release

- Public user registration
- Multi-tenant customer accounts
- Public SaaS subscriptions
- Payment processing
- Mobile applications
- Railway, Render, or other hosted worker infrastructure
- Unrestricted bulk messaging
- Automated unsolicited messaging
- Mechanisms to bypass Telegram restrictions

Future features must be evaluated separately before inclusion.

## 12. Reliability Requirements

The platform must account for local worker interruptions.

Expected behavior:

- The worker should automatically restart after recoverable container failures.
- The worker should periodically update its heartbeat.
- The dashboard should identify stale worker status.
- Pending jobs should remain stored durably in Supabase.
- Jobs should be claimed atomically to prevent duplicate processing.
- Retry behavior should account for ambiguous delivery outcomes.
- Failed jobs should retain useful error information.
- The administrator should be able to stop campaign execution.

A worker restart must not automatically result in duplicate Telegram messages.

## 13. Development Philosophy

SAGA Engine will be developed incrementally.

The development process will prioritize:

1. Correct architecture before extensive feature development.
2. Security before convenience.
3. Working functionality before visual complexity.
4. Reliable job processing before campaign scale.
5. Clear documentation before major implementation changes.
6. Automated tests for critical business logic.
7. Small, reviewable development tasks.

GitHub Copilot will be used as a development assistant. All generated code must be reviewed, tested, and validated before merging.

## 14. Definition of Initial Project Success

The first release will be considered successful when:

- The administrator can securely access the dashboard.
- Multiple Telegram accounts can be authenticated.
- Account sessions remain protected.
- Accessible groups can be retrieved and organized.
- Messages can be created and saved.
- Campaigns can be configured and previewed.
- Confirmed campaigns generate durable jobs.
- The local Docker worker can process eligible jobs.
- Results are reflected in the dashboard.
- Worker interruptions are visible and recoverable.
- Security and permission checks work as expected.

## 15. Long-Term Direction

After the initial release is stable, possible future improvements include:

- Advanced scheduling
- Rich media support
- Advanced campaign analytics
- More sophisticated queue management
- Additional worker instances
- Enhanced reporting
- Advanced message templates
- Improved operational notifications
- More granular administrative controls

These are future possibilities, not commitments for the initial release.

---

## Project Identity

**SAGA Engine**

*One Dashboard. Multiple Accounts. Unified Communication.*

A private, administrator-controlled communication management platform built with Next.js, Supabase, Python, Telethon, and Docker.