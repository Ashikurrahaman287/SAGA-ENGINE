export type SupabaseConnectionStatus =
  | "not-configured"
  | "connected"
  | "connection-failed";

export type SupabaseConfigurationStatus = {
  status: SupabaseConnectionStatus;
  label: "Not configured" | "Connected" | "Connection failed";
};
