"use client";

import { useEffect, useRef, type PointerEvent, type ReactNode } from "react";
import { useCapverseReducedMotion } from "./useReducedMotion";

export function DepthSurface({ className, children }: { className: string; children: ReactNode }) {
  const reduced = useCapverseReducedMotion();
  const frame = useRef(0);
  useEffect(() => () => cancelAnimationFrame(frame.current), []);

  function follow(event: PointerEvent<HTMLDivElement>) {
    if (reduced || event.pointerType !== "mouse") return;
    const surface = event.currentTarget;
    const { clientX, clientY } = event;
    cancelAnimationFrame(frame.current);
    frame.current = requestAnimationFrame(() => {
      const bounds = surface.getBoundingClientRect();
      const x = Math.max(-1, Math.min(1, (clientX - bounds.left) / bounds.width * 2 - 1));
      const y = Math.max(-1, Math.min(1, (clientY - bounds.top) / bounds.height * 2 - 1));
      surface.style.setProperty("--depth-x", `${x * 7}px`);
      surface.style.setProperty("--depth-y", `${y * 5}px`);
      surface.style.setProperty("--depth-tilt-x", `${-y * 4}deg`);
      surface.style.setProperty("--depth-tilt-y", `${x * 5}deg`);
      surface.dataset.depthActive = "";
    });
  }

  function reset(event: PointerEvent<HTMLDivElement>) {
    cancelAnimationFrame(frame.current);
    delete event.currentTarget.dataset.depthActive;
  }

  return <div className={className} data-motion-depth="" onPointerMove={follow} onPointerLeave={reset} onPointerCancel={reset}>
    {children}
  </div>;
}
