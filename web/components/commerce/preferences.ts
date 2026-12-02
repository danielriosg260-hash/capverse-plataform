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
export async function syncPreferences(owner: string, restore: boolean) {
  const { data, error } = await cloud().from("capverse_preferences").select("favorites, cart").eq("owner", owner).maybeSingle();
  if (error) throw error;
  const localFavorites = favorites(JSON.parse(localStorage.getItem("capverse:favoritos") ?? "[]"));
  const localCart = quantities(JSON.parse(localStorage.getItem("capverse:carrito") ?? "{}"));
  const mergedFavorites = [...new Set([...favorites(data?.favorites), ...localFavorites])];
  const mergedCart = quantities(data?.cart);
  for (const [sku, count] of Object.entries(localCart)) mergedCart[sku] = Math.max(mergedCart[sku] ?? 0, count);
  if (restore) {
    mergeFavorites(mergedFavorites);
    cart.update(current => {
      const next = { ...current };
      for (const [sku, count] of Object.entries(mergedCart)) next[sku] = Math.max(next[sku] ?? 0, count);
      return next;
    });
    return "Favoritos y carrito recuperados. Se conserva la mayor cantidad por variante.";
  }
  const { error: saveError } = await cloud().from("capverse_preferences").upsert({ owner, favorites: mergedFavorites, cart: mergedCart });
  if (saveError) throw saveError;
  return "Favoritos y carrito respaldados.";
}
