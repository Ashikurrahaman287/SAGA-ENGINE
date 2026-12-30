# Supabase Database Foundation

This directory is reserved for version-controlled Supabase database configuration and migrations.

No remote project is configured or connected. No migration is applied by repository tooling in this task.

Migrations:

- `migrations/`

Validation:

```powershell
node scripts/validate-migrations.mjs
node --test tests/database/migrations.test.mjs
```

Live PostgreSQL execution requires an approved disposable local database or Supabase local stack.
