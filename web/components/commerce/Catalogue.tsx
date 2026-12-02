"use client";
import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import { caps } from "@/data/caps";
import { formatPrice } from "@/data/catalogo";
import type { Catalogue } from "@/data/remote-catalogue";
import type { Cap } from "@/types/cap";
import { cloudEnabled } from "./supabase";
const initial: Catalogue = { source: cloudEnabled ? "fallback" : "local", products: caps };
const Context = createContext({ ...initial, refresh: async (): Promise<Catalogue> => initial });
export function CatalogueProvider({ children }: { children: ReactNode }) {
  const [snapshot, setSnapshot] = useState<Catalogue>(initial);
  const inflight = useRef<Promise<Catalogue> | null>(null);
  const refresh = useCallback(() => {
    if (inflight.current) return inflight.current;
    inflight.current = (async () => {
      let next = initial;
      try {
        const response = await fetch("/api/catalogue", { cache: "no-store", signal: AbortSignal.timeout(8000) });
        if (response.ok) next = await response.json();
      } catch { /* Browsing retains the local reference; checkout requires a fresh remote snapshot. */ }
      setSnapshot(next);
      return next;
    })().finally(() => { inflight.current = null; });
    return inflight.current;
  }, []);
  useEffect(() => {
    if (!cloudEnabled) return;
    void refresh();
    const focus = () => { void refresh(); };
    window.addEventListener("focus", focus);
    return () => window.removeEventListener("focus", focus);
  }, [refresh]);
  return <Context.Provider value={{ ...snapshot, refresh }}>{children}</Context.Provider>;
}
export const useCatalogue = () => useContext(Context);
export function useCommercialProduct(product: Cap) {
  const catalogue = useCatalogue();
  return catalogue.source === "remote" ? catalogue.products.find(p => p.id === product.id) ?? product : product;
}
export function CommercialPrice({ product }: { product: Cap }) {
  return <>{formatPrice(useCommercialProduct(product).precio)}</>;
}
