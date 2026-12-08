import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import type { ReactNode } from "react";
import { caps } from "@/features/catalogue/caps";
import { loadCatalogue } from "@/features/catalogue/remote";
import type { CatalogueResult } from "@/features/catalogue/remote";
import type { Cap, CatalogueSource } from "@/types/cap";

type CatalogueFailure = CatalogueResult["failure"];

interface CatalogueContextValue {
  products: Cap[];
  source: CatalogueSource;
  loading: boolean;
  error: string | null;
  failure: CatalogueFailure;
  checkedAt: string | null;
  refresh: () => Promise<CatalogueResult>;
}

const CatalogueContext = createContext<CatalogueContextValue | null>(null);

export function CatalogueProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<{
    products: Cap[];
    source: CatalogueSource;
    loading: boolean;
    error: string | null;
    failure: CatalogueFailure;
    checkedAt: string | null;
  }>({
    products: caps,
    source: "local",
    loading: true,
    error: null,
    failure: null,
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
    if (!mounted.current || request.current !== requestId) return result;
    setState({
      products: result.products,
      source: result.source,
      loading: false,
      error:
        result.failure === "connection"
          ? "Sin conexión con Supabase; el inventario no está confirmado."
          : result.failure === "service"
            ? "Supabase no pudo responder la consulta de inventario."
            : result.failure === "contract"
              ? "La respuesta del catálogo no coincide con los datos esperados."
              : result.failure === "unconfigured"
                ? "Supabase no está configurado; solo puedes explorar el catálogo."
                : null,
      failure: result.failure,
      checkedAt: result.checkedAt,
    });
    return result;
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
