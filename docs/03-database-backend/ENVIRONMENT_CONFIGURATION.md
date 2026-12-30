# SAGA Engine — Environment Configuration

**Document:** ENVIRONMENT_CONFIGURATION.md  
**Project:** SAGA Engine  
**Status:** Implemented configuration foundation; external integrations not configured

## 1. Purpose

This document defines environment variable boundaries and local setup for the dashboard and local worker.

This task defines placeholders and validation only. It does not create Supabase clients, database authentication, worker authentication, Telegram sessions, or migrations.

## 2. Environment Separation

| Environment | Runtime | Supabase/Telegram behavior |
|---|---|---|
| `development` | Local dashboard and future local worker | Dummy placeholders or explicitly disabled optional integrations |
| `test` | Automated tests and isolated runners | Dummy values only; no real service calls |
| `production` | Future Vercel and local worker deployment | Real values supplied through approved secret configuration |

Set the authoritative application-mode variable with `SAGA_ENV=development|test|production`. Do not treat `NODE_ENV` as the only environment selector.

## 3. Authoritative Files

| Location | Purpose | Committed |
|---|---|---|
| `.env.example` | Root safe inventory and variable explanation | Yes |
| `apps/dashboard/.env.local.example` | Dashboard local template | Yes |
| `apps/dashboard/.env.local` | Dashboard real local values | No |
| `services/telegram-worker/.env.worker.example` | Worker safe inventory | Yes |
| `.env.worker` | Real local worker values | No |

Dashboard values are loaded from Next.js environment rules in `apps/dashboard/`. Worker values are loaded only by future worker configuration code. The worker template does not define a static worker token or service-role key.

## 4. Dashboard Public Variables

Public variables use `NEXT_PUBLIC_` only because they may be exposed to browser bundles.

| Variable | Required | Purpose |
|---|---|---|
| `NEXT_PUBLIC_SITE_URL` | Production | Public dashboard origin |
| `NEXT_PUBLIC_SUPABASE_URL` | Optional until Supabase is implemented | Supabase project HTTP origin |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Optional until Supabase is implemented | Supabase publishable/legacy anonymous key |

`NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY` are validated as a pair. Missing either one while the other exists produces a field-specific validation error.

Both Supabase variables may be absent in development/test/build without enabling Supabase integration.

## 5. Dashboard Server Variables

Server-only variables must never use `NEXT_PUBLIC_` and must never be imported by client components.

| Variable | Required | Purpose |
|---|---|---|
| `SUPABASE_URL` | Future server operation | Supabase project origin |
| `SUPABASE_SERVICE_ROLE_KEY` | Future privileged server operation only | Server-only key; never browser-visible |
| `SAGA_ENV` | Optional; defaults to development | Application mode |

The server environment module reports whether a service-role key is configured, but it does not return the secret value. It is not an implementation of a Supabase client.

## 6. Worker Variables

The future worker will use `SAGA_ENV`, `SUPABASE_URL`, polling intervals, concurrency limits, paths, and logging settings. Worker authentication variables remain blocked by ADR-008.

The worker template intentionally omits:

- Static worker token.
- Supabase service-role key.
- Ed25519 signing private key.
- X25519 HPKE private key.
- Telegram API ID/hash.
- Telegram session files.

Future Telegram API credentials must use protected runtime secret configuration and must never appear in dashboard environment variables.

## 7. Validation Behavior

`apps/dashboard/lib/environment/public.ts` validates browser-safe variables.

`apps/dashboard/lib/environment/server.ts` validates server-only variables and refuses browser context. Validation errors identify field names and reasons but never print secret values.

Rules:

- Production requires `NEXT_PUBLIC_SITE_URL`.
- Development/test may use the local default site URL.
- URL fields must use HTTP or HTTPS.
- Optional Supabase configuration may remain absent.
- Invalid environment names fail validation.
- Secret values are never included in exception text.

## 8. Local Setup

Dashboard:

```powershell
cd apps/dashboard
Copy-Item .env.local.example .env.local
npm install
npm run dev
```

Do not use placeholder Supabase values to call live services.

Worker:

```powershell
cd services/telegram-worker
Copy-Item .env.worker.example .env.worker
```

The worker template is for future configuration only.

## 9. Vercel Configuration

Configure only intended public values in Vercel browser-visible environment settings:

- `NEXT_PUBLIC_SITE_URL`
- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_ANON_KEY`

Configure server-only values in Vercel server/secret settings:

- `SUPABASE_URL`
- `SUPABASE_SERVICE_ROLE_KEY`, only if a future server operation requires it

Do not configure worker private keys or Telegram credentials as Vercel public variables.

## 10. Rotation and Replacement

Dashboard Supabase keys:

- Replace public anonymous/publishable values in Vercel and local files.
- Test the application against dummy or isolated data before production use.
- Revoke compromised browser-visible keys through Supabase only when an integration exists.

Server secrets:

- Replace through the platform secret manager.
- Deploy only after validating server-only environment variables.
- Revoke the old secret if exposure is suspected.

Worker and Telegram secrets remain blocked by ADR-007/ADR-008 and are not implemented here.

## 11. Blocked Decisions

Not accepted or implemented:

- Worker authentication and Ed25519 signing: ADR-008.
- Worker HPKE challenge encryption: ADR-007.
- Worker static-token authentication.
- Supabase service-role worker authentication.
- Telegram credential provisioning or session creation.
- Supabase client integration or authentication.
