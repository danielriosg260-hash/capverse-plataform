"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import Image from "next/image";
import Link from "next/link";
import type { User } from "@supabase/supabase-js";
import { caps } from "@/data/caps";
import { rasterData, validDesign, type LabDesign } from "@/components/customizer/design";
import { listDesigns, putDesignIfNewer } from "@/components/customizer/storage";
import { useFavorites } from "@/components/catalogo/favorites";
import { cloud, cloudEnabled } from "./supabase";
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

type AccessMode = "login" | "register" | "recover";
type FeedbackArea = "access" | "profile" | "backup";

const accessCopy = {
  login: { title: "Iniciar sesión", description: "Accede a tu perfil, tus pedidos y tus respaldos.", action: "Entrar" },
  register: { title: "Crear cuenta", description: "Crea tu perfil y confirma tu correo para acceder al Member Hub.", action: "Registrarme" },
  recover: { title: "Recuperar contraseña", description: "Te enviaremos un enlace para que puedas elegir una contraseña nueva.", action: "Enviar enlace" },
};

export function Account() {
  const [user, setUser] = useState<User | null>();
  const [orders, setOrders] = useState<{ owner: string; rows: Order[]; failed: boolean }>();
  const [mode, setMode] = useState<AccessMode>("login");
  const [email, setEmail] = useState("");
  const [busy, setBusy] = useState(false);
  const pending = useRef(false);
  const [emailWait, setEmailWait] = useState(0);
  const [status, setStatus] = useState("");
  const [feedbackArea, setFeedbackArea] = useState<FeedbackArea>("access");
  const [recovering, setRecovering] = useState(false);
  const heading = useRef<HTMLHeadingElement>(null);
  const screen = user === undefined ? "loading" : user ? (recovering ? "reset" : "hub") : mode;
  const previousScreen = useRef(screen);
  const owner = user?.id;
  const [profile, setProfile] = useState<{ owner: string; name: string }>();
  const [designs, setDesigns] = useState<{ owner: string; rows: LabDesign[]; failed: boolean }>();
  const [designRefresh, refreshDesigns] = useState(0);
  const favoriteIds = useFavorites();
  const favorites = caps.filter((cap) => favoriteIds.includes(cap.id));

  useEffect(() => {
    if (previousScreen.current !== "loading" && previousScreen.current !== screen) heading.current?.focus();
    previousScreen.current = screen;
  }, [screen]);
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
      queueMicrotask(() => {
        if (!active) return;
        setFeedbackArea("access");
        setStatus(authFailure({ code }).message);
      });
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
    const { data } = cloud().auth.onAuthStateChange((event, session) => {
      setUser(session?.user ?? null);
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

  useEffect(() => {
    if (!owner || recovering) return;
    const designOwner = owner;
    let active = true;
    function read() {
      void listDesigns().then(
        (rows) => { if (active) setDesigns({ owner: designOwner, rows, failed: false }); },
        () => { if (active) setDesigns({ owner: designOwner, rows: [], failed: true }); },
      );
    }
    read();
    window.addEventListener("focus", read);
    return () => { active = false; window.removeEventListener("focus", read); };
  }, [owner, recovering, designRefresh]);

  async function perform(area: FeedbackArea, work: () => Promise<string>) {
    if (pending.current) return;
    pending.current = true;
    setBusy(true);
    setFeedbackArea(area);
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

  function changeMode(next: AccessMode) {
    if (next === mode) return;
    setMode(next);
    setStatus("");
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const email = String(form.get("email")).trim();
    const password = String(form.get("password"));
    if (mode !== "login" && emailWait > 0) return;
    if (mode === "recover") {
      void perform("access", async () => {
        const { error } = await cloud().auth.resetPasswordForEmail(email, { redirectTo: location.origin + "/cuenta" });
        if (error) throw error;
        setEmailWait(60);
        return "Si el correo tiene una cuenta, recibirás un enlace de recuperación.";
      });
      return;
    }
    void perform("access", async () => {
      const result = mode === "register"
        ? await cloud().auth.signUp({ email, password, options: { emailRedirectTo: location.origin + "/cuenta" } })
        : await cloud().auth.signInWithPassword({ email, password });
      if (result.error) throw result.error;
      if (mode === "register" && !result.data.session) {
        setEmailWait(60);
        return "Revisa tu correo para confirmar la cuenta.";
      }
      return "";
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
      try {
        for (const item of incoming) if (await putDesignIfNewer(item)) recovered++;
      } finally {
        refreshDesigns(value => value + 1);
      }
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

  const name = profile?.owner === owner ? profile?.name : "";
  const initials = (name || user?.email?.split("@")[0] || "CV")
    .split(/[\s._-]+/).filter(Boolean).slice(0, 2).map(word => Array.from(word)[0]).join("").toLocaleUpperCase("es-CO");
  const currentOrders = orders?.owner === owner ? orders : undefined;
  const localDesigns = designs?.owner === owner ? designs : undefined;
  const recentDesigns = localDesigns && [...localDesigns.rows].sort((a, b) => b.updated.localeCompare(a.updated)).slice(0, 3);
  const copy = accessCopy[mode];

  function feedback(area: FeedbackArea) {
    return <p className="memberFeedback" role="status" aria-atomic="true">{feedbackArea === area ? status : ""}</p>;
  }

  if (!cloudEnabled) return <section className="memberUnavailable">
    <p className="memberLabel">CAPVERSE MEMBER HUB</p>
    <h1>Cuenta sin activar</h1>
    <p>El acceso a la cuenta no está disponible. Tus diseños locales siguen en este navegador.</p>
    <Link className="memberLink" href="/mis-disenos">Abrir Mis diseños <span aria-hidden="true">↗</span></Link>
  </section>;

  if (!user || recovering) return <div className="memberAccess">
    <div className="memberEditorial">
      <Image src="/editorial/hero.jpg" alt="" fill preload sizes="(max-width: 760px) 100vw, 62vw" />
      <div className="memberEditorialCopy">
        <span className="memberEditorialTag"><i aria-hidden="true" /> CAPVERSE</span>
        <p>MEMBER<br /><em>HUB.</em></p>
        <span className="memberEditorialCaption">Tus pedidos, favoritos y diseños</span>
      </div>
    </div>
    <section className="memberAccessPanel" aria-labelledby="account-access-title">
      <div className="memberAccessContent">
        <p className="memberLabel">MI CUENTA</p>
        {user === undefined ? <>
          <h1 id="account-access-title">Cargando cuenta</h1>
          <p className="memberMuted" role="status">Consultando tu sesión…</p>
        </> : recovering && user ? <>
          <h1 id="account-access-title" ref={heading} tabIndex={-1}>Nueva contraseña</h1>
          <p className="memberMuted">Elige una contraseña de al menos 8 caracteres.</p>
          <form method="post" className="memberForm" onSubmit={(event) => {
            event.preventDefault();
            const password = String(new FormData(event.currentTarget).get("newPassword"));
            void perform("access", async () => {
              const { error } = await cloud().auth.updateUser({ password });
              if (error) throw error;
              setFeedbackArea("profile");
              setRecovering(false);
              return "Contraseña actualizada.";
            });
          }}>
            <label>Nueva contraseña<input type="password" name="newPassword" minLength={8} required autoComplete="new-password" /></label>
            <button disabled={busy} className="memberPrimary">Guardar contraseña <span aria-hidden="true">↗</span></button>
          </form>
          {feedback("access")}
        </> : <>
          <div className="memberModes" role="group" aria-label="Acceso a la cuenta">
            <button type="button" aria-pressed={mode === "login"} disabled={busy} onClick={() => changeMode("login")}>Iniciar sesión</button>
            <button type="button" aria-pressed={mode === "register"} disabled={busy} onClick={() => changeMode("register")}>Crear cuenta</button>
          </div>
          <h1 id="account-access-title" ref={heading} tabIndex={-1}>{copy.title}</h1>
          <p className="memberMuted">{copy.description}</p>
          <form method="post" className="memberForm" onSubmit={submit} aria-busy={busy}>
            <label>Correo electrónico<input type="email" name="email" value={email} onChange={event => setEmail(event.target.value)}
              placeholder="tu@correo.com" autoComplete="email" required /></label>
            {mode !== "recover" && <label>Contraseña
              <input key={mode} type="password" name="password" minLength={mode === "register" ? 8 : undefined}
                autoComplete={mode === "register" ? "new-password" : "current-password"}
                aria-describedby={mode === "register" ? "member-password-hint" : undefined} required />
              {mode === "register" && <small id="member-password-hint">Mínimo 8 caracteres.</small>}
            </label>}
            {mode === "login" && <button className="memberTextButton" type="button" disabled={busy}
              onClick={() => changeMode("recover")}>¿Olvidaste tu contraseña?</button>}
            <button className="memberPrimary" disabled={busy || (mode !== "login" && emailWait > 0)}>
              {busy ? "Un momento…" : copy.action} <span aria-hidden="true">↗</span>
            </button>
            {mode === "recover" && <button className="memberTextButton" type="button" disabled={busy}
              onClick={() => changeMode("login")}>← Volver a iniciar sesión</button>}
          </form>
          {emailWait > 0 && mode !== "login" && <p className="memberHint">Espera {emailWait} s antes de volver a solicitar un correo.</p>}
          {feedback("access")}
        </>}
      </div>
    </section>
  </div>;

  return <div className="memberHub">
    <header className="memberHero">
      <div className="memberHeroArt"><Image src="/editorial/stitch-detail.webp" alt="" fill sizes="(max-width: 760px) 100vw, 55vw" /></div>
      <div className="memberHeroCopy">
        <p className="memberLabel">CAPVERSE MEMBER HUB</p>
        <h1 ref={heading} tabIndex={-1}>{name ? <>Hola, <em>{name}</em></> : "Mi cuenta"}</h1>
        <p>Consulta tus pedidos y conserva una copia de tus diseños.</p>
      </div>
      <a href="#member-profile" className="memberHeroLink">Editar perfil <span aria-hidden="true">↘</span></a>
    </header>

    <div className="memberDashboard">
      <section id="member-profile" aria-labelledby="member-profile-title" className="memberProfile">
        <div className="memberIdentity">
          <span className="memberAvatar" aria-hidden="true">{initials}</span>
          <div>
            <h2 id="member-profile-title">Mi perfil</h2>
            <p className="memberEmail">{user.email}</p>
          </div>
        </div>
        <form key={profile?.owner === user.id ? profile.name : user.id} className="memberForm" method="post" onSubmit={(event) => {
          event.preventDefault();
          const display_name = String(new FormData(event.currentTarget).get("displayName")).trim();
          void perform("profile", async () => {
            const { error } = await cloud().from("capverse_profiles").upsert({ owner: user.id, display_name });
            if (error) throw error;
            setProfile({ owner: user.id, name: display_name });
            return "Nombre de perfil guardado.";
          });
        }}>
          <label>Nombre de perfil<input name="displayName" defaultValue={name} maxLength={80} required autoComplete="nickname" /></label>
          <button disabled={busy} className="memberSecondary">Guardar nombre</button>
        </form>
        {feedback("profile")}
        <button className="memberSignOut" disabled={busy} onClick={() => void perform("profile", async () => {
          const { error } = await cloud().auth.signOut();
          if (error) throw error;
          setMode("login");
          setFeedbackArea("access");
          return "Sesión cerrada.";
        })}>Cerrar sesión <span aria-hidden="true">↗</span></button>
      </section>

      <section aria-labelledby="orders-heading" className="memberOrders">
        <header className="memberSectionHead">
          <p className="memberLabel">HISTORIAL</p>
          <h2 id="orders-heading">Mis pedidos</h2>
        </header>
        {!currentOrders ? <p role="status" className="memberMuted">Cargando pedidos…</p>
          : currentOrders.failed ? <p role="status" className="memberMuted">No se pudieron consultar los pedidos. Recarga la página para intentarlo de nuevo.</p>
          : currentOrders.rows.length ? <ul className="memberOrderList">{currentOrders.rows.map(order => <li key={order.id}>
            <div><h3>Pedido {order.id.slice(0, 8)}</h3><strong>{formatPrice(order.total_cop)}</strong></div>
            <time dateTime={order.created_at}>{new Date(order.created_at).toLocaleDateString("es-CO")}</time>
            <ul>{order.items.map(item => <li key={item.sku}>{item.quantity} × {item.name} · {formatPrice(item.unit_price_cop)} por unidad</li>)}</ul>
          </li>)}</ul> : <div className="memberOrderEmpty">
            <span className="memberReceipt" aria-hidden="true"><i /></span>
            <div><h3>Aún no tienes pedidos</h3><p>Cuando registres un pedido, podrás consultar aquí su importe y los productos.</p>
              <Link className="memberLink" href="/catalogo">Explorar catálogo <span aria-hidden="true">↗</span></Link></div>
          </div>}
      </section>

      <section aria-labelledby="member-favorites-title" className="memberCollection">
        <header className="memberSectionHead">
          <p className="memberLabel">EN ESTE NAVEGADOR</p>
          <h2 id="member-favorites-title">Favoritos <span>{favorites.length}</span></h2>
        </header>
        {favorites.length ? <ul className="memberPreviewList">{favorites.slice(0, 3).map(cap => <li key={cap.id}>
          <Link href={`/producto/${cap.slug}`}><Image src={cap.imagenEditorial ?? cap.imagenes[0]} alt="" width={52} height={48} unoptimized />
            <span>{cap.nombre}</span><span aria-hidden="true">↗</span></Link>
        </li>)}</ul> : <p className="memberMuted">Guarda las gorras que te interesan para volver a ellas cuando quieras.</p>}
        <Link className="memberLink" href={favorites.length ? "/favoritos" : "/catalogo"}>{favorites.length ? "Ver favoritos" : "Buscar gorras"} <span aria-hidden="true">↗</span></Link>
      </section>

      <section aria-labelledby="member-designs-title" className="memberCollection">
        <header className="memberSectionHead">
          <p className="memberLabel">EN ESTE NAVEGADOR</p>
          <h2 id="member-designs-title">Mis diseños {localDesigns && !localDesigns.failed && <span>{localDesigns.rows.length}</span>}</h2>
        </header>
        {!localDesigns ? <p role="status" className="memberMuted">Cargando diseños…</p>
          : localDesigns.failed ? <p role="status" className="memberMuted">No se pudieron consultar los diseños locales.</p>
          : recentDesigns?.length ? <ul className="memberPreviewList">{recentDesigns.map(design => <li key={design.id}>
            {rasterData(design.preview, 280_000)
              ? <Image src={design.preview!} alt="" width={52} height={48} unoptimized />
              : <span className="memberDesignMark" aria-hidden="true">◇</span>}
            <span>{design.name}</span>
          </li>)}</ul> : <p className="memberMuted">Tus diseños aparecerán aquí cuando los guardes en Custom Lab.</p>}
        <Link className="memberLink" href="/mis-disenos">Abrir Mis diseños <span aria-hidden="true">↗</span></Link>
      </section>
    </div>

    <section className="memberBackup" aria-labelledby="member-backup-title" aria-busy={busy}>
      <div className="memberSectionHead">
        <p className="memberLabel">ENTRE DISPOSITIVOS</p>
        <h2 id="member-backup-title">Respaldo y recuperación</h2>
        <p className="memberMuted">Respalda desde este navegador o recupera lo que guardaste en tu cuenta.</p>
      </div>
      <div className="memberBackupRows">
        <div className="memberBackupRow">
          <div><h3>Favoritos y carrito</h3><p>Se combinan favoritos y se conserva la mayor cantidad por variante. Las eliminaciones son locales.</p></div>
          <div className="memberBackupActions" role="group" aria-label="Favoritos y carrito">
            <button className="memberSecondary" disabled={busy} onClick={() => void perform("backup", () => syncPreferences(user.id, false))}>Respaldar <span aria-hidden="true">↑</span></button>
            <button className="memberSecondary" disabled={busy} onClick={() => void perform("backup", () => syncPreferences(user.id, true))}>Recuperar <span aria-hidden="true">↓</span></button>
          </div>
        </div>
        <div className="memberBackupRow">
          <div><h3>Diseños del Custom Lab</h3><p>Se conserva la versión más reciente de cada diseño.</p></div>
          <div className="memberBackupActions" role="group" aria-label="Diseños del Custom Lab">
            <button className="memberSecondary" disabled={busy} onClick={() => void perform("backup", () => sync(false))}>Respaldar <span aria-hidden="true">↑</span></button>
            <button className="memberSecondary" disabled={busy} onClick={() => void perform("backup", () => sync(true))}>Recuperar <span aria-hidden="true">↓</span></button>
          </div>
        </div>
      </div>
      {feedback("backup")}
    </section>
  </div>;
}
