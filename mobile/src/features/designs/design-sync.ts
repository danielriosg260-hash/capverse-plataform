import type { DesignFinish, SavedDesign } from "@/types/design";
import type { SupabaseClient } from "@supabase/supabase-js";

const parts = ["corona", "visera", "boton", "cierre", "costuras"] as const;
const uuidPattern = /^[\da-f]{8}-[\da-f]{4}-[\da-f]{4}-[\da-f]{4}-[\da-f]{12}$/i;
const hexPattern = /^#[\da-f]{6}$/i;
const allowedDocumentKeys = [
  "schema",
  "id",
  "productId",
  "versionModelo",
  "name",
  "created",
  "updated",
  "colores",
  "acabados",
  "graphics",
];

export interface DesignSyncContext {
  productId: string;
  modelVersion: string;
  capSlug: string;
  capName: string;
  defaultEmbroideryColor: string;
  finishes: readonly DesignFinish[];
}

export interface WebDesignDocument {
  schema: 1;
  id: string;
  productId: string;
  versionModelo: string;
  name: string;
  created: string;
  updated: string;
  colores: Record<(typeof parts)[number], string>;
  acabados: Record<string, string>;
  graphics: {
    text?: {
      x: number;
      y: number;
      size: number;
      angle: number;
      value: string;
      mode: "texto";
      font: "sans";
      color: string;
      align: "center";
    };
  };
}

export interface RemoteDesignRow {
  document: unknown;
  revision: number;
}

export type Conversion<T> =
  | { compatible: true; value: T }
  | { compatible: false; reason: string };

export interface DesignSyncMetadata {
  remoteId: string;
  remoteRevision: number;
  remoteUpdatedAt?: string;
  designName?: string;
}

export interface BackupPlan {
  uploads: {
    localId: string;
    remoteId: string;
    document: WebDesignDocument;
    expectedRevision: number;
  }[];
  adopted: { localId: string; metadata: DesignSyncMetadata }[];
  incompatible: { localId: string; reason: string }[];
  conflicts: { localId: string; reason: string }[];
}

export interface RestorePlan {
  designs: SavedDesign[];
  incompatible: number;
  unchanged: number;
  localNewer: number;
  conflicts: string[];
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value);
}

function validDate(value: unknown): value is string {
  return typeof value === "string" && value.length < 40 && Number.isFinite(Date.parse(value));
}

function isHex(value: unknown): value is string {
  return typeof value === "string" && hexPattern.test(value);
}

export function isWebDesignId(value: unknown): value is string {
  return typeof value === "string" && uuidPattern.test(value);
}

export function createRemoteDesignId(random: () => number = Math.random): string {
  return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, (token) => {
    const nibble = Math.floor(random() * 16) & 0xf;
    return (token === "x" ? nibble : (nibble & 0x3) | 0x8).toString(16);
  });
}

export function stableDesignDocument(value: unknown): string {
  if (Array.isArray(value)) return `[${value.map(stableDesignDocument).join(",")}]`;
  if (isRecord(value)) {
    return `{${Object.keys(value)
      .filter((key) => value[key] !== undefined)
      .sort((left, right) => left.localeCompare(right))
      .map((key) => `${JSON.stringify(key)}:${stableDesignDocument(value[key])}`)
      .join(",")}}`;
  }
  return JSON.stringify(value) ?? "null";
}

export function toWebDesign(
  local: SavedDesign,
  remoteId: string,
  context: DesignSyncContext,
): Conversion<WebDesignDocument> {
  if (!isWebDesignId(remoteId)) return { compatible: false, reason: "ID remoto no válido" };
  if (
    context.productId !== "urban-001" ||
    context.modelVersion !== "urban-pilot-v1" ||
    local.capSlug !== context.capSlug
  ) {
    return { compatible: false, reason: "La silueta no está admitida por el contrato remoto actual" };
  }
  if (local.patch) {
    return { compatible: false, reason: "El parche CV móvil no tiene una representación equivalente en Web" };
  }
  const finish = context.finishes.find(
    (item) => item.id === local.finishId && item.hex.toLowerCase() === local.finishHex.toLowerCase(),
  );
  if (!finish || !isHex(local.finishHex)) {
    return { compatible: false, reason: "El acabado o color no coincide con una opción móvil válida" };
  }
  if (
    !isHex(local.embroideryColor) ||
    local.embroidery.length > 12 ||
    local.embroidery !== local.embroidery.trim() ||
    /[\r\n]/.test(local.embroidery)
  ) {
    return { compatible: false, reason: "El bordado excede el formato móvil compatible" };
  }
  if (!local.embroidery && local.embroideryColor.toLowerCase() !== context.defaultEmbroideryColor.toLowerCase()) {
    return { compatible: false, reason: "El color de hilo sin bordado no se puede representar en Web" };
  }
  const name = local.designName?.trim() || local.capName.trim();
  if (!name || name.length > 60 || !validDate(local.createdAt) || !validDate(local.updatedAt)) {
    return { compatible: false, reason: "Nombre o fechas incompatibles" };
  }

  const colors = Object.fromEntries(parts.map((part) => [part, local.finishHex])) as WebDesignDocument["colores"];
  const graphics: WebDesignDocument["graphics"] = local.embroidery
    ? {
        text: {
          x: 0,
          y: 0,
          size: 1,
          angle: 0,
          value: local.embroidery,
          mode: "texto",
          font: "sans",
          color: local.embroideryColor,
          align: "center",
        },
      }
    : {};

  return {
    compatible: true,
    value: {
      schema: 1,
      id: remoteId,
      productId: context.productId,
      versionModelo: context.modelVersion,
      name,
      created: local.createdAt,
      updated: local.updatedAt,
      colores: colors,
      acabados: {},
      graphics,
    },
  };
}

export function fromWebDesign(
  value: unknown,
  revision: number,
  context: DesignSyncContext,
): Conversion<SavedDesign> {
  if (!isRecord(value)) return { compatible: false, reason: "Documento remoto inválido" };
  if (Object.keys(value).some((key) => !allowedDocumentKeys.includes(key)) || Object.keys(value).length !== allowedDocumentKeys.length) {
    return { compatible: false, reason: "El documento incluye propiedades no disponibles en Mobile" };
  }
  if (
    value.schema !== 1 ||
    value.productId !== context.productId ||
    value.versionModelo !== context.modelVersion ||
    !isWebDesignId(value.id) ||
    typeof value.name !== "string" ||
    !value.name.trim() ||
    value.name.length > 60 ||
    !validDate(value.created) ||
    !validDate(value.updated) ||
    !Number.isSafeInteger(revision) ||
    revision < 1
  ) {
    return { compatible: false, reason: "Versión, identidad o fechas incompatibles" };
  }
  if (!isRecord(value.colores) || !isRecord(value.acabados) || !isRecord(value.graphics)) {
    return { compatible: false, reason: "Faltan colores, acabados o gráficos válidos" };
  }
  const remoteColors = value.colores;
  const remoteFinishes = value.acabados;
  const remoteGraphics = value.graphics;
  if (
    Object.keys(remoteColors).length !== parts.length ||
    !parts.every((part) => isHex(remoteColors[part])) ||
    Object.keys(remoteColors).some((part) => !parts.includes(part as (typeof parts)[number]))
  ) {
    return { compatible: false, reason: "Mobile solo puede representar un color uniforme en las cinco piezas" };
  }
  const [firstColor, ...otherColors] = parts.map((part) => (remoteColors as Record<string, string>)[part]!.toLowerCase());
  if (otherColors.some((color) => color !== firstColor)) {
    return { compatible: false, reason: "Los colores por pieza no se pueden reducir sin pérdida" };
  }
  if (Object.keys(remoteFinishes).length > 0) {
    return { compatible: false, reason: "Los materiales por pieza no están disponibles en el modelo móvil" };
  }
  if (Object.keys(remoteGraphics).some((key) => key !== "text")) {
    return { compatible: false, reason: "El parche o la imagen remota no tienen una representación móvil equivalente" };
  }

  let embroidery = "";
  let embroideryColor = context.defaultEmbroideryColor;
  if ("text" in remoteGraphics) {
    const text = remoteGraphics.text;
    if (
      !isRecord(text) ||
      Object.keys(text).length !== 9 ||
      Object.keys(text).some((key) => !["x", "y", "size", "angle", "value", "mode", "font", "color", "align"].includes(key)) ||
      typeof text.value !== "string" ||
      text.value.length > 12 ||
      text.value !== text.value.trim() ||
      /[\r\n]/.test(text.value) ||
      text.mode !== "texto" ||
      text.font !== "sans" ||
      text.align !== "center" ||
      !isHex(text.color) ||
      text.x !== 0 ||
      text.y !== 0 ||
      text.size !== 1 ||
      text.angle !== 0
    ) {
      return { compatible: false, reason: "El bordado remoto usa texto o ubicación no compatibles" };
    }
    embroidery = text.value;
    embroideryColor = text.color;
  }

  const finish = context.finishes.find((item) => item.hex.toLowerCase() === firstColor);
  if (!finish) return { compatible: false, reason: "El color remoto no existe en la paleta móvil" };

  return {
    compatible: true,
    value: {
      id: value.id,
      capSlug: context.capSlug,
      capName: context.capName,
      finishId: finish.id,
      finishName: finish.name,
      finishHex: finish.hex,
      embroidery,
      embroideryColor,
      patch: false,
      createdAt: value.created,
      updatedAt: value.updated,
      designName: value.name,
      remoteId: value.id,
      remoteRevision: revision,
      remoteUpdatedAt: value.updated,
    },
  };
}

export async function fetchRemoteDesigns(
  client: SupabaseClient,
  owner: string,
): Promise<RemoteDesignRow[]> {
  if (!owner) throw new Error("Design owner is required");
  const { data, error } = await client
    .from("capverse_designs")
    .select("document, revision")
    .eq("owner", owner);
  if (error) throw error;
  if (!Array.isArray(data)) throw new Error("Invalid remote design list");

  return data.map((row: unknown) => {
    if (!isRecord(row) || !("document" in row) || !Number.isSafeInteger(row.revision) || Number(row.revision) < 1) {
      throw new Error("Invalid remote design row");
    }
    return { document: row.document, revision: Number(row.revision) };
  });
}

export async function saveVersionedDesign(
  client: SupabaseClient,
  document: WebDesignDocument,
  expectedRevision: number,
): Promise<number> {
  if (!Number.isSafeInteger(expectedRevision) || expectedRevision < 0) {
    throw new Error("Invalid expected revision");
  }
  const { data, error } = await client.rpc("capverse_save_design_versioned", {
    design: document,
    expected_revision: expectedRevision,
  });
  if (error) throw error;
  const revision = Number(data);
  if (!Number.isSafeInteger(revision) || revision < 1) {
    throw new Error("Invalid design revision response");
  }
  return revision;
}

export function planDesignBackup(
  localDesigns: readonly SavedDesign[],
  remoteRows: readonly RemoteDesignRow[],
  context: DesignSyncContext,
  createId: () => string = createRemoteDesignId,
): BackupPlan {
  const byRemoteId = new Map<string, RemoteDesignRow>();
  for (const row of remoteRows) {
    if (isRecord(row.document) && typeof row.document.id === "string") {
      byRemoteId.set(row.document.id, row);
    }
  }

  const plan: BackupPlan = { uploads: [], adopted: [], incompatible: [], conflicts: [] };
  for (const local of localDesigns) {
    const remoteId = isWebDesignId(local.remoteId)
      ? local.remoteId
      : isWebDesignId(local.id)
        ? local.id
        : createId();
    const converted = toWebDesign(local, remoteId, context);
    if (!converted.compatible) {
      plan.incompatible.push({ localId: local.id, reason: converted.reason });
      continue;
    }

    const remote = byRemoteId.get(remoteId);
    if (!remote) {
      if ((local.remoteRevision ?? 0) > 0) {
        plan.conflicts.push({ localId: local.id, reason: "La copia remota vinculada ya no existe" });
      } else {
        plan.uploads.push({ localId: local.id, remoteId, document: converted.value, expectedRevision: 0 });
      }
      continue;
    }

    const remoteDesign = fromWebDesign(remote.document, remote.revision, context);
    if (!remoteDesign.compatible) {
      plan.conflicts.push({ localId: local.id, reason: "La copia remota contiene propiedades incompatibles" });
      continue;
    }
    const canonicalRemote = toWebDesign(remoteDesign.value, remoteId, context);
    if (
      !canonicalRemote.compatible ||
      stableDesignDocument(converted.value) !== stableDesignDocument(canonicalRemote.value)
    ) {
      if (!canonicalRemote.compatible) {
        plan.conflicts.push({ localId: local.id, reason: "La copia remota no puede representarse sin pérdida" });
        continue;
      }
    } else {
      plan.adopted.push({
        localId: local.id,
        metadata: {
          remoteId,
          remoteRevision: remote.revision,
          remoteUpdatedAt: remoteDesign.value.updatedAt,
          designName: remoteDesign.value.designName,
        },
      });
      continue;
    }

    const knownRevision = local.remoteRevision ?? 0;
    if (knownRevision === 0) {
      plan.conflicts.push({ localId: local.id, reason: "Ya existe una copia remota distinta sin vínculo local" });
    } else if (remote.revision < knownRevision) {
      plan.conflicts.push({ localId: local.id, reason: "La revisión remota es anterior al último respaldo conocido" });
    } else if (remote.revision > knownRevision) {
      const localChanged = !local.remoteUpdatedAt || Date.parse(local.updatedAt) > Date.parse(local.remoteUpdatedAt);
      plan.conflicts.push({
        localId: local.id,
        reason: localChanged ? "El diseño cambió local y remotamente" : "La copia remota es más reciente; recupérala antes de respaldar",
      });
    } else if (Date.parse(converted.value.updated) > Date.parse(remoteDesign.value.updatedAt)) {
      plan.uploads.push({
        localId: local.id,
        remoteId,
        document: converted.value,
        expectedRevision: remote.revision,
      });
    } else {
      plan.conflicts.push({ localId: local.id, reason: "Cambios con la misma fecha requieren resolución manual" });
    }
  }
  return plan;
}

export function planDesignRestore(
  localDesigns: readonly SavedDesign[],
  remoteRows: readonly RemoteDesignRow[],
  context: DesignSyncContext,
): RestorePlan {
  const plan: RestorePlan = { designs: [], incompatible: 0, unchanged: 0, localNewer: 0, conflicts: [] };
  const seenRemoteIds = new Set<string>();

  for (const row of remoteRows) {
    const converted = fromWebDesign(row.document, row.revision, context);
    if (!converted.compatible) {
      plan.incompatible += 1;
      continue;
    }
    const remote = converted.value;
    if (seenRemoteIds.has(remote.remoteId!)) {
      plan.conflicts.push(remote.designName ?? remote.capName);
      continue;
    }
    seenRemoteIds.add(remote.remoteId!);

    const matches = localDesigns.filter(
      (design) => design.remoteId === remote.remoteId || design.id === remote.remoteId,
    );
    if (matches.length > 1) {
      plan.conflicts.push(remote.designName ?? remote.capName);
      continue;
    }
    const local = matches[0];
    if (!local) {
      plan.designs.push(remote);
      continue;
    }

    const localDocument = toWebDesign(local, remote.remoteId!, context);
    const canonicalRemote = toWebDesign(remote, remote.remoteId!, context);
    if (!localDocument.compatible || !canonicalRemote.compatible) {
      plan.conflicts.push(remote.designName ?? remote.capName);
      continue;
    }
    if (stableDesignDocument(localDocument.value) === stableDesignDocument(canonicalRemote.value)) {
      plan.designs.push({ ...remote, id: local.id });
      plan.unchanged += 1;
      continue;
    }

    const knownRevision = local.remoteRevision ?? 0;
    if (knownRevision === 0 || row.revision < knownRevision) {
      plan.conflicts.push(remote.designName ?? remote.capName);
    } else if (row.revision === knownRevision) {
      if (Date.parse(local.updatedAt) > Date.parse(remote.updatedAt)) {
        plan.localNewer += 1;
      } else {
        plan.conflicts.push(remote.designName ?? remote.capName);
      }
    } else if (
      !local.remoteUpdatedAt ||
      Date.parse(local.updatedAt) > Date.parse(local.remoteUpdatedAt)
    ) {
      plan.conflicts.push(remote.designName ?? remote.capName);
    } else {
      plan.designs.push({ ...remote, id: local.id });
    }
  }
  return plan;
}

export function mergeRestoredDesigns(
  localDesigns: readonly SavedDesign[],
  incoming: readonly SavedDesign[],
  limit: number,
): SavedDesign[] | null {
  const merged = [...localDesigns];
  for (const remote of incoming) {
    const index = merged.findIndex(
      (local) => local.remoteId === remote.remoteId || local.id === remote.remoteId,
    );
    if (index >= 0) {
      merged[index] = { ...remote, id: merged[index]!.id };
    } else {
      merged.push(remote);
    }
  }
  if (merged.length > limit) return null;
  return merged.sort((left, right) => right.updatedAt.localeCompare(left.updatedAt));
}

export function canApplyDesignSync(
  owner: string,
  sessionReady: boolean,
  currentUserId: string | null,
): boolean {
  return Boolean(owner) && sessionReady && currentUserId === owner;
}

export function designSyncErrorMessage(error: unknown, action: "backup" | "restore"): string {
  if (isRecord(error) && error.code === "40001") {
    return "Diseño modificado en otro dispositivo. No se sobrescribieron los cambios en conflicto; resuélvelos y vuelve a intentar.";
  }
  const offline =
    error instanceof TypeError ||
    (isRecord(error) && error.status === 0);
  if (offline) {
    return "Sin conexión con Supabase. Los diseños locales siguen intactos; revisa tu conexión y reintenta.";
  }
  return action === "backup"
    ? "No se pudo completar el respaldo. Los diseños locales siguen intactos; puedes reintentar."
    : "No se pudo recuperar la copia. Los diseños locales siguen intactos; inténtalo de nuevo.";
}
