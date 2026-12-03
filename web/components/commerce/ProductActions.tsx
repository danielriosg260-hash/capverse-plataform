"use client";

import Link from "next/link";
import { useState } from "react";
import type { Cap } from "@/types/cap";
import { useCatalogue, useCommercialProduct } from "./Catalogue";
import { cloudEnabled } from "./supabase";
import { formatPrice } from "@/data/catalogo";
import { cart } from "./store";
import { useProductSelection } from "../catalogo/ProductSelection";

export function ProductActions({ product }: { product: Cap }) {
  const current = useCommercialProduct(product);
  const catalogue = useCatalogue();
  const { sku } = useProductSelection();
  const items = cart.use();
  const [lastAdded, setLastAdded] = useState("");
  const choice = current.variantes?.find(variant => variant.id === sku);
  const online = !cloudEnabled || catalogue.source === "remote";
  const limit = Math.min(10, choice?.stock ?? 10);
  const quantity = items[sku] ?? 0;
  const atLimit = quantity >= limit;
  const showAdded = lastAdded === sku && quantity > 0;

  return <div className="commerce-panel polish-purchase">
    {choice && <div className="polish-purchase-quote">
      <div><span>{choice.nombre}</span><strong>{formatPrice(choice.unitPriceCop ?? current.precio)}</strong></div>
      <p aria-live="polite">{!online ? "Valor de referencia" : choice.disponible ? "Disponible" : "Agotada"}</p>
    </div>}
    {choice && online && choice.disponible && <button className="action action--primary" disabled={atLimit} onClick={() => {
      cart.update(previous => {
        const before = previous[choice.id] ?? 0;
        return before >= limit ? previous : { ...previous, [choice.id]: before + 1 };
      });
      setLastAdded(choice.id);
    }}>{atLimit ? "Límite en el carrito" : "Añadir al carrito"} <span aria-hidden="true">↗</span></button>}
    {!online && <div className="polish-notice"><p>No pudimos comprobar la disponibilidad.</p>
      <button className="polish-text-button" onClick={() => void catalogue.refresh()}>Reintentar conexión</button></div>}
    {product.studio && <Link className="polish-text-button" href="/probador">Abrir probador <span aria-hidden="true">↗</span></Link>}
    <div className="polish-feedback" role="status">{showAdded && <>
      <span>{quantity} {quantity === 1 ? "unidad guardada" : "unidades guardadas"} en el carrito.</span>
      <Link href="/carrito">Ver carrito <span aria-hidden="true">↗</span></Link>
    </>}</div>
  </div>;
}
