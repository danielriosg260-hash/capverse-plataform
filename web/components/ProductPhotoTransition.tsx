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

export function ProductPhotoTransition({ id, children }: { id: string; children: ReactNode }) {
  const available = useSyncExternalStore(subscribe, visible, () => false);
  const reduced = useCapverseReducedMotion();
  return <ViewTransition name={`cap-photo-${id}`} share={available && !reduced ? "product-morph" : "none"} default="none">
    {children}
  </ViewTransition>;
}
