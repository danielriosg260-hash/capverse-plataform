"use client";

import { ViewTransition, useSyncExternalStore, type ReactNode } from "react";
import { useCapverseReducedMotion } from "./useReducedMotion";

function subscribe(listener: () => void) {
  document.addEventListener("visibilitychange", listener);
  return () => document.removeEventListener("visibilitychange", listener);
}

function visible() {
  return document.visibilityState === "visible" && typeof document.startViewTransition === "function";
}

export function ProductPhotoTransition({ id, active = true, children }: { id: string; active?: boolean; children: ReactNode }) {
  const available = useSyncExternalStore(subscribe, visible, () => false);
  const reduced = useCapverseReducedMotion();
  return <ViewTransition name={active ? `cap-photo-${id}` : undefined} share={active && available && !reduced ? "product-morph" : "none"} default="none">
    {children}
  </ViewTransition>;
}
