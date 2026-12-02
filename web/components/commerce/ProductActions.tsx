"use client";

import Link from "next/link";
import { useState } from "react";
import type { Cap } from "@/types/cap";
import { cart, comparison } from "./store";

export function ProductActions({ product }: { product: Cap }) {
  const variants = (product.variantes ?? []).filter((variant) => variant.disponible);
  const [selected, setSelected] = useState(variants[0]?.id ?? "");
  const [message, setMessage] = useState("");
  const compare = comparison.use();
  const included = compare.includes(product.id);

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
    <div className="lab-actions">
      <button aria-pressed={included} onClick={() => {
        if (!included && compare.length >= 3) { setMessage("Puedes comparar hasta tres gorras."); return; }
        comparison.update((items) => items.includes(product.id) ? items.filter((id) => id !== product.id) : [...items, product.id].slice(0, 3));
        setMessage("");
      }}>{included ? "Quitar de la comparación" : "Agregar a la comparación"}</button>
      <Link href="/comparar">Ver comparador ↗</Link>
      {product.studio && <Link href="/probador">Abrir probador ↗</Link>}
    </div>
    <p className="lab-status" role="status">{message}</p>
  </div>;
}
