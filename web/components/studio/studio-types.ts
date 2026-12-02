import type { StudioView } from "@/types/cap";

export type CameraAction = StudioView | "izquierda" | "derecha" | "acercar" | "alejar";
export type CameraCommand = { action: CameraAction };
export const studioViews: [StudioView, string][] = [
  ["general", "General"], ["frontal", "Frontal"], ["lateral", "Lateral"],
  ["posterior", "Posterior"], ["superior", "Superior"], ["corona", "Corona"],
  ["visera", "Visera"], ["bordado", "Bordado"], ["cierre", "Cierre"],
];
