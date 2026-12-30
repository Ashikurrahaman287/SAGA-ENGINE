# SAGA Engine — Secret Management

**Document:** SECRET_MANAGEMENT.md  
**Project:** SAGA Engine  
**Status:** Configuration and operational policy; implementation not authorized

## 1. Secret Classes

SAGA Engine separates the following secret classes:

| Secret class | Storage boundary | Browser exposure |
|---|---|---|
| Browser public configuration | Dashboard environment/public config | Intended public |
| Supabase publishable/anonymous key | Vercel public config or dashboard env | Public key is not a database service credential |
| Supabase service-role key | Vercel server secret or future server secret store | Never exposed |
| Telegram API hash | Worker-only protected runtime config | Never exposed |
| Worker signing private key | Local protected worker key volume | Never exposed |
| Worker HPKE private key | Local protected worker key volume | Never exposed |
| Telegram session material | Protected local worker storage | Never exposed |
| Telegram verification code/2FA password | Temporary memory/challenge mechanism | Never logged or persisted as plaintext |

## 2. Storage Rules

- Never hardcode secrets in source or documentation.
- Never commit `.env`, `.env.local`, `.env.worker`, private keys, sessions, or credential exports.
- Never use `NEXT_PUBLIC_` for server-only secrets.
- Never add a Supabase service-role key to a worker image or browser bundle.
- Never treat a worker static token or service-role key as approved worker authentication.
- Never log an environment object wholesale.

## 3. Dashboard Secret Boundary

Client code may import public environment modules only.

Server code may import server-only environment modules. It must validate required values without printing their values in errors.

Browser-safe variables:

- `NEXT_PUBLIC_SITE_URL`
- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_ANON_KEY`

Server-only variables:

- `SUPABASE_URL`
- `SUPABASE_SERVICE_ROLE_KEY`

Supabase integration is not implemented, and no real key is required for current dashboard builds.

## 4. Worker Configuration

The worker template contains no static worker token, Supabase service-role key, Ed25519 key, HPKE key, Telegram API credential, or session file.

Worker private keys and Telegram API credentials must later be loaded through protected local runtime secret configuration. ADR-007 and ADR-008 must be approved before those mechanisms are implemented.

## 5. Log and Error Redaction

Log only:

- Variable field names.
- Environment mode.
- Validation error category.
- Safe request/job/worker identifiers.

Never log:

- Secret values.
- Environment object contents.
- Verification codes.
- 2FA passwords.
- Worker private keys.
- Telegram session files.
- Supabase service-role keys.
- Telegram API hashes.

Validation errors must say which field is missing or malformed without including the supplied value.

## 6. Rotation

### Public dashboard values

Replace in the local `.env.local` or Vercel public environment settings. Test before production use and revoke exposed browser-visible credentials if applicable.

### Server-only secrets

Replace in Vercel/server secret storage or the future protected server secret store. Remove the old secret after deployment verification and revoke it if compromised.

### Worker credentials

Worker signing, HPKE, enrollment, and Telegram credentials are blocked by ADR-007/ADR-008 and must not be assumed or manually invented in this task.

## 7. Backup and Recovery

- Back up Supabase database records and worker configuration according to approved recovery policies.
- Never back up private signing or HPKE keys beside plaintext challenge or session backups.
- Protect encrypted session and key backups with separate recovery material.
- Document key-loss impact before enabling worker backups.

## 8. Development and Test Rule

Development and test environments must use dummy values. Automated tests must not call real Supabase or Telegram services. A missing optional integration must not fail build-time processing when it is unused.
