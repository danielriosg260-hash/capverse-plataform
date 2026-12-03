"use client";

import Image from "next/image";
import Link from "next/link";
import { formatPrice } from "@/data/catalogo";
import { useRef, useState } from "react";
import { useCatalogue } from "./Catalogue";
import { cart, setQuantity } from "./store";
import { cloud, cloudEnabled, useAccount } from "./supabase";

type OrderLine = { sku: string; quantity: number; quote: number };
function pendingRequest(owner: string, lines: OrderLine[], memory?: { key: string; id: string } | null) {
  try {
    const saved = memory ?? JSON.parse(sessionStorage.getItem("capverse:pedido-pendiente") ?? "null");
    if (typeof saved?.id !== "string" || !/^[a-f0-9-]{36}$/i.test(saved.id)) return null;
    const [buyer, previous] = JSON.parse(saved.key);
    if (buyer !== owner || !Array.isArray(previous) || previous.length !== lines.length) return null;
    if (!previous.every((line, i) => line.sku === lines[i].sku && line.quantity === lines[i].quantity && Number.isSafeInteger(line.quote) && line.quote > 0)) return null;
    return { key: saved.key as string, id: saved.id as string, lines: previous as OrderLine[] };
  } catch { return null; }
}

function rememberRequest(key: string) {
  const id = crypto.randomUUID();
  try {
    const saved = sessionStorage.getItem("capverse:pedido-pendiente");
    if (saved) {
      const previous = JSON.parse(saved);
      if (previous.key === key && typeof previous.id === "string") return { key, id: previous.id };
    }
    sessionStorage.setItem("capverse:pedido-pendiente", JSON.stringify({ key, id }));
  } catch { /* The mounted checkout still retains its retry ID. */ }
  return { key, id };
}

export function Cart() {
  const items = cart.use();
  const catalogue = useCatalogue();
  const inventory = new Map(catalogue.products.flatMap(cap => (cap.variantes ?? []).map(variant => [variant.id, { cap, variant }] as const)));
  const user = useAccount();
  const [pending, setPending] = useState(false);
  const [message, setMessage] = useState("");
  const [confirmed, setConfirmed] = useState(false);
  const [cartFeedback, setCartFeedback] = useState("");
  const busy = useRef(false);
  const request = useRef<{ key: string; id: string } | null>(null);
  const entries = Object.entries(items).flatMap(([sku, quantity]) => {
    const item = inventory.get(sku);
    return item ? [{ ...item, sku, quantity }] : [];
  });

  async function checkout() {
    if (!user || busy.current || !entries.length) return;
    busy.current = true;
    setPending(true);
    setMessage("");
    setConfirmed(false);
    let lines = entries.map(({ sku, quantity, cap, variant }) => ({ sku, quantity, quote: variant.unitPriceCop ?? cap.precio })).sort((a, b) => a.sku.localeCompare(b.sku));
    const retry = pendingRequest(user.id, lines, request.current);
    if (retry) lines = retry.lines;
    const key = JSON.stringify([user.id, lines]);
    try {
      // A retry must reach the RPC even when the first reservation exhausted stock.
      if (!retry && request.current?.key !== key) {
        const fresh = await catalogue.refresh();
        const current = new Map(fresh.products.flatMap(cap => (cap.variantes ?? []).map(v => [v.id, v] as const)));
        if (fresh.source !== "remote") { setMessage("No se pudo comprobar el inventario. Tu carrito se conserva; inténtalo al recuperar la conexión."); return; }
        if (lines.some(line => { const v = current.get(line.sku); return !v?.disponible || (v.stock ?? 0) < line.quantity || v.unitPriceCop !== line.quote; })) {
          setMessage("Se actualizó el precio o la disponibilidad. Revisa el carrito antes de registrar el pedido."); return;
        }
      }
      if (request.current?.key !== key) request.current = retry ?? rememberRequest(key);
      const { error } = await cloud().rpc("capverse_place_order", { request_id: request.current.id, lines });
      if (error) {
        if (["P0001", "P0002", "22023", "42501"].includes(error.code)) {
          request.current = null;
          try { sessionStorage.removeItem("capverse:pedido-pendiente"); } catch { /* Definitive rejection reserved no stock. */ }
          await catalogue.refresh();
        }
        if (error.code === "P0001") {
          setMessage("Alguna variante ya no tiene unidades suficientes. Revisa las cantidades y vuelve a intentar.");
        } else if (error.code === "P0002") {
          setMessage("El precio cambió en el servidor. El pedido no fue registrado.");
        } else setMessage("No se pudo confirmar el pedido. Puedes reintentar con el mismo carrito.");
        return;
      }
      const purchased = Object.fromEntries(lines.map(({ sku, quantity }) => [sku, quantity]));
      cart.update((current) => Object.fromEntries(Object.entries(current).flatMap(([sku, quantity]) => {
        const remaining = quantity - (purchased[sku] ?? 0);
        return remaining > 0 ? [[sku, remaining]] : [];
      })));
      request.current = null;
      try { sessionStorage.removeItem("capverse:pedido-pendiente"); } catch { /* Order already registered. */ }
      setConfirmed(true);
    } catch {
      setMessage("No se pudo confirmar el pedido. Puedes reintentar con el mismo carrito.");
    } finally {
      busy.current = false;
      setPending(false);
    }
  }

  return <>
    <div className="polish-feedback" role="status">{confirmed ? <>Pedido registrado sin cobro. <Link href="/cuenta">Ver el pedido en mi cuenta ↗</Link></> : cartFeedback}</div>
    {entries.length ? <div className="polish-cart-layout">
      <ul className="cart-list">{entries.map(({ cap, variant, sku, quantity }) => <li key={sku} className="glass cart-row">
        <Image src={variant.imagen} width={96} height={96} alt="" />
        <div><Link href={`/producto/${cap.slug}`}>{cap.nombre}</Link><p>{variant.nombre} · {formatPrice(variant.unitPriceCop ?? cap.precio)} por unidad</p>
          {catalogue.source === "remote" && (!variant.disponible || (variant.stock ?? 0) < quantity) &&
            <p className="polish-stock-note">{variant.stock ? `Solo ${variant.stock} disponibles` : "Agotada"}</p>}
        </div>
        <label className="catalog-field">Cantidad<select disabled={pending} value={quantity} onChange={(event) => {
          setQuantity(sku, Number(event.target.value));
          setCartFeedback("Cantidad actualizada.");
        }}>
          {Array.from({ length: 10 }, (_, i) => <option key={i + 1}>{i + 1}</option>)}
        </select></label>
        <button className="polish-text-button" disabled={pending} aria-label={`Quitar ${cap.nombre} en ${variant.nombre}`} onClick={() => {
          setQuantity(sku, 0);
          setCartFeedback(`${cap.nombre} en ${variant.nombre} se quitó del carrito.`);
        }}>Quitar</button>
      </li>)}</ul>
      <aside className="glass lab-panel commerce-panel cart-summary" aria-labelledby="polish-cart-title" aria-busy={pending}>
        <h2 id="polish-cart-title">Resumen del pedido</h2>
        <p className="polish-cart-total">Total de referencia <strong>{formatPrice(entries.reduce((sum, item) => sum + (item.variant.unitPriceCop ?? item.cap.precio) * item.quantity, 0))}</strong></p>
        {cloudEnabled && user ? <button className="action action--primary" disabled={pending || (catalogue.source !== "remote" && !pendingRequest(user.id, entries.map(({sku, quantity, cap, variant}) => ({sku, quantity, quote: variant.unitPriceCop ?? cap.precio})).sort((a,b) => a.sku.localeCompare(b.sku))))} onClick={() => void checkout()}>
          {pending ? "Registrando pedido…" : "Registrar pedido"}</button> : cloudEnabled
          ? <Link href="/cuenta" className="action action--primary">Iniciar sesión para continuar</Link>
          : <p>El carrito se guarda aquí. Activa Supabase para registrar pedidos.</p>}
        {cloudEnabled && catalogue.source !== "remote" && <div><p>No hay conexión con el catálogo. Conservamos tu carrito y los valores de referencia.</p><button disabled={pending} onClick={() => void catalogue.refresh()}>Reintentar conexión</button></div>}
        {cloudEnabled && <p>El precio y la disponibilidad se confirman al registrar el pedido. No se realiza un cobro.</p>}
        <p className="polish-feedback" role="status">{message}</p>
      </aside>
    </div> : <section className="catalog-empty polish-empty glass"><div><h2>Tu carrito está vacío</h2>
      <p>Elige un color disponible en la ficha de una gorra para añadirlo.</p>
      <Link className="action action--primary" href="/catalogo">Explorar catálogo <span aria-hidden="true">↗</span></Link></div></section>}
  </>;
}
