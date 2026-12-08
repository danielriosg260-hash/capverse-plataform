export type GraphicsQuality = "low" | "medium" | "high";
export type GraphicsPreference = "auto" | GraphicsQuality;

export interface ViewportResolution { width: number; height: number; }
export interface BrowserGraphicsCapabilities {
  logicalProcessors: number;
  memoryGb: number | undefined;
  devicePixelRatio: number;
  touch: boolean;
  webgl: boolean;
  renderer: string;
}

export const GRAPHICS_PROFILES: Record<GraphicsQuality, { width: number; height: number; grain: number; particles: number }> = {
  low: { width: 640, height: 360, grain: 14, particles: 5 },
  medium: { width: 960, height: 540, grain: 24, particles: 12 },
  high: { width: 1280, height: 720, grain: 36, particles: 24 },
};

export function readGraphicsCapabilities(): BrowserGraphicsCapabilities {
  const canvas = document.createElement("canvas");
  const gl = canvas.getContext("webgl2") ?? canvas.getContext("webgl");
  const extension = gl?.getExtension("WEBGL_debug_renderer_info");
  const renderer = extension ? String(gl!.getParameter(extension.UNMASKED_RENDERER_WEBGL)) : "";
  const memoryGb = (navigator as Navigator & { deviceMemory?: number }).deviceMemory;
  const capabilities = {
    logicalProcessors: navigator.hardwareConcurrency || 4,
    memoryGb,
    devicePixelRatio: window.devicePixelRatio || 1,
    touch: matchMedia("(pointer: coarse)").matches,
    webgl: Boolean(gl),
    renderer,
  };
  const loseContext = gl?.getExtension("WEBGL_lose_context");
  loseContext?.loseContext();
  return capabilities;
}

/** Conservative hardware selection; the live frame monitor may lower this further. */
export function chooseAutomaticQuality(capabilities: BrowserGraphicsCapabilities): GraphicsQuality {
  const { logicalProcessors: cores, memoryGb, devicePixelRatio: dpr, touch, webgl, renderer } = capabilities;
  if (!webgl || cores <= 4 || (memoryGb !== undefined && memoryGb <= 4)) return "low";
  if (/SwiftShader|llvmpipe/i.test(renderer)) return "low";
  if (cores <= 8 || (memoryGb !== undefined && memoryGb <= 8) || dpr >= 2 || touch) return "medium";
  return cores >= 12 && (memoryGb ?? 0) >= 16 ? "high" : "medium";
}

/** Preserve the chosen pixel budget while matching the live viewport orientation. */
export function getInternalResolution(quality: GraphicsQuality, viewportWidth: number, viewportHeight: number): ViewportResolution {
  const profile = GRAPHICS_PROFILES[quality];
  const aspect = Math.max(.35, Math.min(3.2, viewportWidth / Math.max(1, viewportHeight)));
  const area = profile.width * profile.height;
  return {
    width: Math.max(2, Math.round(Math.sqrt(area * aspect) / 2) * 2),
    height: Math.max(2, Math.round(Math.sqrt(area / aspect) / 2) * 2),
  };
}
