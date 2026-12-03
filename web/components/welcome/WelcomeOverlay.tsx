"use client";

import Image from "next/image";
import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";
import { startRibbon } from "./welcome-ribbon";

let played = false;
const prepareLimit = 1800;
const ribbonDeadline = 4900;
const fallbackDeadline = 1450;

export function WelcomeOverlay({ images }: { images: readonly string[] }) {
  const layer = useRef<HTMLDialogElement>(null);
  const pathname = usePathname();

  useEffect(() => {
    const dialog = layer.current;
    const gate = dialog?.parentElement;
    const preference = matchMedia("(prefers-reduced-motion: reduce)");
    if (!dialog || !gate || pathname !== "/" || played || preference.matches) return;

    const tiles = [...dialog.querySelectorAll<HTMLElement>("[data-welcome-tile]")];
    const decoded = new Set<HTMLElement>();
    let disposed = false;
    let started = false;
    let previousFocus: Element | null = null;
    let stopTimer: number;
    let stopRibbon: (() => void) | undefined;
    const imageLoading = new AbortController();

    function cleanup() {
      disposed = true;
      imageLoading.abort();
      stopRibbon?.();
      window.clearTimeout(prepareTimer);
      window.clearTimeout(stopTimer);
      window.removeEventListener("pagehide", finish);
      window.removeEventListener("pointerdown", interrupt);
      window.removeEventListener("keydown", interrupt);
      gate?.removeEventListener("capverse:welcome-end", finish);
      dialog?.removeEventListener("cancel", cancel);
      dialog?.removeEventListener("animationend", reveal);
      preference.removeEventListener("change", onPreference);
      gate?.removeAttribute("data-active");
      if (dialog?.open) dialog.close();
    }
    function finish() {
      if (disposed) return;
      played = true;
      const restoreFocus = dialog?.contains(document.activeElement);
      cleanup();
      if (restoreFocus) {
        const destination = previousFocus instanceof HTMLElement && previousFocus !== document.body && previousFocus.getClientRects().length
          ? previousFocus : document.getElementById("contenido");
        destination?.focus({ preventScroll: true });
      }
    }
    function interrupt() {
      if (!started) finish();
    }
    function cancel(event: Event) {
      event.preventDefault();
      finish();
    }
    function reveal(event: AnimationEvent) {
      if (event.target === dialog) finish();
    }
    function onPreference() {
      if (preference.matches) finish();
    }
    function begin() {
      if (disposed || started || !dialog || !gate) return;
      started = true;
      window.clearTimeout(prepareTimer);
      const visibleTiles = tiles.filter((tile) => decoded.has(tile));
      previousFocus = document.activeElement;
      try {
        gate.dataset.active = visibleTiles.length ? "ribbon" : "fallback";
        const now = performance.now();
        dialog.showModal();
        if (visibleTiles.length) stopRibbon = startRibbon(dialog, now, visibleTiles);
        stopTimer = window.setTimeout(finish, visibleTiles.length ? ribbonDeadline : fallbackDeadline);
      } catch {
        finish();
      }
    }

    window.addEventListener("pagehide", finish, { once: true });
    window.addEventListener("pointerdown", interrupt, { passive: true });
    window.addEventListener("keydown", interrupt);
    gate.addEventListener("capverse:welcome-end", finish);
    dialog.addEventListener("cancel", cancel);
    dialog.addEventListener("animationend", reveal);
    preference.addEventListener("change", onPreference);
    const prepareTimer = window.setTimeout(begin, prepareLimit);
    void Promise.allSettled(tiles.map(async (tile) => {
      const image = tile.querySelector("img");
      if (!image) return;
      // A lazy image in the closed dialog can reject decode() before its request starts.
      if (!image.complete || !image.naturalWidth) {
        await new Promise<void>((resolve, reject) => {
          const { signal } = imageLoading;
          image.addEventListener("load", () => resolve(), { once: true, signal });
          image.addEventListener("error", () => reject(), { once: true, signal });
          signal.addEventListener("abort", () => reject(), { once: true });
          image.loading = "eager";
          if (image.complete && image.naturalWidth) resolve();
        });
      }
      await image.decode();
      if (image.naturalWidth > 0) decoded.add(tile);
    })).then(begin);
    return cleanup;
  }, [pathname]);

  return (
    <div className="capverse-entry-gate" data-capverse-welcome="">
      <dialog ref={layer} className="capverse-entry-layer" aria-label="Bienvenida a CAPVERSE">
        <div className="capverse-entry-light" aria-hidden="true" />
        <div className="capverse-entry-glass" aria-hidden="true" />
        <div className="capverse-entry-dust" aria-hidden="true" />
        <div className="capverse-entry-ribbon" aria-hidden="true">
          {images.map((image) => (
            <div className="capverse-entry-tile" data-welcome-tile key={image}>
              <Image src={image} alt="" fill loading="eager" unoptimized />
            </div>
          ))}
        </div>
        <div className="capverse-entry-brand" aria-hidden="true">
          <span className="capverse-entry-wordmark">CAPVERSE<span>.</span></span>
          <span className="capverse-entry-slogan">BEYOND THE CAP</span>
        </div>
        <button className="capverse-entry-skip" type="button" data-welcome-skip autoFocus
          onClick={() => layer.current?.parentElement?.dispatchEvent(new Event("capverse:welcome-end"))}>Omitir intro</button>
      </dialog>
    </div>
  );
}
