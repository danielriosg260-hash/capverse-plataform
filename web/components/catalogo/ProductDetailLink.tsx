"use client";

import Link from "next/link";
import { useState, type ComponentProps } from "react";

export function ProductDetailLink(props: ComponentProps<typeof Link>) {
  const [intent, setIntent] = useState(false);
  return <Link {...props} prefetch={intent ? true : null}
    onPointerEnter={(event) => { if (event.pointerType === "mouse") setIntent(true); }}
    onFocus={() => setIntent(true)} />;
}
