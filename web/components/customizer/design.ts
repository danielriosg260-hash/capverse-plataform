import type { CapPart, CapStudio, CapStudioDesign, StudioView } from "@/types/cap";

export const parts = ["corona", "visera", "boton", "cierre", "costuras"] as const satisfies CapPart[];
export type LabPart = typeof parts[number];
export const partNames: Record<LabPart, string> = { corona: "Corona", visera: "Visera", boton: "Botón superior", cierre: "Cierre", costuras: "Costuras" };
export const partViews: Record<LabPart, StudioView> = { corona: "corona", visera: "visera", boton: "superior", cierre: "cierre", costuras: "corona" };

export const finishes = {
  sarga: { label: "Sarga", roughness: .84, normal: .38 },
  mate: { label: "Mate liso", roughness: .98, normal: .10 },
  satinado: { label: "Satén", roughness: .37, normal: .15 },
} as const;
export type Finish = keyof typeof finishes;
export type Placement = { x: number; y: number; size: number; angle: number };
export const fonts = { sans: "Arial, sans-serif", serif: "Georgia, serif", mono: "monospace" } as const;
export const patches = { estrella: "Estrella", rayo: "Rayo", prisma: "Prisma", corona: "Corona" } as const;
export type Graphics = {
  text?: Placement & { value: string; mode: "iniciales" | "texto"; font: keyof typeof fonts; color: string; align: "left" | "center" | "right" };
  patch?: Placement & { shape: keyof typeof patches; color: string };
  image?: Placement & { src: string };
};
export interface LabDesign extends CapStudioDesign {
  schema: 1;
  id: string;
  productId: string;
  name: string;
  created: string;
  updated: string;
  acabados: Partial<Record<LabPart, Finish>>;
  graphics: Graphics;
  preview?: string;
}

export const placement: Placement = { x: 0, y: 0, size: 1, angle: 0 };
export const palettes = {
  Neutros: ["#17191f", "#313946", "#aab5ba", "#e1dfd4"],
  Cálidos: ["#764940", "#bc5d49", "#c0ad85", "#d69153"],
  Fríos: ["#242a45", "#47728a", "#6f77be", "#38968d"],
  Vibrantes: ["#d7f874", "#ff6262", "#af73ef", "#32c2eb"],
};
export const presets = [
  { name: "Midnight", colors: ["#242a45", "#17191f", "#313946", "#313946", "#aab5ba"], finish: "mate" },
  { name: "Arctic Silver", colors: ["#aab5ba", "#313946", "#e1dfd4", "#313946", "#e1dfd4"], finish: "satinado" },
  { name: "Desert Signal", colors: ["#c0ad85", "#764940", "#d69153", "#764940", "#e1dfd4"], finish: "sarga" },
  { name: "Urban Military", colors: ["#787c4d", "#242a45", "#787c4d", "#17191f", "#c0ad85"], finish: "mate" },
  { name: "Signature Lime", colors: ["#313946", "#17191f", "#d7f874", "#17191f", "#d7f874"], finish: "sarga" },
] as const;

export function makeDesign(productId: string, studio: CapStudio): LabDesign {
  const date = new Date().toISOString();
  return {
    schema: 1, id: crypto.randomUUID(), productId, versionModelo: studio.modelo.version,
    name: "Diseño sin título", created: date, updated: date,
    colores: Object.fromEntries(parts.map((part) => [part, studio.materiales[part]?.inicial ?? "#313946"])),
    acabados: {}, graphics: {},
  };
}
export const isHex = (item: unknown): item is string => typeof item === "string" && /^#[\da-f]{6}$/i.test(item);
export function applyPreset(design: LabDesign, preset: typeof presets[number]): LabDesign {
  return { ...design, colores: Object.fromEntries(parts.map((part, i) => [part, preset.colors[i]])),
    acabados: { ...design.acabados, corona: preset.finish, visera: preset.finish, boton: preset.finish, cierre: preset.finish } };
}
export function surprise(design: LabDesign): LabDesign {
  const options = presets.filter((preset) => preset.colors[0] !== design.colores.corona || preset.colors[1] !== design.colores.visera);
  const next = applyPreset(design, options[Math.floor(Math.random() * options.length)]);
  const accent = presetAccent(next.colores.corona);
  return { ...next, colores: { ...next.colores, boton: accent, costuras: accent } };
}
function presetAccent(crown: string | undefined) {
  const accents = crown === "#242a45" || crown === "#313946" ? ["#d7f874", "#aab5ba", "#32c2eb"] : ["#17191f", "#764940", "#242a45"];
  return accents[Math.floor(Math.random() * accents.length)];
}

export function validDesign(input: unknown, productId: string, version: string): input is LabDesign {
  const record = (obj: unknown): obj is Record<string, unknown> => typeof obj === "object" && obj !== null && !Array.isArray(obj);
  if (!record(input) || input.schema !== 1 || input.productId !== productId || input.versionModelo !== version) return false;
  const keys = ["schema", "id", "productId", "versionModelo", "name", "created", "updated", "colores", "acabados", "graphics", "preview"];
  if (Object.keys(input).some((key) => !keys.includes(key))) return false;
  if (typeof input.id !== "string" || !/^[\da-f-]{36}$/i.test(input.id) || typeof input.name !== "string" || !input.name.trim() || input.name.length > 60) return false;
  if (![input.created, input.updated].every((date) => typeof date === "string" && date.length < 40 && Number.isFinite(Date.parse(date)))) return false;
  const { colores, acabados, graphics } = input;
  if (!record(colores) || !record(acabados) || !record(graphics)) return false;
  const isPart = (key: string) => parts.some((part) => part === key);
  if (!parts.every((part) => isHex(colores[part])) || Object.entries(colores).some(([key, item]) => !isPart(key) || !isHex(item))) return false;
  if (Object.entries(acabados).some(([key, item]) => !isPart(key) || key === "costuras" || typeof item !== "string" || !Object.hasOwn(finishes, item))) return false;
  if (input.preview !== undefined && !rasterData(input.preview, 280_000)) return false;
  const within = (item: unknown, low: number, high: number) => typeof item === "number" && item >= low && item <= high;
  return Object.entries(graphics).every(([key, item]) => {
    if (item === undefined) return ["text", "patch", "image"].includes(key);
    if (!record(item) || !within(item.x, -1, 1) || !within(item.y, -1, 1) || !within(item.size, .55, 1.35) || !within(item.angle, -25, 25)) return false;
    switch (key) {
      case "text": return typeof item.value === "string" && (item.mode === "iniciales" || item.mode === "texto") &&
        item.value.length <= (item.mode === "iniciales" ? 4 : 22) && typeof item.font === "string" && Object.hasOwn(fonts, item.font) &&
        isHex(item.color) && ["left", "center", "right"].some((align) => align === item.align);
      case "patch": return typeof item.shape === "string" && Object.hasOwn(patches, item.shape) && isHex(item.color);
      case "image": return rasterData(item.src, 310_000);
      default: return false;
    }
  });
}
export function rasterData(value: unknown, limit: number): value is string {
  return typeof value === "string" && value.length <= limit && /^data:image\/(png|webp|jpeg);base64,[A-Za-z0-9+/]+={0,2}$/.test(value);
}
