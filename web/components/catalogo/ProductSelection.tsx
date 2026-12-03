"use client";

import { createContext, useContext, useState, type ReactNode } from "react";
import type { Cap } from "@/types/cap";
import { productImage } from "@/data/catalogo";

const Selection = createContext<{ sku: string; select: (sku: string) => void } | null>(null);

export function ProductSelection({ product, children }: { product: Cap; children: ReactNode }) {
  const [sku, select] = useState(() => {
    const variants = product.variantes ?? [];
    return (variants.find(variant => variant.imagen === productImage(product)) ?? variants[0])?.id ?? "";
  });
  return <Selection.Provider value={{ sku, select }}>{children}</Selection.Provider>;
}

export function useProductSelection() {
  const selection = useContext(Selection);
  if (!selection) throw Error("La ficha necesita una selección de producto.");
  return selection;
}
