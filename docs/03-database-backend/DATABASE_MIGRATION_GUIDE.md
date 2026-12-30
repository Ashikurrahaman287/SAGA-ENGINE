# SAGA Engine — Database Migration Guide

**Document:** DATABASE_MIGRATION_GUIDE.md  
**Project:** SAGA Engine  
**Status:** Local migration foundation; no remote database configured

## 1. Migration Location

All database migrations are stored in:

```text
supabase/migrations/
```

Every migration is a PostgreSQL SQL file. The repository does not contain a production database connection or credentials.

## 2. Naming Convention

Use a 14-digit UTC timestamp and snake_case description:

```text
YYYYMMDDHHMMSS_short_description.sql
```

Example:

```text
20261230000000_create_profiles_foundation.sql
```

The validator requires:

- Exactly 14 leading digits.
- Lowercase snake_case description.
- Unique timestamp prefix.
- `.sql` extension.
- Lexicographic filename ordering that follows migration time.

## 3. Migration Ordering

Migrations must be immutable after they have been applied to a shared or production database.

Apply migrations in filename order. Never rename or reorder an applied migration. Add a corrective migration for changes after a migration has been created.

A new migration must:

- Start with `begin;` and end with `commit;` when it is safely transactional.
- Qualify application objects with `public`.
- Add no deferred business tables.
- Consider existing data before adding constraints.
- Avoid destructive operations unless explicitly approved.

## 4. Implemented Foundation

The first migration creates:

- `public.profiles`
- A foreign key to `auth.users(id)`
- UUID primary key
- Display-name length constraint
- UTC timestamps
- RLS enablement
- Own-profile select/update policies
- A UTC `updated_at` trigger

No organizations, audit events, Telegram data, worker identity, queue, or campaign tables are created.

## 5. RLS Policy Principles

RLS is enabled on `public.profiles`.

The implemented policies permit only the authenticated user to select or update the profile with the matching `auth.uid()`. No broad `USING (true)` or `WITH CHECK (true)` policy is allowed.

Authenticated insert and delete operations are not granted by this migration. Profile lifecycle creation is future authentication work.

## 6. Rollback and Recovery

The repository does not use destructive migration rollbacks for the MVP.

For an unapplied migration:

- Remove or correct it before it is shared or applied.

For an applied migration:

- Add a forward corrective migration.
- Preserve existing rows and relationships.
- Test the corrective migration against a disposable local database.
- Document data recovery and backup implications.

Database rollback SQL must never be applied to production without an approved backup and recovery plan.

## 7. Local Validation

Static validation:

```powershell
node scripts/validate-migrations.mjs
node --test tests/database/migrations.test.mjs
```

Dashboard test scripts may include the migration test through `npm test` if the repository package scripts are configured.

## 8. SQL Syntax Validation Limitation

Docker Desktop was unavailable during this foundation task, and no `psql` executable was available. Therefore:

- SQL execution tests were not run.
- PostgreSQL syntax was not executed locally.
- Static structure and naming validation was run.
- No remote Supabase database was contacted.

A disposable local PostgreSQL instance or approved Supabase local stack must be used in a later task before claiming migration execution success.

## 9. Remote Migration Policy

Do not apply a migration to Supabase until:

- The SQL has been tested in an isolated local database.
- RLS behavior has been tested.
- Existing data impact is understood.
- Required credentials are explicitly approved.
- The migration is recorded in Git.

This task creates migrations only; it does not apply or provision them.
