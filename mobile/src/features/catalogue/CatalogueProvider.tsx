import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import type { ReactNode } from "react";
import { caps } from "@/features/catalogue/caps";
import { loadCatalogue } from "@/features/catalogue/remote";
import type { Cap, CatalogueSource } from "@/types/cap";

interface CatalogueContextValue {
  products: Cap[];
  source: CatalogueSource;
  loading: boolean;
  error: string | null;
  checkedAt: string | null;
  refresh: () => Promise<void>;
}

const CatalogueContext = createContext<CatalogueContextValue | null>(null);

export function CatalogueProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<{
    products: Cap[];
    source: CatalogueSource;
    loading: boolean;
    error: string | null;
    checkedAt: string | null;
  }>({
    products: caps,
    source: "local",
    loading: true,
    error: null,
    checkedAt: null,
  });
  const mounted = useRef(true);
  const request = useRef(0);

  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);

  const refresh = useCallback(async () => {
    const requestId = request.current + 1;
    request.current = requestId;
    setState((current) => ({ ...current, loading: true }));
    const result = await loadCatalogue();
    if (!mounted.current || request.current !== requestId) return;
    setState({
      products: result.products,
      source: result.source,
      loading: false,
      error: result.source === "fallback" ? "No pudimos consultar el inventario remoto." : null,
      checkedAt: result.checkedAt,
    });
  }, []);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const value = useMemo<CatalogueContextValue>(
    () => ({ ...state, refresh }),
    [state, refresh],
  );

  return <CatalogueContext.Provider value={value}>{children}</CatalogueContext.Provider>;
}

export function useCatalogue(): CatalogueContextValue {
  const context = useContext(CatalogueContext);
  if (!context) {
    throw new Error("useCatalogue must be used inside CatalogueProvider");
  }
  return context;
}

export function useProduct(slug: string | undefined): Cap | undefined {
  const { products } = useCatalogue();
  return useMemo(() => products.find((product) => product.slug === slug), [products, slug]);
}
