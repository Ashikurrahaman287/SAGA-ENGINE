# SAGA Engine — Docker Architecture

**Document:** DOCKER_ARCHITECTURE.md  
**Project:** SAGA Engine  
**Repository:** `Ashikurrahaman287/SAGA-ENGINE`  
**Status:** Architecture Specification  
**Version:** 1.0

---

## 1. Purpose

This document defines the local Docker infrastructure for SAGA Engine.

It covers:

- Windows 11 Home host environment.
- Docker Desktop configuration.
- Worker container architecture.
- Docker Compose orchestration.
- Persistent storage.
- Environment variables and secrets.
- Container networking.
- Worker startup and shutdown.
- Automatic restart.
- Health monitoring.
- Backup and recovery.
- Security requirements.

The objective is to run the Telegram worker reliably without requiring a paid cloud worker-hosting service.

## 2. Infrastructure Overview

SAGA Engine will use three primary environments.

| Environment | Technology | Responsibility |
|---|---|---|
| Cloud frontend | Vercel | Next.js dashboard |
| Cloud backend | Supabase | Authentication and database |
| Local machine | Windows 11 + Docker | Telegram worker |

The local Docker environment communicates outbound with Supabase and Telegram.

No publicly accessible inbound worker endpoint is required for the initial release.

## 3. High-Level Docker Architecture

```mermaid
flowchart TD
    A[Windows 11 Home Laptop]
    A --> B[Docker Desktop]
    B --> C[Docker Compose]
    C --> D[Telegram Worker Container]

    D --> E[Python Application]
    E --> F[Telethon]
    E --> G[Supabase Client]
    F --> H[Telegram MTProto API]
    G --> I[Supabase Cloud]

    D --> J[Persistent Session Volume]
    D --> K[Local Worker Logs]

    L[Next.js Dashboard on Vercel] --> I
    I --> D
```

The worker runs inside Docker and maintains its own runtime environment.

Telegram sessions are stored in protected persistent storage outside the container's disposable filesystem.

## 4. Host Machine Requirements

### 4.1 Operating System

Initial host:

- Windows 11 Home.
- Docker Desktop.
- WSL 2 backend.
- Internet connection.
- Sufficient storage for application data and backups.

### 4.2 Recommended hardware

The initial workload targets approximately 10–20 authorized Telegram accounts.

Suggested practical baseline:

| Component | Recommendation |
|---|---|
| Processor | Modern 4-core CPU or better |
| RAM | 8 GB minimum; 16 GB preferred |
| Storage | SSD with sufficient free space |
| Internet | Stable broadband |
| Power | Reliable power supply |
| Backup | Separate encrypted backup location |

Actual requirements depend on account activity and concurrent operations.

### 4.3 Laptop operating behavior

For continuous worker operation:

- Keep the laptop powered while running campaigns.
- Configure sleep settings appropriately while plugged in.
- Keep Docker Desktop running.
- Enable Docker Desktop startup with Windows.
- Ensure internet connectivity.
- Consider a UPS if power interruptions are frequent.

Important: Docker cannot keep the worker operating when Windows shuts down, the laptop loses power, or the machine enters sleep.

## 5. Docker Components

The initial deployment uses one required container.

| Container | Purpose | Initial requirement |
|---|---|---|
| `saga-telegram-worker` | Telegram account and job processing | Required |
| `saga-redis` | Optional caching or queue acceleration | Disabled initially |

Supabase is hosted externally and is not part of the local Docker Compose stack.

## 6. Worker Container

The worker container runs the Python application.

### Responsibilities

- Load application configuration.
- Connect to Supabase.
- Authenticate authorized Telegram accounts.
- Maintain Telegram client connections.
- Poll for eligible jobs.
- Claim jobs safely.
- Execute approved operations.
- Publish worker heartbeat.
- Report execution results.
- Handle errors and recovery.

### Container design requirements

- Use a maintained Python base image.
- Pin dependencies.
- Run as a non-root user where practical.
- Avoid unnecessary installed packages.
- Use a read-only root filesystem where compatible.
- Mount only required persistent directories.
- Avoid privileged container mode.
- Avoid unnecessary port exposure.

## 7. Dockerfile Specification

Location:

`infrastructure/docker/Dockerfile`

The Dockerfile should:

1. Select a supported Python runtime.
2. Set the application working directory.
3. Install pinned dependencies.
4. Copy worker source code.
5. Create a dedicated non-root runtime user.
6. Configure protected storage paths.
7. Set the worker entry point.
8. Support container health checks where appropriate.

The final image should contain application code and runtime dependencies, but no production secrets or Telegram session files.

## 8. Docker Compose Specification

Location:

`infrastructure/docker/docker-compose.yml`

The Compose configuration must define:

- Worker service.
- Environment configuration.
- Persistent session storage.
- Local log storage if required.
- Restart policy.
- Health check.
- Internal networking.
- Resource limits where supported and appropriate.

### Conceptual configuration

The following is a planning reference, not a final production configuration.

```yaml
services:
  telegram-worker:
    build:
      context: ../..
      dockerfile: infrastructure/docker/Dockerfile

    container_name: saga-telegram-worker

    restart: unless-stopped

    env_file:
      - ../../.env.worker

    volumes:
      - saga_sessions:/app/local-data/sessions
      - saga_logs:/app/local-data/logs

    networks:
      - saga-internal

    init: true

volumes:
  saga_sessions:
  saga_logs:

networks:
  saga-internal:
    driver: bridge
```

The final configuration must be tested against the actual Docker build context and worker filesystem paths.

Do not expose ports unless a documented feature requires them.

## 9. Persistent Storage

Persistent storage is essential because containers are replaceable.

### Required storage categories

| Storage | Purpose | Persistence |
|---|---|---|
| Telegram sessions | Authorized account sessions | Required |
| Worker logs | Local diagnostics | Configurable |
| Temporary files | Short-lived operations | Not required |
| Application code | Worker source | Image-managed |

### Storage architecture

```text
Docker Host
│
└── Docker Persistent Volumes
    │
    ├── saga_sessions
    │   └── Encrypted Telegram sessions
    │
    └── saga_logs
        └── Worker operational logs
```

### Storage requirements

- Session data must survive container recreation.
- Session files must be encrypted.
- Encryption keys must be stored separately from session files.
- File permissions must restrict access.
- Temporary authentication material must be removed when no longer needed.
- Session storage must never be included in Git commits.

Do not assume that Docker volumes are encrypted automatically.

Use an appropriate encryption mechanism and protect the underlying Windows storage.

## 10. Environment Configuration

The worker must use a dedicated environment file.

Suggested local filename:

`.env.worker`

This file must remain outside version control.

### Configuration categories

| Variable category | Example purpose |
|---|---|
| Runtime | Application environment |
| Supabase | Worker endpoint and restricted credentials |
| Telegram | API ID and API hash |
| Security | Session encryption configuration |
| Polling | Job polling interval |
| Monitoring | Heartbeat interval |
| Logging | Log level and configuration |

### Example template

A safe template may be maintained as `.env.worker.example`.

```env
APP_ENV=development

SUPABASE_URL=
SUPABASE_WORKER_KEY=

TELEGRAM_API_ID=
TELEGRAM_API_HASH=

SESSION_ENCRYPTION_KEY=

WORKER_ID=saga-local-worker

JOB_POLL_INTERVAL_SECONDS=5
HEARTBEAT_INTERVAL_SECONDS=30

LOG_LEVEL=INFO
```

The example file must contain no actual secrets.

Use a restricted worker identity rather than a Supabase service-role key wherever the chosen authentication architecture allows it.

If privileged server credentials are unavoidable for a narrowly scoped operation, isolate them from ordinary worker operations and document the security controls.

## 11. Networking Architecture

The worker requires outbound connectivity to:

- Supabase HTTPS endpoints.
- Telegram MTProto infrastructure.
- Required DNS services.

The worker does not need to accept public inbound connections.

### Network requirements

1. Use Docker's normal bridge networking.
2. Do not publish unnecessary ports.
3. Use encrypted connections to external services.
4. Avoid hardcoded network addresses.
5. Handle temporary DNS and connectivity failures.
6. Use bounded retry with backoff.

The dashboard and worker communicate through Supabase rather than direct laptop-to-browser networking.

## 12. Worker Startup Lifecycle

When Docker starts the worker:

```mermaid
flowchart TD
    A[Docker Starts Container] --> B[Load Configuration]
    B --> C{Configuration Valid?}
    C -->|No| D[Log Safe Error and Exit]
    C -->|Yes| E[Initialize Supabase]
    E --> F{Supabase Available?}
    F -->|No| G[Retry with Backoff]
    G --> E
    F -->|Yes| H[Load Protected Session Storage]
    H --> I[Initialize Telegram Clients]
    I --> J[Publish Worker Heartbeat]
    J --> K[Start Job Polling]
    K --> L[Process Eligible Jobs]
    L --> K
```

### Startup requirements

- Validate configuration before processing jobs.
- Do not start execution with invalid encryption configuration.
- Confirm database connectivity.
- Load session storage safely.
- Verify account authorization.
- Publish a heartbeat only after the worker is operational enough to report its status.
- Start polling after initialization.

## 13. Worker Shutdown Lifecycle

When Docker stops the worker:

1. Stop claiming new jobs.
2. Stop accepting new local work.
3. Allow safe in-flight operations to finish within the shutdown grace period.
4. Persist appropriate execution state.
5. Disconnect Telegram clients cleanly.
6. Flush logs.
7. Exit.

If an external Telegram submission may have occurred but the worker cannot confirm its database update, preserve the job as uncertain for reconciliation.

Do not blindly repeat the send after restart.

## 14. Automatic Restart

The worker must use Docker's restart policy.

Initial policy:

`unless-stopped`

Expected behavior:

| Event | Expected behavior |
|---|---|
| Worker process crashes | Docker restarts container |
| Docker Desktop restarts | Worker starts again |
| Windows restarts | Worker starts after Docker Desktop starts |
| Administrator manually stops container | Worker remains stopped |
| Laptop shuts down | Worker stops |
| Laptop sleeps | Worker operation is interrupted |

A restart policy does not guarantee that Telegram sessions or in-flight jobs are safe. The application must implement recovery logic.

## 15. Health Monitoring

The worker should expose internal health information through its application state and heartbeat updates.

### Health categories

| Status | Meaning |
|---|---|
| `starting` | Initializing |
| `healthy` | Worker operational |
| `degraded` | Operational with a reported issue |
| `stopping` | Graceful shutdown |
| `offline` | Heartbeat expired or unavailable |

### Health checks

Monitor:

- Python process health.
- Supabase connectivity.
- Telegram connection state.
- Session availability.
- Job processing state.
- Last successful heartbeat.

Dashboard health should be calculated from heartbeat freshness and relevant operational information.

Do not mark the worker healthy merely because its container exists.

## 16. Resource Management

Initial configuration should be conservative.

Avoid:

- Unlimited concurrent tasks.
- Unbounded memory usage.
- Excessive polling.
- Unbounded log growth.
- Creating a new Telegram client for every job unnecessarily.

Use configurable concurrency limits and account-specific execution controls.

The initial system should prioritize predictable execution over maximum throughput.

## 17. Backup Strategy

The most important local data is the encrypted Telegram session storage and its corresponding recovery material.

### Backup requirements

- Back up encrypted session data.
- Protect encryption keys separately.
- Use an encrypted backup destination.
- Restrict backup access.
- Test restoration periodically.
- Avoid placing backups in publicly synchronized folders without suitable encryption.

Supabase data should use the backup and recovery facilities available under the selected plan.

### Recovery test

A successful recovery test should establish that:

1. The worker can be recreated.
2. Persistent storage can be restored.
3. Encryption configuration can be recovered securely.
4. The worker can reconnect to Supabase.
5. Telegram accounts can be restored or safely reauthenticated.
6. Job states remain consistent.

## 18. Docker Security Requirements

Mandatory rules:

1. Never bake secrets into Docker images.
2. Never copy Telegram session files into the image.
3. Never commit `.env.worker`.
4. Avoid privileged containers.
5. Avoid unnecessary host filesystem mounts.
6. Restrict access to Docker volumes.
7. Protect encryption keys separately.
8. Do not expose worker ports publicly without a documented need.
9. Keep base images and dependencies updated.
10. Never print authentication codes or session material in logs.

## 19. Development and Production Modes

### Development mode

May include:

- Verbose diagnostic logging.
- Mock Telegram clients.
- Test accounts.
- Local Supabase development configuration.
- Development-only worker settings.

### Production mode

Must include:

- Production credentials.
- Restricted worker access.
- Encrypted persistent sessions.
- Controlled logging.
- Conservative execution concurrency.
- Monitoring and recovery controls.
- Explicit campaign authorization.

Development credentials and sessions must never be reused in production.

## 20. Deployment Procedure

The initial local deployment process:

1. Install Docker Desktop.
2. Enable the WSL 2 backend.
3. Clone the SAGA Engine repository.
4. Create the local worker environment file.
5. Configure required secrets securely.
6. Create or verify persistent session storage.
7. Build the worker image.
8. Start Docker Compose.
9. Inspect worker logs.
10. Verify Supabase connectivity.
11. Verify heartbeat reporting.
12. Authenticate a test Telegram account.
13. Perform a controlled test operation.
14. Confirm execution results appear in the dashboard.

The deployment guide will contain the detailed command-by-command procedure.

## 21. Known Limitations

The local worker architecture introduces operational dependencies.

| Limitation | Impact |
|---|---|
| Laptop shutdown | Worker stops |
| Sleep mode | Worker may become unavailable |
| Internet outage | Telegram operations pause |
| Docker Desktop failure | Worker stops |
| Session loss | Account may require reauthentication |
| Supabase outage | New jobs cannot be safely claimed |
| Power interruption | In-flight job recovery may be required |

The dashboard may remain available during these events, but worker execution cannot be guaranteed.

## 22. Future Infrastructure Options

Future improvements may include:

- Multiple local worker containers.
- Dedicated worker machines.
- Optional Redis.
- More advanced worker scheduling.
- External encrypted backup storage.
- Additional health monitoring.

These are not MVP requirements.

Any future architecture must preserve session security, job consistency and explicit execution authorization.

## 23. Final Architecture Principle

Docker provides the local execution environment, not a guarantee of uninterrupted operation.

SAGA Engine must remain safe when containers restart, laptops go offline, networks fail and Telegram sessions become unavailable.

**Persistent data, secure sessions, controlled job recovery and honest worker-health reporting are more important than uninterrupted-looking status indicators.**