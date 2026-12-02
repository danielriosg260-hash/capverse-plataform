import { caps } from "./caps";
import type { Cap } from "@/types/cap";

export type CatalogQuery = Record<string, string | string[] | undefined>;
export const sorts = {
  destacados: "Destacados",
  "nombre-asc": "Nombre A–Z",
  "nombre-desc": "Nombre Z–A",
  "valor-asc": "Valor de menor a mayor",
  "valor-desc": "Valor de mayor a menor",
} as const;

const colorNames: Record<string, string> = {
  "#050505": "Negro profundo", "#080808": "Negro ónix", "#0A0A0A": "Negro tinta",
  "#0F0F0F": "Negro ahumado", "#101010": "Negro mineral", "#151515": "Carbón oscuro",
  "#1A1A1A": "Carbón", "#202020": "Grafito oscuro", "#252525": "Grafito",
  "#2A2A2A": "Gris pizarra", "#A0A0A0": "Plata", "#D0D0D0": "Plata clara",
};

export const colorName = (value: string) => colorNames[value] ?? value;
export const productPath = (cap: Cap) => "/producto/" + cap.slug;
export const productImage = (cap: Cap) => cap.imagenEditorial ?? cap.imagenes[0];
export const copFormatter = new Intl.NumberFormat("es-CO", {
  style: "currency",
  currency: "COP",
  currencyDisplay: "code",
  maximumFractionDigits: 0,
  minimumFractionDigits: 0,
});
export const formatPrice = (value: number) => copFormatter.format(value);
export const referenceValue = (cap: Cap) => formatPrice(cap.precio);
const crown = (cap: Cap) => cap.silueta.split(",")[0];
const unique = (items: string[]) => [...new Set(items)].sort((a, b) => a.localeCompare(b, "es"));

export const collections = unique(caps.flatMap((cap) => cap.coleccion ? [cap.coleccion] : []));
export const facets = [
  { key: "silueta", label: "Silueta", options: unique(caps.map(crown)), values: (cap: Cap) => [crown(cap)] },
  { key: "coleccion", label: "Colección", options: collections, values: (cap: Cap) => cap.coleccion ? [cap.coleccion] : [] },
  { key: "edicion", label: "Edición", options: unique(caps.map((cap) => cap.edicion)), values: (cap: Cap) => [cap.edicion] },
  { key: "color", label: "Color", options: unique(caps.flatMap((cap) => cap.colores)), values: (cap: Cap) => cap.colores },
] as const;

const normalize = (value: string) => value.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLocaleLowerCase("es");
const first = (value: CatalogQuery[string]) => Array.isArray(value) ? value[0] ?? "" : value ?? "";

export function readCatalogQuery(query: CatalogQuery, products: Cap[] = caps) {
  const q = first(query.q).trim().slice(0, 120);
  const order = first(query.orden);
  const sort = Object.hasOwn(sorts, order) ? order as keyof typeof sorts : "destacados";
  const view = first(query.vista) === "cuadricula" ? "cuadricula" : "editorial";
  const selected = new Map(facets.map(({ key, options }) => {
    const values = [query[key]].flat().filter((value): value is string => typeof value === "string" && options.includes(value));
    return [key, [...new Set(values)]];
  }));

  const words = normalize(q).split(/\s+/).filter(Boolean);
  const results = products.filter((cap) => {
    const text = normalize([
      cap.nombre, cap.descripcion, cap.silueta, cap.edicion, cap.coleccion,
      ...cap.colores, ...cap.colores.map(colorName),
    ].join(" "));
    return words.every((word) => text.includes(word)) && facets.every(({ key, values }) => {
      const filters = selected.get(key) ?? [];
      return !filters.length || filters.some((value) => values(cap).includes(value));
    });
  });

  if (sort === "nombre-asc") results.sort((a, b) => a.nombre.localeCompare(b.nombre, "es"));
  if (sort === "nombre-desc") results.sort((a, b) => b.nombre.localeCompare(a.nombre, "es"));
  if (sort === "valor-asc") results.sort((a, b) => a.precio - b.precio);
  if (sort === "valor-desc") results.sort((a, b) => b.precio - a.precio);

  const params = new URLSearchParams();
  if (q) params.set("q", q);
  if (sort !== "destacados") params.set("orden", sort);
  if (view !== "editorial") params.set("vista", view);
  for (const [key, values] of selected) for (const value of values) params.append(key, value);
  return { q, sort, view, selected, results, params };
}

export const catalogPath = (params: URLSearchParams) => params.size ? "/catalogo?" + params.toString() : "/catalogo";

export function relatedProducts(cap: Cap) {
  return caps.filter((candidate) => candidate.id !== cap.id).map((candidate) => ({
    candidate,
    score: (candidate.coleccion && candidate.coleccion === cap.coleccion ? 4 : 0)
      + (crown(candidate) === crown(cap) ? 3 : 0)
      + candidate.colores.filter((color) => cap.colores.includes(color)).length,
  })).sort((a, b) => b.score - a.score).slice(0, 3).map(({ candidate }) => candidate);
}
