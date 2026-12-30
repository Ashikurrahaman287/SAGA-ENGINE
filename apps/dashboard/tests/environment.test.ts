import assert from "node:assert/strict";
import test from "node:test";

import {
  EnvironmentValidationError,
  validatePublicEnvironment,
} from "../lib/environment/public";
import {
  ServerEnvironmentValidationError,
  validateServerEnvironment,
} from "../lib/environment/server";

const secretSentinel = "SHORT_SECRET";

test("accepts valid development public configuration", () => {
  const result = validatePublicEnvironment({
    SAGA_ENV: "development",
    NEXT_PUBLIC_SITE_URL: "http://localhost:3000",
    NEXT_PUBLIC_SUPABASE_URL: "https://project.example.supabase.co",
    NEXT_PUBLIC_SUPABASE_ANON_KEY: "dummy-public-key",
  });

  assert.equal(result.environment, "development");
  assert.equal(result.siteUrl, "http://localhost:3000");
  assert.equal(result.supabaseUrl, "https://project.example.supabase.co");
});

test("requires a public site URL in production", () => {
  assert.throws(
    () => validatePublicEnvironment({ SAGA_ENV: "production" }),
    (error: unknown) => {
      assert.ok(error instanceof EnvironmentValidationError);
      assert.match(error.message, /NEXT_PUBLIC_SITE_URL/);
      return true;
    },
  );
});

test("rejects invalid public URLs", () => {
  assert.throws(
    () => validatePublicEnvironment({
      SAGA_ENV: "development",
      NEXT_PUBLIC_SITE_URL: "ftp://example.invalid",
    }),
    EnvironmentValidationError,
  );
});

test("allows optional Supabase integration variables to remain absent", () => {
  const result = validatePublicEnvironment({
    SAGA_ENV: "test",
    NEXT_PUBLIC_SITE_URL: "http://localhost:3000",
  });

  assert.equal(result.supabaseUrl, null);
  assert.equal(result.supabaseAnonKey, null);
});

test("does not require both optional Supabase values for build-time configuration", () => {
  const result = validatePublicEnvironment({ SAGA_ENV: "test" });
  assert.equal(result.environment, "test");
  assert.equal(result.supabaseUrl, null);
});

test("keeps public and server environment validation separate", () => {
  const publicResult = validatePublicEnvironment({
    SAGA_ENV: "test",
    NEXT_PUBLIC_SUPABASE_URL: "https://public.example.supabase.co",
    NEXT_PUBLIC_SUPABASE_ANON_KEY: "dummy-public-key",
  });
  const serverResult = validateServerEnvironment({ SAGA_ENV: "test" });

  assert.equal(publicResult.supabaseUrl, "https://public.example.supabase.co");
  assert.equal(serverResult.supabaseServiceRoleKeyConfigured, false);
});

test("never includes server secret values in validation errors", () => {
  assert.throws(
    () => validateServerEnvironment({
      SAGA_ENV: "test",
      SUPABASE_SERVICE_ROLE_KEY: secretSentinel,
    }),
    (error: unknown) => {
      assert.ok(error instanceof ServerEnvironmentValidationError);
      assert.doesNotMatch(error.message, new RegExp(secretSentinel));
      assert.match(error.message, /SUPABASE_SERVICE_ROLE_KEY/);
      return true;
    },
  );
});

test("accepts test environment server configuration", () => {
  const result = validateServerEnvironment({
    SAGA_ENV: "test",
    SUPABASE_URL: "https://project.example.supabase.co",
  });

  assert.equal(result.environment, "test");
  assert.equal(result.supabaseUrl, "https://project.example.supabase.co");
});
