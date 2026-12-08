/** Versioned message boundary for future Web and React Native WebView hosts.
 * The game never accepts Supabase credentials or performs account requests.
 */
export const HOST_BRIDGE_VERSION = 1 as const;

export interface LocalRunProgress {
  bestDistance: number;
  bestScore: number;
  totalTokens: number;
}

export interface ProgressRequest {
  version: typeof HOST_BRIDGE_VERSION;
  type: "capdash:progress:save";
  requestId: string;
  progress: LocalRunProgress;
}

export interface ProgressResponse {
  version: typeof HOST_BRIDGE_VERSION;
  type: "capdash:progress:result";
  requestId: string;
  ok: boolean;
  progress?: LocalRunProgress;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value && typeof value === "object" && !Array.isArray(value));
}

function isProgress(value: unknown): value is LocalRunProgress {
  if (!isRecord(value)) return false;
  return ["bestDistance", "bestScore", "totalTokens"].every((key) => (
    Number.isSafeInteger(value[key]) && Number(value[key]) >= 0
  ));
}

export function isProgressResponse(value: unknown): value is ProgressResponse {
  if (!isRecord(value)) return false;
  const message = value as Partial<ProgressResponse>;
  return message.version === HOST_BRIDGE_VERSION
    && message.type === "capdash:progress:result"
    && typeof message.requestId === "string"
    && typeof message.ok === "boolean"
    && (message.progress === undefined || isProgress(message.progress));
}

function safeInteger(value: number): number {
  return Number.isFinite(value) ? Math.max(0, Math.floor(value)) : 0;
}

export function createProgressRequest(progress: LocalRunProgress): ProgressRequest {
  return {
    version: HOST_BRIDGE_VERSION,
    type: "capdash:progress:save",
    requestId: globalThis.crypto?.randomUUID?.() ?? `${Date.now()}-${Math.random().toString(36).slice(2)}`,
    progress: {
      bestDistance: safeInteger(progress.bestDistance),
      bestScore: safeInteger(progress.bestScore),
      totalTokens: safeInteger(progress.totalTokens),
    },
  };
}
