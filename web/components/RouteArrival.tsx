"use client";

import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";
import { useCapverseReducedMotion } from "./useReducedMotion";

export function RouteArrival() {
  const path = usePathname();
  const previous = useRef(path);
  const reduced = useCapverseReducedMotion();

  useEffect(() => {
    const changed = previous.current !== path;
    previous.current = path;
    if (!changed || reduced || path === "/") return;

    const heading = [...document.querySelectorAll<HTMLElement>("main h1")].find((title) => title.getClientRects().length);
    if (heading?.closest(".polish-page") && typeof document.startViewTransition === "function") return;
    const animation = heading?.animate(
      [{ opacity: .64, translate: "0 8px" }, { opacity: 1, translate: "0 0" }],
      { duration: 290, easing: "cubic-bezier(.2,.78,.27,1)" },
    );
    return () => animation?.cancel();
  }, [path, reduced]);

  return null;
}
