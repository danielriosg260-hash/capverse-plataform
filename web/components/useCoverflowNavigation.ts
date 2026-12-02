"use client";

import { animate, useMotionValue, useSpring } from "framer-motion";
import { useRef, useState, type KeyboardEvent, type MouseEvent, type PointerEvent } from "react";

interface Gesture {
  id: number;
  x: number;
  y: number;
  dx: number;
  axis: "pending" | "horizontal" | "vertical";
}

export function useCoverflowNavigation(count: number) {
  const [active, setActive] = useState(0);
  const viewport = useRef<HTMLDivElement>(null);
  const gesture = useRef<Gesture | null>(null);
  const suppressClick = useRef(false);
  const settling = useRef<{ stop: () => void } | null>(null);
  const drag = useMotionValue(0);
  const light = useSpring(0, { stiffness: 105, damping: 24 });

  const limit = (index: number) => Math.max(0, Math.min(index, count - 1));
  const choose = (index: number) => setActive(limit(index));
  const step = (direction: number) => setActive((index) => limit(index + direction));

  function onPointerDown(event: PointerEvent<HTMLDivElement>) {
    if (!event.isPrimary || event.button !== 0) return;
    suppressClick.current = false;
    settling.current?.stop();
    gesture.current = { id: event.pointerId, x: event.clientX, y: event.clientY, dx: 0, axis: "pending" };
  }

  function onPointerMove(event: PointerEvent<HTMLDivElement>) {
    const current = gesture.current;
    if (!current && event.pointerType === "mouse") {
      const rect = event.currentTarget.getBoundingClientRect();
      light.set((event.clientX - rect.left - rect.width / 2) * 0.07);
    }
    if (!current || current.id !== event.pointerId || current.axis === "vertical") return;

    const dx = event.clientX - current.x;
    const dy = event.clientY - current.y;
    if (current.axis === "pending") {
      if (Math.hypot(dx, dy) < 9) return;
      current.axis = Math.abs(dx) > Math.abs(dy) * 1.15 ? "horizontal" : "vertical";
      if (current.axis === "vertical") {
        settling.current = animate(drag, 0);
        return;
      }
      suppressClick.current = true;
      event.currentTarget.setPointerCapture(event.pointerId);
    }

    current.dx = dx;
    const atEdge = (active === 0 && dx > 0) || (active === count - 1 && dx < 0);
    const bound = event.currentTarget.clientWidth * 0.34;
    drag.set(atEdge ? dx * 0.2 : dx / (1 + Math.abs(dx) / bound));
  }

  function end(event: PointerEvent<HTMLDivElement>) {
    const current = gesture.current;
    if (!current || current.id !== event.pointerId) return;
    gesture.current = null;

    if (current.axis === "horizontal" && event.type === "pointerup") {
      const distance = Math.min(64, event.currentTarget.clientWidth * 0.13);
      if (Math.abs(current.dx) >= distance) step(current.dx < 0 ? 1 : -1);
    }
    if (event.currentTarget.hasPointerCapture(event.pointerId)) event.currentTarget.releasePointerCapture(event.pointerId);
    settling.current = animate(drag, 0, { type: "spring", stiffness: 210, damping: 26 });
  }

  function onClickCapture(event: MouseEvent<HTMLDivElement>) {
    if (suppressClick.current && event.detail > 0) {
      suppressClick.current = false;
      event.preventDefault();
      event.stopPropagation();
    }
  }

  function onKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
    switch (event.key) {
      case "ArrowLeft": step(-1); break;
      case "ArrowRight": step(1); break;
      case "Home": choose(0); break;
      case "End": choose(count - 1); break;
      default: return;
    }
    event.preventDefault();
  }

  return {
    active, choose, step, viewport, drag, light, onKeyDown,
    handlers: {
      onPointerDown, onPointerMove, onPointerUp: end, onPointerCancel: end,
      onLostPointerCapture(event: PointerEvent<HTMLDivElement>) {
        if (event.target === event.currentTarget) end(event);
      },
      onPointerLeave(event: PointerEvent<HTMLDivElement>) {
        light.set(0);
        if (gesture.current?.axis !== "horizontal") end(event);
      },
      onClickCapture,
    },
  };
}
