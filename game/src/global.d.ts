export {};

declare global {
  interface Window {
    __CAP_DASH_READY?: boolean;
    __CAP_DASH__?: {
      start: () => void;
      action: (action: string) => void;
      state: () => unknown;
      campaign: readonly unknown[];
      graphics: () => unknown;
    };
  }
}
