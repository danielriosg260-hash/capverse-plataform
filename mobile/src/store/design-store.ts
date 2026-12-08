import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import type { SavedDesign } from "@/types/design";
import { accountScopedStorage } from "@/store/account-storage";
import { isWebDesignId, mergeRestoredDesigns } from "@/features/designs/design-sync";

export const MAX_SAVED_DESIGNS = 40;
const isRecord = (value: unknown): value is Record<string, unknown> =>
  Boolean(value) && typeof value === "object" && !Array.isArray(value);

const newId = () =>
  `design-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;

function sanitizeDesign(value: unknown): SavedDesign | null {
  if (!isRecord(value)) return null;
  const required = [
    "id",
    "capSlug",
    "capName",
    "finishId",
    "finishName",
    "finishHex",
    "embroidery",
    "embroideryColor",
    "createdAt",
    "updatedAt",
  ] as const;
  if (!required.every((key) => typeof value[key] === "string")) return null;
  return {
    id: value.id as string,
    capSlug: value.capSlug as string,
    capName: value.capName as string,
    finishId: value.finishId as string,
    finishName: value.finishName as string,
    finishHex: value.finishHex as string,
    embroidery: (value.embroidery as string).slice(0, 16),
    embroideryColor: value.embroideryColor as string,
    patch: Boolean(value.patch),
    createdAt: value.createdAt as string,
    updatedAt: value.updatedAt as string,
    ...(typeof value.designName === "string" && value.designName.trim() && value.designName.length <= 60
      ? { designName: value.designName }
      : {}),
    ...(isWebDesignId(value.remoteId) ? { remoteId: value.remoteId } : {}),
    ...(typeof value.remoteRevision === "number" &&
    Number.isSafeInteger(value.remoteRevision) &&
    value.remoteRevision >= 0
      ? { remoteRevision: value.remoteRevision }
      : {}),
    ...(typeof value.remoteUpdatedAt === "string" &&
    value.remoteUpdatedAt.length < 40 &&
    Number.isFinite(Date.parse(value.remoteUpdatedAt))
      ? { remoteUpdatedAt: value.remoteUpdatedAt }
      : {}),
  };
}

type DesignDraft = Omit<SavedDesign, "id" | "createdAt" | "updatedAt">;
type SyncMetadata = Pick<
  SavedDesign,
  "designName" | "remoteId" | "remoteRevision" | "remoteUpdatedAt"
>;

interface DesignState {
  designs: SavedDesign[];
  resetAccountData: () => void;
  saveDesign: (draft: DesignDraft, id?: string) => string;
  duplicateDesign: (id: string) => string | null;
  deleteDesign: (id: string) => void;
  updateSyncMetadata: (id: string, metadata: SyncMetadata) => boolean;
  applyRemoteDesigns: (designs: SavedDesign[]) => boolean;
  getDesign: (id: string) => SavedDesign | undefined;
}

export const useDesignStore = create<DesignState>()(
  persist(
    (set, get) => ({
      designs: [],
      resetAccountData: () => set({ designs: [] }),
      saveDesign: (draft, id) => {
        const now = new Date().toISOString();
        const existing = id ? get().designs.find((design) => design.id === id) : undefined;
        const designId = existing?.id ?? newId();
        const next: SavedDesign = {
          ...draft,
          ...(existing
            ? {
                designName: existing.designName,
                remoteId: existing.remoteId,
                remoteRevision: existing.remoteRevision,
                remoteUpdatedAt: existing.remoteUpdatedAt,
              }
            : {}),
          id: designId,
          createdAt: existing?.createdAt ?? now,
          updatedAt: now,
        };
        set((state) => ({
          designs: [next, ...state.designs.filter((item) => item.id !== designId)].slice(
            0,
            MAX_SAVED_DESIGNS,
          ),
        }));
        return designId;
      },
      duplicateDesign: (id) => {
        const source = get().designs.find((design) => design.id === id);
        if (!source) return null;
        const now = new Date().toISOString();
        const copy: SavedDesign = {
          ...source,
          id: newId(),
          capName: `${source.capName} · copia`,
          designName: source.designName ? `${source.designName.slice(0, 52)} (copia)` : undefined,
          remoteId: undefined,
          remoteRevision: undefined,
          remoteUpdatedAt: undefined,
          createdAt: now,
          updatedAt: now,
        };
        set((state) => ({ designs: [copy, ...state.designs].slice(0, MAX_SAVED_DESIGNS) }));
        return copy.id;
      },
      deleteDesign: (id) =>
        set((state) => ({ designs: state.designs.filter((design) => design.id !== id) })),
      updateSyncMetadata: (id, metadata) => {
        if (!get().designs.some((design) => design.id === id)) return false;
        set((state) => ({
          designs: state.designs.map((design) =>
            design.id === id ? { ...design, ...metadata } : design,
          ),
        }));
        return true;
      },
      applyRemoteDesigns: (incoming) => {
        const merged = mergeRestoredDesigns(
          get().designs,
          incoming,
          MAX_SAVED_DESIGNS,
        );
        if (!merged) return false;
        set({ designs: merged });
        return true;
      },
      getDesign: (id) => get().designs.find((design) => design.id === id),
    }),
    {
      name: "capverse-designs-v1",
      version: 1,
      storage: createJSONStorage(() => accountScopedStorage),
      partialize: (state) => ({ designs: state.designs }),
      merge: (persisted, current) => {
        const source = isRecord(persisted) ? persisted : {};
        const designs = Array.isArray(source.designs)
          ? source.designs
              .map(sanitizeDesign)
              .filter((design): design is SavedDesign => Boolean(design))
              .slice(0, MAX_SAVED_DESIGNS)
          : [];
        return { ...current, designs };
      },
      skipHydration: true,
    },
  ),
);
