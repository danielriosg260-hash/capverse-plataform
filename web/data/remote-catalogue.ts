import { caps } from "./caps";
import type { Cap, ProductVariant } from "@/types/cap";

export type Catalogue = { source: "remote" | "local" | "fallback"; products: Cap[] };
const record = (value: unknown): value is Record<string, unknown> => Boolean(value) && typeof value === "object" && !Array.isArray(value);
const image = (value: unknown): value is string => typeof value === "string" && /^\/(editorial|products)\/[a-zA-Z0-9/_-]+\.(webp|png|jpg|jpeg)$/.test(value);
const integer = (value: unknown, min: number): value is number => Number.isSafeInteger(value) && Number(value) >= min && Number(value) <= 2147483647;
const legacyEncoding = new TextDecoder("windows-1252");
const utf8 = new TextEncoder();

function editorialText(remote: string, seed?: string) {
  if (!seed || remote === seed) return remote;
  const original = seed.replace("cualquier conjunto", "cualquier outfit")
    .replace("La máxima expresión de la estética oscura", "El pinnacle de la estética oscura")
    .replace(/^Últimas unidades$/, "Última Unidades");
  return [seed, original].some((text) => {
    const bytes = utf8.encode(text);
    return remote === text || remote === legacyEncoding.decode(bytes) || remote === String.fromCharCode(...bytes);
  }) ? seed : remote;
}

export function parseCatalogue(input: unknown): Cap[] {
  if (!Array.isArray(input) || input.length !== caps.length) throw Error("Incomplete catalogue");
  const ids = new Set<string>();
  return caps.map(local => {
    const rows = input.filter(row => record(row) && row.product_id === local.id);
    if (rows.length !== 1) throw Error("Duplicate or missing product");
    const { document: doc, variants } = rows[0];
    if (!record(doc) || doc.id !== local.id || doc.slug !== local.slug || !Array.isArray(variants)
      || variants.length !== local.variantes?.length) throw Error("Invalid product contract");
    for (const key of ["nombre", "edicion", "silueta", "descripcion", "fraseEditorial"]) {
      if (typeof doc[key] !== "string" || !doc[key].length || doc[key].length > 4000) throw Error("Invalid editorial text");
    }
    if (!Array.isArray(doc.colores) || !doc.colores.length || !doc.colores.every(c => typeof c === "string" && /^#[a-f0-9]{6}$/i.test(c))
      || !Array.isArray(doc.imagenes) || !doc.imagenes.length || !doc.imagenes.every(image)
      || (doc.imagenEditorial !== undefined && !image(doc.imagenEditorial))
      || (doc.coleccion !== undefined && typeof doc.coleccion !== "string")) throw Error("Invalid editorial resources");
    const validated = (local.variantes ?? []).map(base => {
      const matches = variants.filter(v => record(v) && v.id === base.id);
      if (matches.length !== 1) throw Error("Variant mismatch");
      const v = matches[0];
      if (!record(v) || !image(v.imagen) || typeof v.nombre !== "string" || typeof v.hex !== "string" || !/^#[a-f0-9]{6}$/i.test(v.hex)
        || typeof v.disponible !== "boolean" || !integer(v.unitPriceCop, 1) || !integer(v.stock, 0)) throw Error("Invalid inventory contract");
      if (ids.has(base.id)) throw Error("Duplicate SKU");
      ids.add(base.id);
      return { ...base, nombre: editorialText(v.nombre, base.nombre), hex: v.hex, imagen: v.imagen, disponible: v.disponible && v.stock > 0,
        unitPriceCop: v.unitPriceCop, stock: v.stock } satisfies ProductVariant;
    });
    // Remote editorial content; trusted model/camera contract stays with the reviewed web build.
    return { ...local, nombre: editorialText(doc.nombre as string, local.nombre), edicion: editorialText(doc.edicion as string, local.edicion),
      coleccion: typeof doc.coleccion === "string" ? editorialText(doc.coleccion, local.coleccion) : undefined,
      silueta: editorialText(doc.silueta as string, local.silueta), descripcion: editorialText(doc.descripcion as string, local.descripcion),
      fraseEditorial: editorialText(doc.fraseEditorial as string, local.fraseEditorial),
      colores: doc.colores as string[], imagenes: doc.imagenes as string[], imagenEditorial: doc.imagenEditorial as string | undefined,
      precio: Math.min(...validated.map(v => v.unitPriceCop)), moneda: "COP", variantes: validated };
  });
}

export async function loadCatalogue(): Promise<Catalogue> {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  if (!url || !key) return { source: "local", products: caps };
  try {
    const response = await fetch(url + "/rest/v1/rpc/capverse_catalogue", {
      method: "POST", headers: { apikey: key, "Content-Type": "application/json" }, body: "{}",
      cache: "no-store", signal: AbortSignal.timeout(6000),
    });
    if (!response.ok) throw Error("Catalogue unavailable");
    return { source: "remote", products: parseCatalogue(await response.json()) };
  } catch { return { source: "fallback", products: caps }; }
}
