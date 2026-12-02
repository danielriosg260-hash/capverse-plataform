"use client";

import { useSyncExternalStore } from "react";

const storageKey = "capverse:favoritos";
const empty: readonly string[] = [];
let fallback: readonly string[] = empty;
let snapshot = empty;
let rawSnapshot: string | null = null;
const listeners = new Set<() => void>();

function readFavorites(): readonly string[] {
  try {
    const raw = localStorage.getItem(storageKey);
    if (raw === rawSnapshot) return snapshot;
    rawSnapshot = raw;
    let parsed: unknown;
    try { parsed = raw ? JSON.parse(raw) : []; } catch { parsed = []; }
    snapshot = Array.isArray(parsed) ? [...new Set(parsed.filter((id): id is string => typeof id === "string"))] : empty;
    fallback = snapshot;
    return snapshot;
  } catch {
    return fallback;
  }
}

function notifyStorage(event: StorageEvent) {
  if (event.key === storageKey || event.key === null) listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  if (listeners.size === 1) window.addEventListener("storage", notifyStorage);
  return () => {
    listeners.delete(listener);
    if (listeners.size === 0) window.removeEventListener("storage", notifyStorage);
  };
}

export function useFavorites() {
  return useSyncExternalStore(subscribe, readFavorites, () => empty);
}

export function FavoriteButton({ id, name, labeled = false }: { id: string; name: string; labeled?: boolean }) {
  const saved = useFavorites().includes(id);
  const label = saved ? "Guardado" : "Guardar";
  function toggle() {
    const current = readFavorites();
    const next = current.includes(id) ? current.filter((item) => item !== id) : [...current, id];
    fallback = snapshot = next;
    try { localStorage.setItem(storageKey, JSON.stringify(next)); } catch { /* Keep the current session usable. */ }
    listeners.forEach((listener) => listener());
  }
  return (
    <button type="button" className={`favorite-toggle glass${labeled ? " favorite-toggle--label" : ""}`}
      aria-label={labeled ? `${label}: ${name}` : `Favorito: ${name}`} aria-pressed={saved} onClick={toggle}>
      <span aria-hidden="true">{saved ? "♥" : "♡"}</span>
      {labeled && <span>{label}</span>}
    </button>
  );
}

export function mergeFavorites(ids: readonly string[]) {
  const next = [...new Set([...readFavorites(), ...ids])];
  localStorage.setItem(storageKey, JSON.stringify(next));
  readFavorites();
  listeners.forEach(listener => listener());
}
