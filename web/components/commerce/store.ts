"use client";

import { useSyncExternalStore } from "react";
import { caps } from "@/data/caps";

export const inventory = new Map(caps.flatMap((cap) => (cap.variantes ?? []).map((variant) => [variant.id, { cap, variant }] as const)));
export type Cart = Record<string, number>;
const emptyCart: Cart = {};
const emptyComparison: string[] = [];

function localStore<T>(key: string, empty: T, parse: (value: unknown) => T) {
  let snapshot = empty;
  let raw: string | null = null;
  const listeners = new Set<() => void>();
  function read() {
    try {
      const next = localStorage.getItem(key);
      if (next !== raw) {
        raw = next;
        try { snapshot = next ? parse(JSON.parse(next)) : empty; }
        catch { snapshot = empty; }
      }
    } catch { /* Keep the in-memory snapshot when storage is unavailable. */ }
    return snapshot;
  }
  function subscribe(listener: () => void) {
    const storage = (event: StorageEvent) => {
      if (event.key === key || event.key === null) listener();
    };
    listeners.add(listener);
    window.addEventListener("storage", storage);
    return () => { listeners.delete(listener); window.removeEventListener("storage", storage); };
  }
  return {
    use: () => useSyncExternalStore(subscribe, read, () => empty),
    update(change: (current: T) => T) {
      snapshot = change(read());
      try {
        const next = JSON.stringify(snapshot);
        localStorage.setItem(key, next);
        raw = next;
      } catch { /* Keep the in-memory snapshot. */ }
      listeners.forEach((listener) => listener());
    },
  };
}

export const cart = localStore("capverse:carrito", emptyCart, (value) => {
  if (!value || typeof value !== "object") return emptyCart;
  return Object.fromEntries(Object.entries(value).filter(([id, count]) =>
    inventory.has(id) && Number.isInteger(count) && count >= 1 && count <= 10));
});
export const comparison = localStore("capverse:comparar", emptyComparison, (value) =>
  Array.isArray(value) ? [...new Set(value.filter((id): id is string => caps.some((cap) => cap.id === id)))].slice(0, 3) : emptyComparison);

export function setQuantity(id: string, quantity: number) {
  cart.update((current) => {
    const next = { ...current };
    if (quantity > 0) next[id] = Math.min(10, quantity);
    else delete next[id];
    return next;
  });
}
