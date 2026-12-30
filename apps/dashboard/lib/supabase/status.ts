import type { SupabaseConfigurationStatus } from "./types";
import { getSupabaseIntegrationConfig } from "./config";

export async function getSupabaseConnectionStatus(): Promise<SupabaseConfigurationStatus> {
  const config = getSupabaseIntegrationConfig(process.env);
  if (!config.configured) {
    return { status: "not-configured", label: "Not configured" };
  }

  if (typeof window !== "undefined") {
    return { status: "not-configured", label: "Not configured" };
  }

  try {
    const response = await fetch(`${config.url}/auth/v1/health`, {
      method: "GET",
      headers: { apikey: config.publicKey! },
      signal: AbortSignal.timeout(3000),
      cache: "no-store",
    });

    if (!response.ok) {
      return { status: "connection-failed", label: "Connection failed" };
    }

    return { status: "connected", label: "Connected" };
  } catch {
    return { status: "connection-failed", label: "Connection failed" };
  }
}
