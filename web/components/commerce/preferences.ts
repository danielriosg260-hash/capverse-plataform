import { caps } from "@/data/caps";
import { inventory, cart } from "./store";
import { mergeFavorites } from "../catalogo/favorites";
import { cloud } from "./supabase";

function favorites(value: unknown): string[] {
  return Array.isArray(value) ? [...new Set(value.filter((id): id is string => typeof id === "string" && caps.some(cap => cap.id === id)))] : [];
}
function quantities(value: unknown): Record<string, number> {
  if (!value || typeof value !== "object" || Array.isArray(value)) return {};
  return Object.fromEntries(Object.entries(value).filter(([sku, count]) => inventory.has(sku) && Number.isInteger(count) && count >= 1 && count <= 10));
}
function stored(key: string): unknown {
  try { return JSON.parse(localStorage.getItem(key) ?? "null"); } catch { return null; }
}
export async function syncPreferences(owner: string, restore: boolean) {
  if (!restore) {
    const { error } = await cloud().rpc("capverse_merge_preferences", {
      favorite_ids: favorites(stored("capverse:favoritos")), cart_items: quantities(stored("capverse:carrito")),
    });
    if (error) throw error;
    return "Favoritos y carrito respaldados. Se combinan los dispositivos sin borrar elementos.";
  }
  const { data, error } = await cloud().from("capverse_preferences").select("favorites, cart").eq("owner", owner).maybeSingle();
  if (error) throw error;
  mergeFavorites(favorites(data?.favorites));
  const incoming = quantities(data?.cart);
  cart.update(current => {
    const next = { ...current };
    for (const [sku, count] of Object.entries(incoming)) next[sku] = Math.max(next[sku] ?? 0, count);
    return next;
  });
  return "Favoritos y carrito recuperados. Se conserva la mayor cantidad por variante.";
}
