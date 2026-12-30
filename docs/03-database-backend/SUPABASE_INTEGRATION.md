# SAGA Engine — Supabase Integration

**Document:** SUPABASE_INTEGRATION.md  
**Project:** SAGA Engine  
**Status:** Local integration foundation; external project not provisioned

## 1. Purpose

This document describes the reusable Supabase integration foundation for the Next.js dashboard.

It does not implement authentication, database schemas, RLS policies, migrations, worker identity, or Telegram functionality.

## 2. Dependencies

The dashboard uses:

- `@supabase/supabase-js@2.121.0`
- `@supabase/ssr@0.12.7`
- `server-only@0.0.1` as a server-module isolation marker

Versions are pinned in `apps/dashboard/package.json` and `apps/dashboard/package-lock.json`.

## 3. Browser Client

Location:

- `apps/dashboard/lib/supabase/browser.ts`

The browser factory:

- Uses only `NEXT_PUBLIC_SUPABASE_URL`.
- Uses only `NEXT_PUBLIC_SUPABASE_ANON_KEY`.
- Returns `null` when configuration is incomplete.
- Reuses a single module-level client instance.
- Never reads or returns `SUPABASE_SERVICE_ROLE_KEY`.
- Never creates a worker or Telegram client.

Browser code must not import `lib/supabase/server.ts`.

## 4. Server Client

Location:

- `apps/dashboard/lib/supabase/server.ts`

The server factory:

- Imports `server-only` to prevent browser bundling.
- Uses `@supabase/ssr` and Next.js cookie integration.
- Uses the public Supabase URL and public key.
- Reads cookies through `cookies()`.
- Attempts cookie writes through the Next.js cookie API.
- Returns `null` when public configuration is absent.
- Does not use or return a service-role credential.
- Does not assume authentication exists.

Cookie write failures return a generic server error without exposing cookie values or connection details.

## 5. Configuration Boundary

Location:

- `apps/dashboard/lib/supabase/config.ts`

The config module:

- Requires both public URL/key only when explicitly configured.
- Allows both values to remain absent.
- Rejects malformed URL protocols.
- Never logs or returns secret values.
- Keeps service-role credentials outside browser configuration.

Service-role configuration remains outside this foundation. It is not used by browser or server Supabase clients.

## 6. Connection Status

Location:

- `apps/dashboard/lib/supabase/status.ts`

Status values:

| Status | Meaning |
|---|---|
| `not-configured` | Public URL/key are absent |
| `connected` | A bounded read-only health request returned success |
| `connection-failed` | Configuration exists but the health request failed |

The probe:

- Runs only on the server page render that owns dashboard status.
- Uses a 3-second timeout.
- Uses no application table.
- Does not create or modify records.
- Does not claim success until HTTP success is observed.
- Returns no raw exception or connection detail to browser code.

The dashboard remains usable when the project is not configured.

## 7. Dashboard Integration

The `/dashboard` system component area displays:

- Dashboard: Ready.
- Supabase: Not configured, Connected, or Connection failed.
- Local Worker: Not configured.
- Telegram Integration: Not configured.

Accounts, groups, campaigns, executions, and activity remain honest placeholders.

## 8. Security Boundaries

Browser modules may contain:

- Supabase project URL.
- Public anonymous/publishable key.

Browser modules must not contain:

- Supabase service-role key.
- Database password.
- Worker signing or HPKE private key.
- Telegram API hash or session material.

Server modules must not expose secrets through responses or logs.

The worker is not given an ordinary Supabase client in this task. Worker integration remains blocked by ADR-008.

## 9. Authentication Boundary

Supabase client presence does not establish authentication or authorization. No login, session workflow, administrator allowlist, or role enforcement is implemented here.

Future authentication work will use server cookie integration only after a separate approved design.

## 10. Database and RLS Boundary

No migrations or application tables are created. No RLS policy is added. The status probe uses a read-only health endpoint and does not depend on future application tables.

No service-role credential or privileged bypass is used.

## 11. Local Setup

Copy placeholder environment values only:

```powershell
cd apps/dashboard
Copy-Item .env.local.example .env.local
```

Leave Supabase variables unset for `Not configured`. Real integration requires an isolated or dummy Supabase project and approved credentials; this task does not provision one.

## 12. Testing

Automated tests cover missing URL, invalid URL, missing key, valid dummy configuration, browser factory behavior, server isolation source, service-role exclusion, not-configured status, mocked success, and mocked failure.

No test requires real Supabase credentials or modifies Supabase data.

## 13. Remaining Limitations

- No live project health check is possible until a valid public project is configured.
- No authenticated session is available.
- No database table or RPC exists.
- Worker integration remains deferred.
- ADR-007 and ADR-008 remain Proposed.
