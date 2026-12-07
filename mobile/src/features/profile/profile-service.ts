import type { SupabaseClient } from "@supabase/supabase-js";

export function normalizeProfileDisplayName(value: string): string | null {
  const normalized = value.trim();
  return normalized.length > 0 && normalized.length <= 80 ? normalized : null;
}

export async function fetchProfileDisplayName(
  client: SupabaseClient,
  owner: string,
): Promise<string> {
  if (!owner) throw new Error("Profile owner is required");

  const { data, error } = await client
    .from("capverse_profiles")
    .select("display_name")
    .eq("owner", owner)
    .maybeSingle();

  if (error) throw error;
  if (data === null) return "";
  if (typeof data.display_name !== "string") {
    throw new Error("Invalid profile response");
  }
  return data.display_name;
}

export async function saveProfileDisplayName(
  client: SupabaseClient,
  owner: string,
  value: string,
): Promise<string> {
  if (!owner) throw new Error("Profile owner is required");
  const displayName = normalizeProfileDisplayName(value);
  if (!displayName) throw new Error("Invalid profile display name");

  const { error } = await client
    .from("capverse_profiles")
    .upsert({ owner, display_name: displayName });

  if (error) throw error;
  return displayName;
}

export function profileErrorMessage(
  error: unknown,
  action: "load" | "save",
): string {
  const isOffline =
    error instanceof TypeError ||
    (typeof error === "object" &&
      error !== null &&
      "status" in error &&
      error.status === 0);

  if (isOffline) {
    return "No hay conexión con el servicio de perfiles. Revisa tu conexión e inténtalo de nuevo.";
  }
  return action === "load"
    ? "No pudimos consultar tu perfil. Inténtalo de nuevo."
    : "No pudimos guardar tu perfil. Inténtalo de nuevo.";
}
