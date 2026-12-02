"use client";

import Image from "next/image";
import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";
import { startRibbon } from "./welcome-ribbon";

let played = false;

export function WelcomeOverlay({ images }: { images: readonly string[] }) {
  const layer = useRef<HTMLDialogElement>(null);
  const pathname = usePathname();

  useEffect(() => {
    const dialog = layer.current;
    const gate = dialog?.parentElement;
    const preference = matchMedia("(prefers-reduced-motion: reduce)");
    if (!dialog || !gate || pathname !== "/" || played || preference.matches) return;

    const previousFocus = document.activeElement;
    let stopRibbon: (() => void) | undefined;
    function cleanup() {
      stopRibbon?.();
      window.clearTimeout(timer);
      window.removeEventListener("pagehide", finish);
      gate?.removeEventListener("capverse:welcome-end", finish);
      dialog?.removeEventListener("cancel", cancel);
      dialog?.removeEventListener("animationend", reveal);
      preference.removeEventListener("change", onPreference);
      gate?.removeAttribute("data-active");
      if (dialog?.open) dialog.close();
    }
    function finish() {
      played = true;
      const restoreFocus = dialog?.contains(document.activeElement);
      cleanup();
      if (restoreFocus) {
        const destination = previousFocus instanceof HTMLElement && previousFocus.getClientRects().length && previousFocus !== document.body
          ? previousFocus : document.getElementById("contenido");
        destination?.focus({ preventScroll: true });
      }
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

    const timer = window.setTimeout(finish, 4900);
    window.addEventListener("pagehide", finish, { once: true });
    gate.addEventListener("capverse:welcome-end", finish);
    dialog.addEventListener("cancel", cancel);
    dialog.addEventListener("animationend", reveal);
    preference.addEventListener("change", onPreference);
    try {
      const started = performance.now();
      gate.dataset.active = "";
      dialog.showModal();
      stopRibbon = startRibbon(dialog, started);
    } catch {
      finish();
    }
    return cleanup;
  }, [pathname]);

  return (
    <div className="capverse-entry-gate" data-capverse-welcome="">
      <dialog ref={layer} className="capverse-entry-layer" aria-label="Bienvenida a CAPVERSE">
        <div className="capverse-entry-light" aria-hidden="true" />
        <div className="capverse-entry-ribbon" aria-hidden="true">
          {images.map((image) => (
            <div className="capverse-entry-tile" data-welcome-tile key={image}>
              <Image src={image} alt="" fill sizes="(max-width: 680px) 58vw, 32vw" />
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
