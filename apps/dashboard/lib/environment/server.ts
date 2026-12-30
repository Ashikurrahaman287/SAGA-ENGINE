import type { EnvironmentName } from "./public";

type EnvironmentInput = Readonly<Record<string, string | undefined>>;

export type ServerEnvironment = {
  environment: EnvironmentName;
  supabaseUrl: string | null;
  supabaseServiceRoleKeyConfigured: boolean;
};

export class ServerEnvironmentValidationError extends Error {
  constructor(field: string, reason: string) {
    super(`Server environment configuration error: ${field} ${reason}`);
    this.name = "ServerEnvironmentValidationError";
  }
}

function getEnvironmentName(environment: EnvironmentInput): EnvironmentName {
  const value = environment.SAGA_ENV ?? environment.NODE_ENV ?? "development";
  if (value === "development" || value === "test" || value === "production") {
    return value;
  }
  throw new ServerEnvironmentValidationError("SAGA_ENV", "must be development, test, or production.");
}

export function validateServerEnvironment(
  environment: EnvironmentInput,
): ServerEnvironment {
  if (typeof window !== "undefined") {
    throw new ServerEnvironmentValidationError("SERVER_CONFIG", "is not available in browser code.");
  }

  const environmentName = getEnvironmentName(environment);
  const supabaseUrl = environment.SUPABASE_URL?.trim() || null;
  const serviceRoleKey = environment.SUPABASE_SERVICE_ROLE_KEY?.trim() || null;

  if (supabaseUrl) {
    let parsed: URL;
    try {
      parsed = new URL(supabaseUrl);
    } catch {
      throw new ServerEnvironmentValidationError("SUPABASE_URL", "must be a valid HTTP or HTTPS URL.");
    }
    if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
      throw new ServerEnvironmentValidationError("SUPABASE_URL", "must use HTTP or HTTPS.");
    }
  }

  if (serviceRoleKey && serviceRoleKey.length < 16) {
    throw new ServerEnvironmentValidationError("SUPABASE_SERVICE_ROLE_KEY", "is too short when configured.");
  }

  return {
    environment: environmentName,
    supabaseUrl,
    supabaseServiceRoleKeyConfigured: serviceRoleKey !== null,
  };
}
