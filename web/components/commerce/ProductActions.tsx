"use client";

import Link from "next/link";
import { useState } from "react";
import type { Cap } from "@/types/cap";
import { cart } from "./store";

export function ProductActions({ product }: { product: Cap }) {
  const variants = (product.variantes ?? []).filter((variant) => variant.disponible);
  const [selected, setSelected] = useState(variants[0]?.id ?? "");
  const [message, setMessage] = useState("");

  return <div className="commerce-panel">
    {variants.length > 0 && <>
      <label className="catalog-field">Variante para el carrito<select value={selected} onChange={(event) => {
        setSelected(event.target.value);
        setMessage("");
      }}>
        {variants.map((variant) => <option key={variant.id} value={variant.id}>{variant.nombre}</option>)}
      </select></label>
      <button className="action action--primary" onClick={() => {
        cart.update((items) => {
          const quantity = items[selected] ?? 0;
          return { ...items, [selected]: Math.min(10, quantity + 1) };
        });
        setMessage("Variante en el carrito. Máximo 10 unidades por variante.");
      }}>Añadir al carrito</button>
    </>}
    {product.studio && <div className="lab-actions">
      <Link href="/probador">Abrir probador ↗</Link>
    </div>}
    <p className="lab-status" role="status">{message}</p>
  </div>;
}
