import assert from "node:assert/strict";
import test from "node:test";
import { readFile } from "node:fs/promises";

import {
  getSupabaseIntegrationConfig,
  SupabaseConfigurationError,
  validateSupabaseUrl,
} from "../lib/supabase/config";
import { createSupabaseBrowserClient } from "../lib/supabase/browser";
import { getSupabaseConnectionStatus } from "../lib/supabase/status";

test("missing Supabase configuration remains not configured", () => {
  const config = getSupabaseIntegrationConfig({});
  assert.equal(config.configured, false);
  assert.equal(config.url, null);
  assert.equal(config.publicKey, null);
});

test("invalid Supabase URL is rejected safely", () => {
  assert.throws(
    () => validateSupabaseUrl("not-a-url"),
    SupabaseConfigurationError,
  );
});

test("missing public key is rejected when URL exists", () => {
  assert.throws(
    () => getSupabaseIntegrationConfig({
      NEXT_PUBLIC_SUPABASE_URL: "https://dummy.supabase.co",
    }),
    SupabaseConfigurationError,
  );
});

test("valid dummy Supabase configuration is accepted", () => {
  const config = getSupabaseIntegrationConfig({
    NEXT_PUBLIC_SUPABASE_URL: "https://dummy.supabase.co/",
    NEXT_PUBLIC_SUPABASE_ANON_KEY: "dummy-public-key",
  });

  assert.equal(config.configured, true);
  assert.equal(config.url, "https://dummy.supabase.co");
  assert.equal(config.publicKey, "dummy-public-key");
});

test("browser client is null when Supabase is not configured", () => {
  const previousUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const previousKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  delete process.env.NEXT_PUBLIC_SUPABASE_URL;
  delete process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  try {
    assert.equal(createSupabaseBrowserClient(), null);
  } finally {
    if (previousUrl === undefined) delete process.env.NEXT_PUBLIC_SUPABASE_URL;
    else process.env.NEXT_PUBLIC_SUPABASE_URL = previousUrl;
    if (previousKey === undefined) delete process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
    else process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY = previousKey;
  }
});

test("browser and server modules remain isolated", async () => {
  const browserSource = await readFile(new URL("../lib/supabase/browser.ts", import.meta.url), "utf8");
  const serverSource = await readFile(new URL("../lib/supabase/server.ts", import.meta.url), "utf8");

  assert.doesNotMatch(browserSource, /server-only|SUPABASE_SERVICE_ROLE_KEY|WORKER|TELEGRAM_API|PRIVATE_KEY/i);
  assert.match(serverSource, /server-only/);
  assert.doesNotMatch(serverSource, /SUPABASE_SERVICE_ROLE_KEY|WORKER_PRIVATE|TELEGRAM_API|SESSION_PRIVATE/i);
});

test("browser client factory accepts only public configuration", () => {
  const previousUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const previousKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  const previousServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  process.env.NEXT_PUBLIC_SUPABASE_URL = "https://dummy.supabase.co";
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY = "dummy-public-key";
  process.env.SUPABASE_SERVICE_ROLE_KEY = "do-not-use-this-service-key";

  try {
    const client = createSupabaseBrowserClient();
    assert.ok(client);
  } finally {
    if (previousUrl === undefined) delete process.env.NEXT_PUBLIC_SUPABASE_URL;
    else process.env.NEXT_PUBLIC_SUPABASE_URL = previousUrl;
    if (previousKey === undefined) delete process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
    else process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY = previousKey;
    if (previousServiceKey === undefined) delete process.env.SUPABASE_SERVICE_ROLE_KEY;
    else process.env.SUPABASE_SERVICE_ROLE_KEY = previousServiceKey;
  }
});

test("server-only service-role key does not alter public config", () => {
  const config = getSupabaseIntegrationConfig({
    NEXT_PUBLIC_SUPABASE_URL: "https://dummy.supabase.co",
    NEXT_PUBLIC_SUPABASE_ANON_KEY: "dummy-public-key",
    SUPABASE_SERVICE_ROLE_KEY: "do-not-use-this-service-key",
  });

  assert.equal(config.configured, true);
  assert.equal(config.publicKey, "dummy-public-key");
  assert.equal("serviceRoleKey" in config, false);
});

test("not configured status is honest and safe", async () => {
  const previousUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const previousKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  delete process.env.NEXT_PUBLIC_SUPABASE_URL;
  delete process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  try {
    const status = await getSupabaseConnectionStatus();
    assert.deepEqual(status, {
      status: "not-configured",
      label: "Not configured",
    });
  } finally {
    if (previousUrl === undefined) delete process.env.NEXT_PUBLIC_SUPABASE_URL;
    else process.env.NEXT_PUBLIC_SUPABASE_URL = previousUrl;
    if (previousKey === undefined) delete process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
    else process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY = previousKey;
  }
});

test("mocked connection failure is reported safely", async () => {
  const previousUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const previousKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  const previousFetch = globalThis.fetch;

  process.env.NEXT_PUBLIC_SUPABASE_URL = "https://dummy.supabase.co";
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY = "dummy-public-key";
  globalThis.fetch = async () => {
    throw new Error("raw connection detail that must not reach the browser");
  };

  try {
    const status = await getSupabaseConnectionStatus();
    assert.deepEqual(status, {
      status: "connection-failed",
      label: "Connection failed",
    });
  } finally {
    globalThis.fetch = previousFetch;
    if (previousUrl === undefined) delete process.env.NEXT_PUBLIC_SUPABASE_URL;
    else process.env.NEXT_PUBLIC_SUPABASE_URL = previousUrl;
    if (previousKey === undefined) delete process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
    else process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY = previousKey;
  }
});

test("mocked successful health response reports connected", async () => {
  const previousUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const previousKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  const previousFetch = globalThis.fetch;

  process.env.NEXT_PUBLIC_SUPABASE_URL = "https://dummy.supabase.co";
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY = "dummy-public-key";
  globalThis.fetch = async () => new Response("{}", { status: 200 });

  try {
    const status = await getSupabaseConnectionStatus();
    assert.deepEqual(status, {
      status: "connected",
      label: "Connected",
    });
  } finally {
    globalThis.fetch = previousFetch;
    if (previousUrl === undefined) delete process.env.NEXT_PUBLIC_SUPABASE_URL;
    else process.env.NEXT_PUBLIC_SUPABASE_URL = previousUrl;
    if (previousKey === undefined) delete process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
    else process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY = previousKey;
  }
});
