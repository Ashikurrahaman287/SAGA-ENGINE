import "server-only";

import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";

import { getSupabaseIntegrationConfig } from "./config";

export async function createSupabaseServerClient() {
  const config = getSupabaseIntegrationConfig(process.env);
  if (!config.configured || !config.url || !config.publicKey) {
    return null;
  }

  const cookieStore = await cookies();

  return createServerClient(config.url, config.publicKey, {
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(cookiesToSet) {
        try {
          for (const { name, value, options } of cookiesToSet) {
            cookieStore.set(name, value, options);
          }
        } catch {
          throw new Error("Unable to update Supabase authentication cookies.");
        }
      },
    },
  });
}
