import { caps } from "@/features/catalogue/caps";
import type { Cap, CatalogueSource, ProductVariant } from "@/types/cap";
import { env, isSupabaseConfigured } from "@/lib/env";

export interface CatalogueResult {
  source: CatalogueSource;
  products: Cap[];
  checkedAt: string;
  failure: "unconfigured" | "connection" | "service" | "contract" | null;
}

const record = (value: unknown): value is Record<string, unknown> =>
  Boolean(value) && typeof value === "object" && !Array.isArray(value);

const isText = (value: unknown, max = 4000): value is string =>
  typeof value === "string" && value.length > 0 && value.length <= max;

const isInteger = (value: unknown, min: number): value is number =>
  Number.isSafeInteger(value) && Number(value) >= min && Number(value) <= 2_147_483_647;

const isColor = (value: unknown): value is string =>
  typeof value === "string" && /^#[a-f0-9]{6}$/i.test(value);

const isImagePath = (value: unknown): value is string =>
  typeof value === "string" &&
  /^\/(editorial|products)\/[a-zA-Z0-9/_-]+\.(webp|png|jpg|jpeg)$/.test(value);

const legacyUtf8 = (value: string) =>
  encodeURIComponent(value).replace(/%([0-9A-F]{2})/g, (_match, byte: string) =>
    String.fromCharCode(Number.parseInt(byte, 16)),
  );

const windows1252Characters = [
  "€",
  "\u0081",
  "‚",
  "ƒ",
  "„",
  "…",
  "†",
  "‡",
  "ˆ",
  "‰",
  "Š",
  "‹",
  "Œ",
  "\u008d",
  "Ž",
  "\u008f",
  "\u0090",
  "‘",
  "’",
  "“",
  "”",
  "•",
  "–",
  "—",
  "˜",
  "™",
  "š",
  "›",
  "œ",
  "\u009d",
  "ž",
  "Ÿ",
];

const legacyUtf8Windows1252 = (value: string) =>
  encodeURIComponent(value).replace(/%([0-9A-F]{2})/g, (_match, hex: string) => {
    const byte = Number.parseInt(hex, 16);
    return byte >= 0x80 && byte <= 0x9f
      ? windows1252Characters[byte - 0x80] ?? String.fromCharCode(byte)
      : String.fromCharCode(byte);
  });

const repairMojibake = (value: string) =>
  value
    .replace(/Ã¡/g, "á")
    .replace(/Ã©/g, "é")
    .replace(/Ã­/g, "í")
    .replace(/Ã³/g, "ó")
    .replace(/Ãº/g, "ú")
    .replace(/Ã±/g, "ñ")
    .replace(/Ã¼/g, "ü")
    .replace(/Ãš/g, "Ú")
    .replace(/Ã‘/g, "Ñ")
    .replace(/Ã“/g, "Ó")
    .replace(/Ã‰/g, "É");

function editorialText(remote: string, seed: string): string {
  const knownSeeds = [
    seed,
    seed
      .replace("cualquier conjunto", "cualquier outfit")
      .replace("La máxima expresión de la estética oscura", "El pinnacle de la estética oscura")
      .replace(/^Últimas unidades$/, "Última Unidades"),
  ];
  return knownSeeds.some(
    (text) =>
      remote === text ||
      remote === legacyUtf8(text) ||
      remote === legacyUtf8Windows1252(text),
  )
    ? seed
    : repairMojibake(remote);
}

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
      !document.imagenes.every(isImagePath) ||
      (document.imagenEditorial !== undefined && !isImagePath(document.imagenEditorial)) ||
      (document.coleccion !== undefined && !isText(document.coleccion))
    ) {
      throw new Error("Invalid editorial resources");
    }
    if (!document.imagenes.includes(local.imagenEditorial)) {
      throw new Error("Product image mismatch");
    }

    const validated = local.variantes.map((base) => {
      const matches = variants.filter((variant) => record(variant) && variant.id === base.id);
      if (matches.length !== 1) throw new Error("Variant mismatch");
      const remote = matches[0];
      if (
        !record(remote) ||
        !isText(remote.nombre, 120) ||
        !isColor(remote.hex) ||
        !isImagePath(remote.imagen) ||
        remote.imagen !== base.imagen ||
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
        nombre: editorialText(remote.nombre, base.nombre),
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
      nombre: editorialText(document.nombre as string, local.nombre),
      edicion: editorialText(document.edicion as string, local.edicion),
      coleccion:
        typeof document.coleccion === "string"
          ? editorialText(document.coleccion, local.coleccion ?? "")
          : local.coleccion,
      silueta: editorialText(document.silueta as string, local.silueta),
      descripcion: editorialText(document.descripcion as string, local.descripcion),
      fraseEditorial: editorialText(document.fraseEditorial as string, local.fraseEditorial),
      colores: document.colores as string[],
      precio: Math.min(...prices),
      variantes: validated,
    };
  });
}

export async function loadCatalogue(): Promise<CatalogueResult> {
  const checkedAt = new Date().toISOString();
  if (!isSupabaseConfigured) {
    return { source: "local", products: caps, checkedAt, failure: "unconfigured" };
  }
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 6000);
  let response: Response;
  try {
    response = await fetch(`${env.supabaseUrl.replace(/\/$/, "")}/rest/v1/rpc/capverse_catalogue`, {
      method: "POST",
      headers: {
        apikey: env.supabaseKey,
        "Content-Type": "application/json",
        "x-application-name": "capverse-mobile",
      },
      body: "{}",
      signal: controller.signal,
    });
  } catch {
    return { source: "fallback", products: caps, checkedAt, failure: "connection" };
  } finally {
    clearTimeout(timer);
  }

  if (!response.ok) {
    return { source: "fallback", products: caps, checkedAt, failure: "service" };
  }

  try {
    return {
      source: "remote",
      products: parseCatalogue(await response.json()),
      checkedAt,
      failure: null,
    };
  } catch {
    return { source: "fallback", products: caps, checkedAt, failure: "contract" };
  }
}
