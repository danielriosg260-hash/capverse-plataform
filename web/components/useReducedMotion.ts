"use client";

import { useCallback, useSyncExternalStore } from "react";

export function useCapverseReducedMotion() {
  const read = useCallback(() => window.matchMedia("(prefers-reduced-motion: reduce)").matches, []);
  const subscribe = useCallback((listener: () => void) => {
    const query = window.matchMedia("(prefers-reduced-motion: reduce)");
    query.addEventListener("change", listener);
    return () => query.removeEventListener("change", listener);
  }, []);
  return useSyncExternalStore(subscribe, read, () => false);
}
