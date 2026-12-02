"use client";

import Image from "next/image";
import Link from "next/link";
import { formatPrice } from "@/data/catalogo";
import { useRef, useState } from "react";
import { cart, inventory, setQuantity } from "./store";
import { cloud, cloudEnabled, useAccount } from "./supabase";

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
  const user = useAccount();
  const [pending, setPending] = useState(false);
  const [message, setMessage] = useState("");
  const [confirmed, setConfirmed] = useState(false);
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
    const lines = entries.map(({ sku, quantity, cap }) => ({ sku, quantity, quote: cap.precio })).sort((a, b) => a.sku.localeCompare(b.sku));
    const key = JSON.stringify([user.id, lines]);
    try {
      if (request.current?.key !== key) request.current = rememberRequest(key);
      const { error } = await cloud().rpc("capverse_place_order", { request_id: request.current.id, lines });
      if (error) {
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
    {confirmed && <p role="status">Pedido registrado. Consulta el detalle en <Link href="/cuenta">tu cuenta</Link>.</p>}
    {entries.length ? <>
      <ul className="cart-list">{entries.map(({ cap, variant, sku, quantity }) => <li key={sku} className="glass cart-row">
        <Image src={variant.imagen} width={96} height={96} alt="" />
        <div><Link href={`/producto/${cap.slug}`}>{cap.nombre}</Link><p>{variant.nombre} · {formatPrice(cap.precio)}</p></div>
        <label className="catalog-field">Cantidad<select disabled={pending} value={quantity} onChange={(event) => setQuantity(sku, Number(event.target.value))}>
          {Array.from({ length: 10 }, (_, i) => <option key={i + 1}>{i + 1}</option>)}
        </select></label>
        <button disabled={pending} onClick={() => setQuantity(sku, 0)}>Quitar</button>
      </li>)}</ul>
      <div className="glass lab-panel commerce-panel cart-summary">
        <p>Total de referencia <strong>{formatPrice(entries.reduce((sum, item) => sum + item.cap.precio * item.quantity, 0))}</strong></p>
        {cloudEnabled && user ? <button className="action action--primary" disabled={pending} onClick={() => void checkout()}>
          {pending ? "Registrando pedido…" : "Registrar pedido"}</button> : cloudEnabled
          ? <Link href="/cuenta" className="action action--primary">Iniciar sesión para continuar</Link>
          : <p>El carrito se guarda aquí. Activa Supabase para registrar pedidos.</p>}
        {cloudEnabled && <p>El precio y la disponibilidad se confirman al registrar el pedido. No se realiza un cobro.</p>}
        <p role="status">{message}</p>
      </div>
    </> : <div className="catalog-empty glass"><h2>Tu carrito está vacío.</h2><Link href="/catalogo">Explorar catálogo ↗</Link></div>}
  </>;
}
