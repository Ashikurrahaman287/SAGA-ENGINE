import test from "node:test";
import assert from "node:assert/strict";

import { validateMigrations } from "../../scripts/validate-migrations.mjs";

test("Supabase migrations satisfy the foundation naming and scope validator", async () => {
  const result = await validateMigrations();
  assert.ok(result.files.length >= 1);
  assert.ok(result.files[0].endsWith("_create_profiles_foundation.sql"));
});
