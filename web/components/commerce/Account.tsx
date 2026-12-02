"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import Link from "next/link";
import { caps } from "@/data/caps";
import { validDesign } from "@/components/customizer/design";
import { listDesigns, putDesignIfNewer } from "@/components/customizer/storage";
import { cloud, cloudEnabled, useAccount } from "./supabase";
import { syncPreferences } from "./preferences";
import { authFailure } from "./auth-errors";
import { formatPrice } from "@/data/catalogo";

function stableDocument(value: unknown): string {
  if (Array.isArray(value)) return "[" + value.map(stableDocument).join(",") + "]";
  if (value && typeof value === "object") return "{" + Object.entries(value).filter(([, v]) => v !== undefined).sort(([a], [b]) => a.localeCompare(b)).map(([k,v]) => JSON.stringify(k) + ":" + stableDocument(v)).join(",") + "}";
  return JSON.stringify(value) ?? "null";
}

type Order = {
  id: string; created_at: string; total_cop: number;
  items: { sku: string; name: string; quantity: number; unit_price_cop: number }[];
};

export function Account() {
  const user = useAccount();
  const [orders, setOrders] = useState<{ owner: string; rows: Order[]; failed: boolean }>();
  const [register, setRegister] = useState(false);
  const [busy, setBusy] = useState(false);
  const pending = useRef(false);
  const [emailWait, setEmailWait] = useState(0);
  const [status, setStatus] = useState("");
  const owner = user?.id;
  const [recovering, setRecovering] = useState(false);
  const [profile, setProfile] = useState<{ owner: string; name: string }>();
  useEffect(() => {
    if (!emailWait) return;
    const timer = window.setTimeout(() => setEmailWait(value => Math.max(0, value - 1)), 1000);
    return () => window.clearTimeout(timer);
  }, [emailWait]);
  useEffect(() => {
    let active = true;
    function readLinkError() {
      const url = new URL(window.location.href);
      const hash = new URLSearchParams(url.hash.slice(1));
      const code = hash.get("error_code") ?? url.searchParams.get("error_code");
      if (!code && !hash.has("error") && !url.searchParams.has("error")) return;
      queueMicrotask(() => { if (active) setStatus(authFailure({ code }).message); });
      for (const key of ["error", "error_code", "error_description"]) url.searchParams.delete(key);
      window.history.replaceState(window.history.state, "", url.pathname + url.search);
    }
    readLinkError();
    window.addEventListener("hashchange", readLinkError);
    return () => { active = false; window.removeEventListener("hashchange", readLinkError); };
  }, []);
  useEffect(() => {
    if (!owner) return;
    let active = true;
    void cloud().from("capverse_profiles").select("display_name").eq("owner", owner).maybeSingle().then(({ data }) => {
      if (active) setProfile({ owner, name: data?.display_name ?? "" });
    });
    return () => { active = false; };
  }, [owner]);
  useEffect(() => {
    if (!cloudEnabled) return;
    const { data } = cloud().auth.onAuthStateChange((event) => {
      if (event === "PASSWORD_RECOVERY") setRecovering(true);
      if (event === "SIGNED_OUT") setRecovering(false);
    });
    return () => data.subscription.unsubscribe();
  }, []);

  useEffect(() => {
    if (!owner) return;
    let active = true;
    void cloud().from("capverse_orders").select("id, created_at, total_cop, items").order("created_at", { ascending: false })
      .limit(50).then(({ data, error }) => {
        if (active) setOrders({ owner, rows: data ?? [], failed: Boolean(error) });
      });
    return () => { active = false; };
  }, [owner]);

  async function perform(work: () => Promise<string>) {
    if (pending.current) return;
    pending.current = true;
    setBusy(true);
    setStatus("");
    try { setStatus(await work()); }
    catch (error) {
      if (error && typeof error === "object" && "code" in error && error.code === "40001") {
        setStatus("Otro dispositivo modificó este diseño. Duplica tu diseño local antes de recuperar la copia remota.");
      } else {
        const failure = authFailure(error);
        setStatus(failure.message);
        if (failure.emailCooldown) setEmailWait(60);
      }
    }
    finally { pending.current = false; setBusy(false); }
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const email = String(form.get("email")).trim();
    const password = String(form.get("password"));
    const recover = (event.nativeEvent as SubmitEvent).submitter?.getAttribute("value") === "recover";
    if ((recover || register) && emailWait > 0) return;
    if (recover) {
      const field = event.currentTarget.elements.namedItem("email") as HTMLInputElement;
      if (!field.reportValidity()) return;
      void perform(async () => {
        const { error } = await cloud().auth.resetPasswordForEmail(email, { redirectTo: location.origin + "/cuenta" });
        if (error) throw error;
        setEmailWait(60);
        return "Si el correo tiene una cuenta, recibirás un enlace de recuperación.";
      });
      return;
    }
    void perform(async () => {
      const result = register
        ? await cloud().auth.signUp({ email, password, options: { emailRedirectTo: location.origin + "/cuenta" } })
        : await cloud().auth.signInWithPassword({ email, password });
      if (result.error) throw result.error;
      if (register && !result.data.session) setEmailWait(60);
      return register && !result.data.session ? "Revisa tu correo para confirmar la cuenta." : "Sesión iniciada.";
    });
  }

  async function sync(restore: boolean) {
    if (!user) return "Inicia sesión.";
    const local = await listDesigns();
    const { data, error } = await cloud().from("capverse_designs").select("document, revision");
    if (error) throw error;
    const remote = (data ?? []).map((row) => row.document).filter((item) =>
      caps.some((cap) => cap.studio && validDesign(item, cap.id, cap.studio.modelo.version)));
    if (restore) {
      const byId = new Map(local.map((item) => [item.id, item]));
      const incoming = remote.filter((item) => !byId.has(item.id) || Date.parse(item.updated) > Date.parse(byId.get(item.id)!.updated));
      let recovered = 0;
      for (const item of incoming) if (await putDesignIfNewer(item)) recovered++;
      return `${recovered} diseño(s) recuperados en este navegador.`;
    }
    const byId = new Map(remote.map((item) => [item.id, item]));
    if (local.some(item => { const saved = byId.get(item.id); return saved && item.updated === saved.updated && stableDocument(item) !== stableDocument(saved); })) {
      throw { code: "40001" };
    }
    const changed = local.filter((item) => !byId.has(item.id) || Date.parse(item.updated) >= Date.parse(byId.get(item.id).updated));
    for (const item of changed) {
      const { error: syncError } = await cloud().rpc("capverse_save_design_versioned", { design: item, expected_revision: (data ?? []).find(row => row.document?.id === item.id)?.revision ?? 0 });
      if (syncError) throw syncError;
    }
    return `${changed.length} diseño(s) respaldados en tu cuenta.`;
  }

  if (!cloudEnabled) return <div className="catalog-empty glass"><h2>Cuenta sin activar.</h2>
    <p>Configura Supabase para iniciar sesión, respaldar diseños y consultar pedidos. Puedes seguir usando el catálogo y el Custom Lab localmente.</p>
    <Link href="/mis-disenos">Abrir Mis diseños ↗</Link></div>;

  return <>
    <p className="lab-status" role="status">{status}</p>
    {recovering && user && <form method="post" className="glass lab-panel commerce-panel" onSubmit={(event) => {
      event.preventDefault();
      const password = String(new FormData(event.currentTarget).get("newPassword"));
      void perform(async () => {
        const { error } = await cloud().auth.updateUser({ password });
        if (error) throw error;
        setRecovering(false);
        return "Contraseña actualizada.";
      });
    }}>
      <label>Nueva contraseña<input type="password" name="newPassword" minLength={8} required autoComplete="new-password" /></label>
      <button disabled={busy} className="action action--primary">Guardar contraseña</button>
    </form>}
    {!user ? <form method="post" className="glass lab-panel commerce-panel account-panel" onSubmit={submit}>
      <h2>{register ? "Crear cuenta" : "Iniciar sesión"}</h2>
      {emailWait > 0 && <p role="status">Espera {emailWait} s antes de volver a solicitar un correo. El servicio puede seguir aplicando su límite temporal.</p>}
      <label className="catalog-field">Correo electrónico<input type="email" name="email" autoComplete="email" required /></label>
      <label className="catalog-field">Contraseña<input type="password" name="password" minLength={register ? 8 : undefined} autoComplete={register ? "new-password" : "current-password"} required /></label>
      <div className="lab-actions">
        <button name="action" value="recover" disabled={busy || emailWait > 0} formNoValidate>Recuperar contraseña</button>
        <button className="action action--primary" disabled={busy || (register && emailWait > 0)}>{register ? "Registrarme" : "Entrar"}</button>
        <button type="button" disabled={busy} onClick={() => { setRegister(!register); setStatus(""); }}>{register ? "Ya tengo cuenta" : "Crear una cuenta"}</button>
      </div>
    </form> : <>
      <div className="glass lab-panel commerce-panel account-panel">
        <h2>{user.email ?? "Mi cuenta CAPVERSE"}</h2>
        <form key={profile?.owner === user.id ? profile.name : user.id} onSubmit={(event) => {
          event.preventDefault();
          const display_name = String(new FormData(event.currentTarget).get("displayName")).trim();
          void perform(async () => {
            const { error } = await cloud().from("capverse_profiles").upsert({ owner: user.id, display_name });
            if (error) throw error;
            setProfile({ owner: user.id, name: display_name });
            return "Nombre de perfil guardado.";
          });
        }}>
          <label>Nombre de perfil<input name="displayName" defaultValue={profile?.owner === user.id ? profile.name : ""} maxLength={80} required autoComplete="nickname" /></label>
          <button disabled={busy}>Guardar nombre</button>
        </form>
        <p>Respalda o recupera tus diseños. Se conserva la versión más reciente. Favoritos y carrito se combinan al solicitarlo; las eliminaciones son locales.</p>
        <div className="lab-actions">
          <button disabled={busy} onClick={() => void perform(() => syncPreferences(user.id, false))}>Respaldar favoritos y carrito</button>
          <button disabled={busy} onClick={() => void perform(() => syncPreferences(user.id, true))}>Recuperar favoritos y carrito</button>
          <button disabled={busy} onClick={() => void perform(() => sync(false))}>Respaldar diseños</button>
          <button disabled={busy} onClick={() => void perform(() => sync(true))}>Recuperar diseños</button>
          <button disabled={busy} onClick={() => void perform(async () => {
            const { error } = await cloud().auth.signOut();
            if (error) throw error;
            return "Sesión cerrada.";
          })}>Cerrar sesión</button>
        </div>
      </div>
      <section aria-labelledby="orders-heading" className="commerce-panel account-orders">
        <h2 id="orders-heading">Mis pedidos</h2>
        {!orders || orders.owner !== owner ? <p role="status">Cargando pedidos…</p> : orders.failed ? <p role="status">No se pudieron consultar los pedidos.</p>
          : orders.rows.length ? <ul className="cart-list">{orders.rows.map((order) => <li className="lab-panel glass" key={order.id}>
            <h3>Pedido {order.id.slice(0, 8)} · {formatPrice(order.total_cop)}</h3>
            <time dateTime={order.created_at}>{new Date(order.created_at).toLocaleDateString("es-CO")}</time>
            <ul>{order.items.map((item) => <li key={item.sku}>{item.quantity} × {item.name} · {formatPrice(item.unit_price_cop)} por unidad</li>)}</ul>
          </li>)}</ul> : <p>Aún no tienes pedidos.</p>}
      </section>
    </>}
  </>;
}
