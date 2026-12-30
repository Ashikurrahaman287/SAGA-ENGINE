export type EnvironmentName = "development" | "test" | "production";

type EnvironmentInput = Readonly<Record<string, string | undefined>>;

export type PublicEnvironment = {
  environment: EnvironmentName;
  siteUrl: string;
  supabaseUrl: string | null;
  supabaseAnonKey: string | null;
};

export class EnvironmentValidationError extends Error {
  constructor(field: string, reason: string) {
    super(`Environment configuration error: ${field} ${reason}`);
    this.name = "EnvironmentValidationError";
  }
}

function getEnvironmentName(environment: EnvironmentInput): EnvironmentName {
  const value = environment.SAGA_ENV ?? environment.NODE_ENV ?? "development";
  if (value === "development" || value === "test" || value === "production") {
    return value;
  }
  throw new EnvironmentValidationError("SAGA_ENV", "must be development, test, or production.");
}

function validateHttpUrl(field: string, value: string): URL {
  let parsed: URL;
  try {
    parsed = new URL(value);
  } catch {
    throw new EnvironmentValidationError(field, "must be a valid HTTP or HTTPS URL.");
  }
  if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
    throw new EnvironmentValidationError(field, "must use HTTP or HTTPS.");
  }
  return parsed;
}

export function validatePublicEnvironment(
  environment: EnvironmentInput,
): PublicEnvironment {
  const environmentName = getEnvironmentName(environment);
  const rawSiteUrl = environment.NEXT_PUBLIC_SITE_URL;
  const siteUrl = rawSiteUrl ?? (environmentName === "production" ? "" : "http://localhost:3000");

  if (environmentName === "production" && !rawSiteUrl) {
    throw new EnvironmentValidationError("NEXT_PUBLIC_SITE_URL", "is required in production.");
  }
  if (rawSiteUrl) {
    validateHttpUrl("NEXT_PUBLIC_SITE_URL", rawSiteUrl);
  }

  const supabaseUrl = environment.NEXT_PUBLIC_SUPABASE_URL?.trim() || null;
  const supabaseAnonKey = environment.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim() || null;

  if (supabaseUrl && !supabaseAnonKey) {
    throw new EnvironmentValidationError("NEXT_PUBLIC_SUPABASE_ANON_KEY", "is required when the Supabase URL is configured.");
  }
  if (supabaseAnonKey && !supabaseUrl) {
    throw new EnvironmentValidationError("NEXT_PUBLIC_SUPABASE_URL", "is required when the Supabase anonymous/publishable key is configured.");
  }
  if (supabaseUrl) {
    validateHttpUrl("NEXT_PUBLIC_SUPABASE_URL", supabaseUrl);
  }

  return {
    environment: environmentName,
    siteUrl,
    supabaseUrl,
    supabaseAnonKey,
  };
}
