import type { SupabaseClient } from "@supabase/supabase-js";

export type PreferenceSnapshot = {
  favorites: string[];
  cart: Record<string, number>;
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value);
}

export function normalizePreferenceSnapshot(
  favoritesValue: unknown,
  cartValue: unknown,
  productIds: ReadonlySet<string>,
  skus: ReadonlySet<string>,
): PreferenceSnapshot {
  const favorites = Array.isArray(favoritesValue)
    ? [...new Set(favoritesValue.filter(
        (id): id is string => typeof id === "string" && productIds.has(id),
      ))]
    : [];
  const cart: Record<string, number> = {};

  if (isRecord(cartValue)) {
    for (const [sku, quantity] of Object.entries(cartValue)) {
      if (
        skus.has(sku) &&
        typeof quantity === "number" &&
        Number.isInteger(quantity) &&
        quantity >= 1 &&
        quantity <= 10
      ) {
        cart[sku] = quantity;
      }
    }
  }

  return { favorites, cart };
}

export function mergePreferenceSnapshots(
  local: PreferenceSnapshot,
  remote: PreferenceSnapshot,
): PreferenceSnapshot {
  const favorites = [...new Set([...local.favorites, ...remote.favorites])];
  const cart = { ...local.cart };

  for (const [sku, quantity] of Object.entries(remote.cart)) {
    cart[sku] = Math.max(cart[sku] ?? 0, quantity);
  }

  return { favorites, cart };
}

export function canApplyPreferences(
  owner: string,
  sessionReady: boolean,
  currentUserId: string | null,
): boolean {
  return Boolean(owner) && sessionReady && currentUserId === owner;
}

export async function backupPreferences(
  client: SupabaseClient,
  snapshot: PreferenceSnapshot,
): Promise<void> {
  const { error } = await client.rpc("capverse_merge_preferences", {
    favorite_ids: snapshot.favorites,
    cart_items: snapshot.cart,
  });
  if (error) throw error;
}

export async function fetchRemotePreferences(
  client: SupabaseClient,
  owner: string,
  productIds: ReadonlySet<string>,
  skus: ReadonlySet<string>,
): Promise<PreferenceSnapshot> {
  if (!owner) throw new Error("Preference owner is required");

  const { data, error } = await client
    .from("capverse_preferences")
    .select("favorites, cart")
    .eq("owner", owner)
    .maybeSingle();
  if (error) throw error;

  return normalizePreferenceSnapshot(data?.favorites, data?.cart, productIds, skus);
}

export function preferencesErrorMessage(
  error: unknown,
  action: "backup" | "restore",
): string {
  const isOffline =
    error instanceof TypeError ||
    (typeof error === "object" &&
      error !== null &&
      "status" in error &&
      error.status === 0);

  if (isOffline) {
    return "Sin conexión con Supabase. Los datos locales siguen intactos; revisa tu conexión y reintenta.";
  }
  return action === "backup"
    ? "No se confirmó el respaldo. Tus datos locales siguen intactos; puedes reintentar sin duplicar elementos."
    : "No se pudieron recuperar las preferencias. Tus datos locales siguen intactos; inténtalo de nuevo.";
}
