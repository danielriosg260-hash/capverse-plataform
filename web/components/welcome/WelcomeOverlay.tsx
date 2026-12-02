"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { startRibbon } from "./welcome-ribbon";

export function WelcomeOverlay({ images }: { images: readonly string[] }) {
  const layer = useRef<HTMLDialogElement>(null);
  const [closed, setClosed] = useState(false);

  useEffect(() => {
    const dialog = layer.current;
    const gate = dialog?.parentElement;
    if (!dialog || !gate) return;
    const started = gate.dataset.active;
    if (started === undefined) {
      queueMicrotask(() => setClosed(true));
      return;
    }

    const activeElement = document.activeElement;
    const finish = () => gate.dispatchEvent(new Event("capverse:welcome-end"));
    const close = () => {
      const ownedFocus = dialog.contains(document.activeElement);
      if (dialog.open) dialog.close();
      if (ownedFocus) {
        const destination = activeElement instanceof HTMLElement && activeElement !== document.body && activeElement.isConnected
          ? activeElement : document.getElementById("contenido");
        destination?.focus({ preventScroll: true });
      }
      setClosed(true);
    };
    const reveal = (event: AnimationEvent) => {
      // The only animation on the dialog itself is its final reveal.
      if (event.target === dialog) finish();
    };

    gate.addEventListener("capverse:welcome-closed", close);
    dialog.addEventListener("animationend", reveal);
    let stopRibbon: (() => void) | undefined;
    try {
      const elapsed = performance.now() - Number(started);
      if (elapsed >= 1100 || typeof dialog.showModal !== "function" || getComputedStyle(dialog).display === "none") {
        finish();
      } else {
        dialog.showModal();
        stopRibbon = startRibbon(dialog, Number(started));
      }
    } catch {
      finish();
    }

    return () => {
      stopRibbon?.();
      dialog.removeEventListener("animationend", reveal);
      gate.removeEventListener("capverse:welcome-closed", close);
      if (dialog.open) dialog.close();
    };
  }, []);

  if (closed) return null;

  return (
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
      <button className="capverse-entry-skip" type="button" data-welcome-skip autoFocus>Omitir intro</button>
    </dialog>
  );
}
