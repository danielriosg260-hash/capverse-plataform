"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { isHex, rasterData, type LabDesign } from "./design";
import { copyDesign, deleteDesign, listDesigns, putDesign } from "./storage";
import { CollectionEmpty, CollectionLoading } from "../catalogo/CollectionStates";

export function NewDesignLink({ label = "Nuevo diseño" }: { label?: string }) {
  const href = "/personalizar/urban-cap-classic";
  const router = useRouter();
  return <Link className="action action--secondary" href={href} onNavigate={(event) => {
    event.preventDefault();
    router.push(href + "?nuevo=" + crypto.randomUUID());
  }}>{label} ↗</Link>;
}

export function SavedDesigns({ products }: { products: Record<string, { name: string; slug: string; image: string; version: string }> }) {
  const [designs, setDesigns] = useState<LabDesign[]>();
  const [loadFailed, setLoadFailed] = useState(false);
  const [status, setStatus] = useState("");
  const [pending, setPending] = useState(false);
  const [rename, setRename] = useState<{ id: string; name: string }>();
  const [remove, setRemove] = useState<string>();
  useEffect(() => {
    let active = true;
    listDesigns().then((items) => { if (active) setDesigns(items); }).catch(() => {
      if (active) setLoadFailed(true);
    });
    return () => { active = false; };
  }, []);

  async function mutate(message: string, change: () => Promise<unknown>) {
    if (pending) return;
    setPending(true);
    try {
      await change();
      setDesigns(await listDesigns());
      setRename(undefined);
      setRemove(undefined);
      setStatus(message);
    } catch {
      setStatus("No se guardaron los cambios. Comprueba el espacio de almacenamiento o vuelve a intentarlo.");
    } finally { setPending(false); }
  }

  return <>
    <p role="status" className="polish-feedback">{status}</p>
    {loadFailed ? <p className="polish-notice" role="status">No se pudo consultar el almacenamiento local. Recarga la página para intentarlo de nuevo.</p>
    : !designs ? <CollectionLoading label="Consultando diseños locales…" /> : designs.length === 0 ? (
      <CollectionEmpty title="Tu archivo está vacío" action={<NewDesignLink label="Crear mi primer diseño" />}>
        Empieza en Custom Lab. Aquí encontrarás los diseños que guardes en este navegador.
      </CollectionEmpty>
    ) : <><div className="polish-design-toolbar">
      <p className="polish-count">{designs.length} {designs.length === 1 ? "diseño guardado" : "diseños guardados"}</p>
      <NewDesignLink />
    </div><ul className="lab-saved-grid" aria-busy={pending}>
      {[...designs].sort((a, b) => b.updated.localeCompare(a.updated)).map((item) => {
        const product = products[item.productId];
        const preview = rasterData(item.preview, 280_000) ? item.preview : undefined;
        const photo = preview ?? product?.image;
        const compatible = product?.version === item.versionModelo;
        return <li className="lab-saved-card glass" key={item.id}>
          {photo && <div className="lab-saved-image"><Image alt={preview ? "Vista guardada del diseño" : "Imagen conceptual del producto base"}
            src={photo} fill unoptimized sizes="(max-width: 640px) 100vw, 33vw" /></div>}
          <div className="lab-saved-info">
            <p className="eyebrow">{product?.name ?? "Producto de referencia"}</p>
            <h2>{item.name}</h2>
            {!preview && <p className="lab-note">Sin captura del diseño</p>}
            <time dateTime={item.updated}>{new Intl.DateTimeFormat("es-CO", { dateStyle: "medium", timeStyle: "short" }).format(new Date(item.updated))}</time>
            <div className="lab-saved-swatches" aria-label="Colores guardados">
              {[...new Set(Object.values(item.colores))].filter(isHex).map((color) => <span key={color} title={color} style={{ backgroundColor: color }} />)}
            </div>
            <div className="lab-actions">
              {compatible && <Link className="polish-edit-design" href={`/personalizar/${product.slug}?diseno=${encodeURIComponent(item.id)}`}>Editar ↗</Link>}
              <button disabled={pending} type="button" onClick={() => setRename({ id: item.id, name: item.name })}>Renombrar</button>
              <button disabled={pending} type="button" onClick={() => void mutate("Diseño duplicado.", () => putDesign(copyDesign(item)))}>Duplicar</button>
              <button disabled={pending} type="button" onClick={() => setRemove(item.id)}>Eliminar</button>
            </div>
            {rename?.id === item.id && <form className="lab-fields" onSubmit={(event) => {
              event.preventDefault();
              if (rename.name.trim()) void mutate("Diseño renombrado.", () => putDesign({ ...item, name: rename.name.trim(), updated: new Date().toISOString() }));
            }}>
              <label>Nuevo nombre<input required maxLength={60} value={rename.name} onChange={(event) => setRename({ id: item.id, name: event.target.value })} /></label>
              <button type="submit" disabled={pending}>Confirmar nombre</button>
              <button type="button" onClick={() => setRename(undefined)}>Cancelar</button>
            </form>}
            {remove === item.id && <div className="lab-confirm" role="group" aria-label="Confirmación de eliminación">
              <p>¿Eliminar «{item.name}» de este navegador?</p>
              <div className="lab-actions">
                <button type="button" disabled={pending} onClick={() => void mutate("Diseño eliminado.", () => deleteDesign(item.id))}>Confirmar eliminación</button>
                <button type="button" onClick={() => setRemove(undefined)}>Cancelar</button>
              </div>
            </div>}
          </div>
        </li>;
      })}
    </ul></>}
  </>;
}
