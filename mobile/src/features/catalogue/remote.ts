import { caps } from "@/features/catalogue/caps";
import type { Cap, CatalogueSource, ProductVariant } from "@/types/cap";
import { env, isSupabaseConfigured } from "@/lib/env";

export interface CatalogueResult {
  source: CatalogueSource;
  products: Cap[];
  checkedAt: string;
}

const record = (value: unknown): value is Record<string, unknown> =>
  Boolean(value) && typeof value === "object" && !Array.isArray(value);

const isText = (value: unknown, max = 4000): value is string =>
  typeof value === "string" && value.length > 0 && value.length <= max;

const isInteger = (value: unknown, min: number): value is number =>
  Number.isSafeInteger(value) && Number(value) >= min && Number(value) <= 2_147_483_647;

const isColor = (value: unknown): value is string =>
  typeof value === "string" && /^#[a-f0-9]{6}$/i.test(value);

/**
 * Mirrors the reviewed web contract: every local product and variant must be
 * present exactly once, with a valid public inventory snapshot. Editorial text
 * may evolve remotely, but the graphics stay bundled with the native build.
 */
export function parseCatalogue(input: unknown): Cap[] {
  if (!Array.isArray(input) || input.length !== caps.length) {
    throw new Error("Incomplete catalogue");
  }
  const usedSkus = new Set<string>();

  return caps.map((local) => {
    const rows = input.filter((row) => record(row) && row.product_id === local.id);
    if (rows.length !== 1) throw new Error("Duplicate or missing product");
    const row = rows[0];
    if (!row) throw new Error("Missing product row");
    const { document, variants } = row;
    if (
      !record(document) ||
      document.id !== local.id ||
      document.slug !== local.slug ||
      !Array.isArray(variants) ||
      variants.length !== local.variantes.length
    ) {
      throw new Error("Invalid product contract");
    }
    for (const key of ["nombre", "edicion", "silueta", "descripcion", "fraseEditorial"]) {
      if (!isText(document[key])) throw new Error("Invalid editorial text");
    }
    if (
      !Array.isArray(document.colores) ||
      !document.colores.length ||
      !document.colores.every(isColor) ||
      !Array.isArray(document.imagenes) ||
      !document.imagenes.length ||
      !document.imagenes.every(isText) ||
      (document.coleccion !== undefined && !isText(document.coleccion))
    ) {
      throw new Error("Invalid editorial resources");
    }

    const validated = local.variantes.map((base) => {
      const matches = variants.filter((variant) => record(variant) && variant.id === base.id);
      if (matches.length !== 1) throw new Error("Variant mismatch");
      const remote = matches[0];
      if (
        !record(remote) ||
        !isText(remote.nombre, 120) ||
        !isColor(remote.hex) ||
        typeof remote.disponible !== "boolean" ||
        !isInteger(remote.unitPriceCop, 1) ||
        !isInteger(remote.stock, 0) ||
        usedSkus.has(base.id)
      ) {
        throw new Error("Invalid inventory contract");
      }
      usedSkus.add(base.id);
      const merged: ProductVariant = {
        ...base,
        nombre: remote.nombre,
        hex: remote.hex,
        unitPriceCop: remote.unitPriceCop,
        stock: remote.stock,
        disponible: remote.disponible && remote.stock > 0,
      };
      return merged;
    });

    const prices = validated.map((item) => item.unitPriceCop ?? local.precio);
    return {
      ...local,
      nombre: document.nombre as string,
      edicion: document.edicion as string,
      coleccion:
        typeof document.coleccion === "string" ? document.coleccion : local.coleccion,
      silueta: document.silueta as string,
      descripcion: document.descripcion as string,
      fraseEditorial: document.fraseEditorial as string,
      colores: document.colores as string[],
      precio: Math.min(...prices),
      variantes: validated,
    };
  });
}

export async function loadCatalogue(): Promise<CatalogueResult> {
  const checkedAt = new Date().toISOString();
  if (!isSupabaseConfigured) {
    return { source: "local", products: caps, checkedAt };
  }
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 6000);
  try {
    const response = await fetch(`${env.supabaseUrl.replace(/\/$/, "")}/rest/v1/rpc/capverse_catalogue`, {
      method: "POST",
      headers: {
        apikey: env.supabaseKey,
        "Content-Type": "application/json",
        "x-application-name": "capverse-mobile",
      },
      body: "{}",
      signal: controller.signal,
    });
    if (!response.ok) throw new Error("Catalogue unavailable");
    return { source: "remote", products: parseCatalogue(await response.json()), checkedAt };
  } catch {
    return { source: "fallback", products: caps, checkedAt };
  } finally {
    clearTimeout(timer);
  }
}
