"use client";

import Link from "next/link";
import { useState } from "react";
import type { Cap } from "@/types/cap";
import { useCatalogue, useCommercialProduct } from "./Catalogue";
import { cloudEnabled } from "./supabase";
import { formatPrice } from "@/data/catalogo";
import { cart } from "./store";

export function ProductActions({ product }: { product: Cap }) {
  const current = useCommercialProduct(product);
  const catalogue = useCatalogue();
  const variants = (current.variantes ?? []).filter((variant) => variant.disponible);
  const [selected, setSelected] = useState(variants[0]?.id ?? "");
  const [message, setMessage] = useState("");
  const choice = variants.find(v => v.id === selected) ?? variants[0];

  return <div className="commerce-panel">
    {variants.length > 0 && <>
      <label className="catalog-field">Variante para el carrito<select value={choice?.id ?? ""} onChange={(event) => {
        setSelected(event.target.value);
        setMessage("");
      }}>
        {variants.map((variant) => <option key={variant.id} value={variant.id}>{variant.nombre}{variant.unitPriceCop ? ` ? ${formatPrice(variant.unitPriceCop)}` : ""}</option>)}
      </select></label>
      <button className="action action--primary" disabled={cloudEnabled && catalogue.source !== "remote"} onClick={() => {
        if (!choice) return;
        cart.update((items) => {
          const quantity = items[choice.id] ?? 0;
          return { ...items, [choice.id]: Math.min(10, choice.stock ?? 10, quantity + 1) };
        });
        setMessage("Variante en el carrito. Máximo 10 unidades por variante.");
      }}>Añadir al carrito</button>
    </>}
    {!variants.length && <p>Sin unidades disponibles por ahora.</p>}
    {cloudEnabled && catalogue.source !== "remote" && <div><p>Mostramos el catálogo de referencia. La disponibilidad se recuperará al conectar.</p><button onClick={() => void catalogue.refresh()}>Reintentar conexión</button></div>}
    {product.studio && <div className="lab-actions">
      <Link href="/probador">Abrir probador ↗</Link>
    </div>}
    <p className="lab-status" role="status">{message}</p>
  </div>;
}
