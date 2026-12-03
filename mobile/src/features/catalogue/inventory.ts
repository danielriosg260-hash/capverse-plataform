import type { CatalogueSource, ProductVariant } from "@/types/cap";

export function hasConfirmedStock(
  source: CatalogueSource,
  variant: ProductVariant | undefined,
  quantity = 1,
): boolean {
  return (
    source === "remote" &&
    variant?.disponible === true &&
    typeof variant.stock === "number" &&
    Number.isSafeInteger(variant.stock) &&
    Number.isSafeInteger(quantity) &&
    quantity > 0 &&
    variant.stock > 0 &&
    variant.stock >= quantity
  );
}
