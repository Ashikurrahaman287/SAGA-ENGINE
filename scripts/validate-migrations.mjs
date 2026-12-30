import { readdir, readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const repositoryRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const migrationsDirectory = path.join(repositoryRoot, "supabase", "migrations");

const migrationNamePattern = /^\d{14}_[a-z0-9]+(?:_[a-z0-9]+)*\.sql$/;

const deferredTables = [
  "telegram_accounts",
  "telegram_groups",
  "telegram_auth_requests",
  "telegram_auth_challenge_payloads",
  "worker_instances",
  "telegram_workers",
  "telegram_worker_identity_keys",
  "telegram_worker_encryption_keys",
  "telegram_worker_enrollments",
  "campaigns",
  "campaign_targets",
  "message_templates",
  "message_versions",
  "delivery_jobs",
  "delivery_logs",
  "worker_leases",
  "emergency_stop",
];

export async function validateMigrations() {
  const entries = await readdir(migrationsDirectory, { withFileTypes: true });
  const files = entries
    .filter((entry) => entry.isFile() && entry.name.endsWith(".sql"))
    .map((entry) => entry.name)
    .sort((left, right) => left.localeCompare(right));

  const errors = [];
  const seenPrefixes = new Set();

  if (files.length === 0) {
    errors.push("No SQL migrations were found.");
  }

  for (const file of files) {
    if (!migrationNamePattern.test(file)) {
      errors.push(`Invalid migration filename: ${file}`);
    }

    const prefix = file.slice(0, 14);
    if (seenPrefixes.has(prefix)) {
      errors.push(`Duplicate migration timestamp prefix: ${prefix}`);
    }
    seenPrefixes.add(prefix);

    const filePath = path.join(migrationsDirectory, file);
    const sql = await readFile(filePath, "utf8");
    const normalized = sql.toLowerCase().replace(/\s+/g, " ");

    for (const deferredTable of deferredTables) {
      if (normalized.includes(`create table public.${deferredTable}`)) {
        errors.push(`${file}: deferred table created: ${deferredTable}`);
      }
    }

    if (normalized.includes("create table public.profiles")) {
      if (!normalized.includes("id uuid primary key references auth.users(id)")) {
        errors.push(`${file}: profiles.id must reference auth.users(id).`);
      }
      if (!normalized.includes("alter table public.profiles enable row level security")) {
        errors.push(`${file}: profiles RLS must be enabled.`);
      }
      if (!normalized.includes("auth.uid() = id")) {
        errors.push(`${file}: profiles policies must bind rows to auth.uid().`);
      }
      if (/using\s*\(true\)|with check\s*\(true\)/i.test(normalized)) {
        errors.push(`${file}: broad USING/WITH CHECK true policy is prohibited.`);
      }
    }
  }

  if (errors.length > 0) {
    throw new Error(errors.join("\n"));
  }

  return {
    migrationDirectory: "supabase/migrations",
    files,
  };
}

const invokedPath = process.argv[1] ? path.resolve(process.argv[1]) : "";
if (invokedPath === fileURLToPath(import.meta.url)) {
  try {
    const result = await validateMigrations();
    console.log(`Validated ${result.files.length} migration: ${result.files.join(", ")}`);
  } catch (error) {
    console.error(error instanceof Error ? error.message : String(error));
    process.exitCode = 1;
  }
}
