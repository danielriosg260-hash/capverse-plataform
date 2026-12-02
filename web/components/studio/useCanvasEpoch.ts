"use client";

import { useEffect, useState } from "react";

export function useCanvasEpoch() {
  const [epoch, setEpoch] = useState(0);

  useEffect(() => () => {
    // App Router can hide a route without discarding its DOM or state.
    // R3F disposes the previous renderer asynchronously, so it needs its own canvas.
    setEpoch((previous) => previous + 1);
  }, []);

  return epoch;
}
