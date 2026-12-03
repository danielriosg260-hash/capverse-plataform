"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import type { CapStudio } from "@/types/cap";
import type { StudioActions } from "../studio/ProductStudio";
import { applyPreset, makeDesign, presets, partViews, surprise, validDesign, type LabDesign, type LabPart } from "./design";
import { GraphicEditor, type GraphicKind } from "./GraphicEditor";
import { PartPanel, PresetPanel } from "./LabPanels";
import { download, getDesign, putDesign } from "./storage";
import { normalizeRaster } from "./raster";

const Studio = dynamic(() => import("../studio/ProductStudio"), { ssr: false,
  loading: () => <p className="studio-chunk-loading" role="status">Cargando Custom Lab…</p>,
});
const MAX_HISTORY = 32;
type History = { before: LabDesign[]; now: LabDesign; after: LabDesign[]; group?: string; time?: number };
type Tool = "Piezas" | "Gráficos" | "Estilos";
const tools: Tool[] = ["Piezas", "Gráficos", "Estilos"];

function readThumbnail(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(blob);
  });
}

type LabProps = { studio: CapStudio; productId: string; productName: string; slug: string };

export function CustomLab(props: LabProps) {
  const params = useSearchParams();
  return <LabEditor key={params.get("nuevo") ?? "lab"} {...props} id={params.get("diseno")} />;
}

function LabEditor({ studio, productId, productName, slug, id }: LabProps & { id: string | null }) {
  const params = useSearchParams();
  const initialColor = params.get("color");
  const [history, setHistory] = useState<History>(() => {
    const initial = makeDesign(productId, studio);
    if (initialColor && /^#[\da-f]{6}$/i.test(initialColor)) initial.colores.corona = initialColor;
    return { before: [], now: initial, after: [] };
  });
  const [tool, setTool] = useState<Tool>("Piezas");
  const [part, setPart] = useState<LabPart>("corona");
  const [kind, setKind] = useState<GraphicKind>("text");
  const [auto, setAuto] = useState(true);
  const [recent, setRecent] = useState<string[]>([]);
  const [status, setStatus] = useState("");
  const [busy, setBusy] = useState(false);
  const [resolvedId, setResolvedId] = useState<string | null>(null);
  const busyRef = useRef(false);
  const loadedId = useRef<string | null>(null);
  const actions = useRef<StudioActions>(null);
  const design = history.now;
  const loading = Boolean(id && id !== resolvedId && id !== design.id);

  useEffect(() => {
    if (!id || loadedId.current === id) return;
    let current = true;
    getDesign(id).then((saved) => {
      if (!current) return;
      setResolvedId(id);
      if (!validDesign(saved, productId, studio.modelo.version)) {
        setStatus("Este diseño no está guardado en este navegador o utiliza otro modelo.");
        return;
      }
      loadedId.current = id;
      setHistory({ before: [], now: saved, after: [] });
      setStatus("Diseño recuperado.");
    }).catch(() => {
      if (current) {
        setResolvedId(id);
        setStatus("No se pudo abrir el almacenamiento local.");
      }
    });
    return () => { current = false; };
  }, [id, productId, studio.modelo.version]);

  function edit(change: (draft: LabDesign) => LabDesign, group?: string) {
    const time = performance.now();
    setHistory((old) => {
      const next = change(old.now);
      if (next === old.now) return old;
      const merge = group && group === old.group && time - (old.time ?? 0) < 650;
      return { before: merge ? old.before : [...old.before, old.now].slice(-MAX_HISTORY),
        now: { ...next, preview: undefined }, after: [], group, time };
    });
  }

  function undo() {
    setHistory((old) => {
      const previous = old.before.at(-1);
      return previous ? { before: old.before.slice(0, -1), now: previous, after: [old.now, ...old.after] } : old;
    });
  }

  function redo() {
    setHistory((old) => {
      const next = old.after[0];
      return next ? { before: [...old.before, old.now], now: next, after: old.after.slice(1) } : old;
    });
  }

  async function task(work: () => Promise<void>) {
    if (busyRef.current) return;
    busyRef.current = true;
    setBusy(true);
    setStatus("");
    try { await work(); }
    catch (error) {
      setStatus(error instanceof DOMException && error.name === "QuotaExceededError"
        ? "El almacenamiento está lleno. Exporta el diseño JSON antes de liberar espacio."
        : error instanceof Error ? error.message : "La operación no se completó.");
    } finally { busyRef.current = false; setBusy(false); }
  }

  function selectTool(next: Tool) {
    setTool(next);
    if (next === "Gráficos" && auto) actions.current?.focus("bordado");
  }

  function selectPart(next: LabPart) {
    setPart(next);
    if (auto) actions.current?.focus(partViews[next]);
  }

  function capture(type: "image/png" | "image/webp") {
    return actions.current?.capture(type) ?? Promise.reject(Error("El visor todavía no está listo."));
  }

  function save() {
    void task(async () => {
      const name = design.name.trim();
      if (!name) throw Error("Escribe un nombre para el diseño.");
      let preview = design.preview;
      try {
        const image = await readThumbnail(await capture("image/webp"));
        if (image.length <= 280_000) preview = image;
      } catch { /* A design can be saved without WebGL. */ }
      const saved = { ...design, name, updated: new Date().toISOString(), preview };
      await putDesign(saved);
      loadedId.current = saved.id;
      const url = new URL(window.location.href);
      url.searchParams.set("diseno", saved.id);
      window.history.replaceState(null, "", url);
      setHistory((old) => old.now === design ? { ...old, now: saved } : old);
      setStatus(preview ? "Diseño guardado en este navegador." : "Diseño guardado sin miniatura.");
    });
  }

  function importDesign(file: File) {
    void task(async () => {
      if (file.size > 700_000) throw Error("El archivo JSON supera 700 KB.");
      let value: unknown;
      try { value = JSON.parse(await file.text()); } catch { throw Error("El archivo no contiene JSON válido."); }
      if (!validDesign(value, productId, studio.modelo.version)) throw Error("El diseño es incompatible o contiene valores fuera de los límites.");
      const image = value.graphics.image;
      const inline = image ? await normalizeRaster(await (await fetch(image.src)).blob()) : undefined;
      const date = new Date().toISOString();
      edit(() => ({
        ...value, id: crypto.randomUUID(), created: date, updated: date, preview: undefined,
        graphics: { ...value.graphics, image: image && inline ? { ...image, src: inline } : undefined },
      }));
      setStatus("Diseño importado. Guárdalo para conservarlo en Mis diseños.");
    });
  }

  return (
    <main id="contenido" tabIndex={-1} className="editorial-page shell lab-page">
      <div className="lab-top">
        <Link className="catalog-back" href={"/producto/" + slug}>← Ficha del producto</Link>
        <Link className="catalog-back" href="/mis-disenos">Mis diseños ↗</Link>
      </div>
      <header className="lab-title">
        <p className="eyebrow">CAPVERSE / {productName}</p>
        <h1>Custom<span> Lab.</span></h1>
      </header>
      {loading ? <p role="status">Abriendo diseño guardado…</p> : <div className="lab-layout">
        <div className="lab-view" id="visor-lab"><Studio studio={studio} name={productName} customDesign={design} highlight={tool === "Piezas" ? part : undefined} actions={actions} /></div>
        <div className="lab-panel glass">
          <a className="lab-view-jump" href="#visor-lab">Ver el modelo ↑</a>
          <div className="lab-tabs" role="group" aria-label="Herramientas del Lab">
            {tools.map((item) => <button key={item} type="button" aria-pressed={tool === item} onClick={() => selectTool(item)}>{item}</button>)}
          </div>
          <div className="lab-tool" key={tool}>
            {tool === "Piezas" && <PartPanel studio={studio} part={part} select={selectPart} design={design} recent={recent} auto={auto} setAuto={setAuto}
              color={(value, group) => {
                edit((old) => old.colores[part] === value ? old : { ...old, colores: { ...old.colores, [part]: value } }, group);
                setRecent((old) => [value, ...old.filter((item) => item !== value)].slice(0, 5));
              }}
              finish={(value) => edit((old) => {
                const next = { ...old.acabados };
                if (value) next[part] = value; else delete next[part];
                return { ...old, acabados: next };
              })} />}
            {tool === "Gráficos" && <>
              <div className="lab-parts" role="group" aria-label="Elementos gráficos">
                {([["text", "Texto"], ["patch", "Parche"], ["image", "Imagen"]] as const).map(([key, label]) =>
                  <button key={key} type="button" aria-pressed={kind === key} onClick={() => setKind(key)}>{label}</button>)}
              </div>
              <GraphicEditor kind={kind} graphics={design.graphics} busy={busy} report={setStatus} upload={(work) => void task(work)}
                change={(graphics, group) => edit((old) => ({ ...old, graphics: typeof graphics === "function" ? graphics(old.graphics) : graphics }), group)} />
              <p className="lab-note">La corona tiene tres zonas para evitar cruces. Al aplicar un gráfico se oculta el bordado original. El relieve es una simulación visual.</p>
            </>}
            {tool === "Estilos" && <PresetPanel select={(index) => edit((old) => applyPreset(old, presets[index]))} random={() => edit(surprise)} />}
          </div>
          <div className="lab-save">
            <div className="lab-actions" role="group" aria-label="Historial">
              <button type="button" disabled={busy} onClick={() => {
                loadedId.current = null;
                const url = new URL(window.location.href);
                url.searchParams.delete("diseno");
                window.history.replaceState(null, "", url);
                setHistory({ now: makeDesign(productId, studio), before: [], after: [] });
                setStatus("Nuevo diseño.");
              }}>Nuevo diseño</button>
              <button type="button" onClick={undo} disabled={!history.before.length}>Deshacer</button>
              <button type="button" onClick={redo} disabled={!history.after.length}>Rehacer</button>
              <button type="button" onClick={() => edit((old) => {
                const original = makeDesign(productId, studio);
                return { ...old, colores: original.colores, acabados: {}, graphics: {} };
              })}>Restablecer original</button>
            </div>
            <div className="lab-fields">
              <label>Nombre del diseño<input maxLength={60} value={design.name}
                onChange={(e) => edit((old) => ({ ...old, name: e.target.value }), "name")} /></label>
              <button type="button" className="action action--primary" disabled={busy} onClick={save}>Guardar diseño</button>
            </div>
            <div className="lab-actions">
              <button type="button" disabled={busy} onClick={() => void task(async () => {
                download(await capture("image/png"), "capverse-" + slug + ".png");
                setStatus("Captura PNG preparada.");
              })}>Descargar PNG</button>
              <button type="button" onClick={() => {
                if (!design.name.trim()) { setStatus("Escribe un nombre antes de exportar."); return; }
                const value = { ...design, name: design.name.trim(), preview: undefined, updated: new Date().toISOString() };
                download(new Blob([JSON.stringify(value, null, 2)], { type: "application/json" }), "capverse-" + slug + ".json");
                setStatus("Configuración JSON exportada.");
              }}>Exportar JSON</button>
              <label className="lab-upload">Importar JSON<input type="file" accept=".json,application/json" disabled={busy} onChange={(e) => {
                const file = e.target.files?.[0]; e.target.value = ""; if (file) importDesign(file);
              }} /></label>
            </div>
            <p className="lab-status" role="status" aria-live="polite">{status}</p>
          </div>
        </div>
      </div>}
    </main>
  );
}
