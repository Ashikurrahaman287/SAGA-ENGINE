export type SupabaseIntegrationConfig = {
  configured: boolean;
  url: string | null;
  publicKey: string | null;
};

export class SupabaseConfigurationError extends Error {
  constructor(field: string) {
    super(`Supabase configuration error: ${field} is missing or invalid.`);
    this.name = "SupabaseConfigurationError";
  }
}

export function validateSupabaseUrl(value: string): string {
  let parsed: URL;
  try {
    parsed = new URL(value);
  } catch {
    throw new SupabaseConfigurationError("NEXT_PUBLIC_SUPABASE_URL");
  }

  if (parsed.protocol !== "https:" && parsed.protocol !== "http:") {
    throw new SupabaseConfigurationError("NEXT_PUBLIC_SUPABASE_URL");
  }

  return parsed.toString().replace(/\/$/, "");
}

export function getSupabaseIntegrationConfig(
  environment: Readonly<Record<string, string | undefined>> = process.env,
): SupabaseIntegrationConfig {
  const url = environment.NEXT_PUBLIC_SUPABASE_URL?.trim() || null;
  const publicKey = environment.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim() || null;

  if (!url && !publicKey) {
    return { configured: false, url: null, publicKey: null };
  }

  if (!url) {
    throw new SupabaseConfigurationError("NEXT_PUBLIC_SUPABASE_URL");
  }
  if (!publicKey) {
    throw new SupabaseConfigurationError("NEXT_PUBLIC_SUPABASE_ANON_KEY");
  }

  return {
    configured: true,
    url: validateSupabaseUrl(url),
    publicKey,
  };
}
