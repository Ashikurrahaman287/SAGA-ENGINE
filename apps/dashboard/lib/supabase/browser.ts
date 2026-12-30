import { createBrowserClient } from "@supabase/ssr";

import { getSupabaseIntegrationConfig } from "./config";

let browserClient: ReturnType<typeof createBrowserClient> | null = null;

export function createSupabaseBrowserClient() {
  const config = getSupabaseIntegrationConfig(process.env);
  if (!config.configured || !config.url || !config.publicKey) {
    return null;
  }

  if (!browserClient) {
    browserClient = createBrowserClient(config.url, config.publicKey);
  }

  return browserClient;
}
