import urban001 from "../../../assets/images/urban-001.webp";
import urban002 from "../../../assets/images/urban-002.webp";
import urban003 from "../../../assets/images/urban-003.webp";
import urban004 from "../../../assets/images/urban-004.webp";
import urban005 from "../../../assets/images/urban-005.webp";
import urban006 from "../../../assets/images/urban-006.webp";
import urban001Carbon from "../../../assets/images/urban-cap-classic-1a1a1a.png";
import urban001Pizarra from "../../../assets/images/urban-cap-classic-2a2a2a.png";
import urban002Carbon from "../../../assets/images/luxury-mesh-pro-151515.png";
import urban002Grafito from "../../../assets/images/luxury-mesh-pro-252525.png";
import urban003Ahumado from "../../../assets/images/midnight-shadow-0f0f0f.png";
import urban003Carbon from "../../../assets/images/midnight-shadow-1a1a1a.png";
import urban004Plata from "../../../assets/images/gold-label-premium-a0a0a0.png";
import urban004PlataClara from "../../../assets/images/gold-label-premium-d0d0d0.png";
import urban005Carbon from "../../../assets/images/street-weaver-151515.png";
import urban005Grafito from "../../../assets/images/street-weaver-202020.png";
import urban006Onix from "../../../assets/images/obsidian-elite-080808.png";
import urban006Mineral from "../../../assets/images/obsidian-elite-101010.png";
import type { Cap, ProductVariant } from "@/types/cap";

const productRefs: Record<string, { id: string; slug: string }> = {
  urban: { id: "urban-001", slug: "urban-cap-classic" },
  luxury: { id: "urban-002", slug: "luxury-mesh-pro" },
  midnight: { id: "urban-003", slug: "midnight-shadow" },
  gold: { id: "urban-004", slug: "gold-label-premium" },
  street: { id: "urban-005", slug: "street-weaver" },
  obsidian: { id: "urban-006", slug: "obsidian-elite" },
};

const variant = (
  id: string,
  nombre: string,
  hex: string,
  image: number,
  options: Partial<ProductVariant> = {},
): ProductVariant => {
  const product = productRefs[id.split("-")[0] ?? ""];
  const provisional = options.estado === "provisional";
  const imagen = !product
    ? ""
    : provisional
      ? `/editorial/variants/${product.slug}-${hex.slice(1).toLowerCase()}.png`
      : `/editorial/coverflow/${product.id}.webp`;
  return {
    id,
    nombre,
    hex,
    imagen,
    localImage: image,
    disponible: true,
    estado: "definitiva",
    ...options,
  };
};

export const caps: Cap[] = [
  {
    id: "urban-001",
    slug: "urban-cap-classic",
    nombre: "Urban Cap Classic",
    edicion: "Edición Limitada Otoño/Invierno",
    precio: 30000,
    moneda: "COP",
    colores: ["#0A0A0A", "#1A1A1A", "#2A2A2A"],
    silueta: "Corona media, visera curva",
    descripcion:
      "La pieza fundamental de la colección urbana. Algodón premium, interior de malla transpirable y una silueta minimalista que se adapta a todo.",
    fraseEditorial: "La ciudad es tu pasarela",
    imagenes: ["/editorial/coverflow/urban-001.webp"],
    imagenEditorial: "/editorial/coverflow/urban-001.webp",
    localImage: urban001,
    variantes: [
      variant("urban-noir", "Negro tinta", "#0A0A0A", urban001),
      variant("urban-carbon", "Carbón", "#1A1A1A", urban001Carbon, { estado: "provisional" }),
      variant("urban-pizarra", "Gris pizarra", "#2A2A2A", urban001Pizarra, { estado: "provisional" }),
    ],
  },
  {
    id: "urban-002",
    slug: "luxury-mesh-pro",
    nombre: "Luxury Mesh Pro",
    edicion: "Colección Exclusiva",
    coleccion: "Colección Exclusiva",
    precio: 45000,
    moneda: "COP",
    colores: ["#050505", "#151515", "#252525"],
    silueta: "Corona alta, visera plana",
    descripcion:
      "Malla de lujo con paneles de cuero genuino. La combinación de texturas crea un efecto visual único bajo cualquier luz. Ajuste trasero con hebilla de latón pulido.",
    fraseEditorial: "Calidad que se respira",
    imagenes: ["/editorial/coverflow/urban-002.webp"],
    imagenEditorial: "/editorial/coverflow/urban-002.webp",
    localImage: urban002,
    variantes: [
      variant("luxury-profond", "Negro profundo", "#050505", urban002),
      variant("luxury-carbon", "Carbón oscuro", "#151515", urban002Carbon, { estado: "provisional" }),
      variant("luxury-grafito", "Grafito", "#252525", urban002Grafito, { estado: "provisional" }),
    ],
  },
  {
    id: "urban-003",
    slug: "midnight-shadow",
    nombre: "Midnight Shadow",
    edicion: "Número 001",
    precio: 55000,
    moneda: "COP",
    colores: ["#050505", "#0F0F0F", "#1A1A1A"],
    silueta: "Corona baja, visera corta",
    descripcion:
      "Diseño nocturno con paneles superpuestos que crean profundidades visuales. La paleta monocromática transforma cualquier conjunto en una declaración de estilo.",
    fraseEditorial: "Sombras que hablan",
    imagenes: ["/editorial/coverflow/urban-003.webp"],
    imagenEditorial: "/editorial/coverflow/urban-003.webp",
    localImage: urban003,
    variantes: [
      variant("midnight-profond", "Negro profundo", "#050505", urban003),
      variant("midnight-ahumado", "Negro ahumado", "#0F0F0F", urban003Ahumado, { estado: "provisional" }),
      variant("midnight-carbon", "Carbón", "#1A1A1A", urban003Carbon, { estado: "provisional" }),
    ],
  },
  {
    id: "urban-004",
    slug: "gold-label-premium",
    nombre: "Gold Label Premium",
    edicion: "Edición Numerada",
    precio: 85000,
    moneda: "COP",
    colores: ["#050505", "#A0A0A0", "#D0D0D0"],
    silueta: "Corona estructurada, visera ancha",
    descripcion:
      "Edición numerada limitada a 50 piezas. Etiqueta dorada interior grabada a mano y acentos plateados para coleccionistas que exigen lo máximo.",
    fraseEditorial: "Exclusividad numerada",
    imagenes: ["/editorial/coverflow/urban-004.webp"],
    imagenEditorial: "/editorial/coverflow/urban-004.webp",
    localImage: urban004,
    variantes: [
      variant("gold-profond", "Negro profundo", "#050505", urban004),
      variant("gold-plata", "Plata", "#A0A0A0", urban004Plata, { estado: "provisional" }),
      variant("gold-plata-clara", "Plata clara", "#D0D0D0", urban004PlataClara, { estado: "provisional" }),
    ],
  },
  {
    id: "urban-005",
    slug: "street-weaver",
    nombre: "Street Weaver",
    edicion: "Colección Primavera/Verano",
    coleccion: "Colección Primavera/Verano",
    precio: 65000,
    moneda: "COP",
    colores: ["#0A0A0A", "#151515", "#202020"],
    silueta: "Corona media, visera curva suave",
    descripcion:
      "Tejido urbano con patrón entrelazado que juega con la luz y la sombra. Liviano, resistente y diseñado para mantener su forma con el mínimo mantenimiento.",
    fraseEditorial: "Tejiendo calles",
    imagenes: ["/editorial/coverflow/urban-005.webp"],
    imagenEditorial: "/editorial/coverflow/urban-005.webp",
    localImage: urban005,
    variantes: [
      variant("street-tinta", "Negro tinta", "#0A0A0A", urban005),
      variant("street-carbon", "Carbón oscuro", "#151515", urban005Carbon, { estado: "provisional" }),
      variant("street-grafito", "Grafito oscuro", "#202020", urban005Grafito, { estado: "provisional" }),
    ],
  },
  {
    id: "urban-006",
    slug: "obsidian-elite",
    nombre: "Obsidian Elite",
    edicion: "Últimas unidades",
    precio: 110000,
    moneda: "COP",
    colores: ["#050505", "#080808", "#101010"],
    silueta: "Corona alta, visera con curvas pronunciadas",
    descripcion:
      "La máxima expresión de la estética oscura. Construcción monocolor, textura de terciopelo interior y cada detalle optimizado para reflejar la luz con sutileza.",
    fraseEditorial: "El negro es el nuevo lujo",
    imagenes: ["/editorial/coverflow/urban-006.webp"],
    imagenEditorial: "/editorial/coverflow/urban-006.webp",
    localImage: urban006,
    variantes: [
      variant("obsidian-profond", "Negro profundo", "#050505", urban006),
      variant("obsidian-onix", "Negro ónix", "#080808", urban006Onix, { estado: "provisional" }),
      variant("obsidian-mineral", "Negro mineral", "#101010", urban006Mineral, { estado: "provisional" }),
    ],
  },
];

export const crown = (cap: Cap) => cap.silueta.split(",")[0] ?? cap.silueta;
export const lowestPrice = (cap: Cap) =>
  Math.min(...cap.variantes.map((item) => item.unitPriceCop ?? cap.precio));
export const findCap = (slug: string) => caps.find((cap) => cap.slug === slug);
export const findVariant = (sku: string) => {
  for (const cap of caps) {
    const match = cap.variantes.find((item) => item.id === sku);
    if (match) return { cap, variant: match };
  }
  return undefined;
};
export const productBySku = (sku: string) => findVariant(sku)?.cap;

export const collections = [...new Set(caps.flatMap((cap) => (cap.coleccion ? [cap.coleccion] : [])))];
export const crowns = [...new Set(caps.map(crown))];
export const editionFilters = [...new Set(caps.map((cap) => cap.edicion))];
