"use client";

import { fonts, patches, placement, type Graphics, type Placement } from "./design";
import { normalizeRaster } from "./raster";

export type GraphicKind = keyof Graphics;
const defaultText = { ...placement, value: "", mode: "iniciales", font: "sans", color: "#e1dfd4", align: "center" } as const;
const defaultPatch = { ...placement, shape: "estrella", color: "#d7f874" } as const;

function PlacementControls({ item, change }: { item: Placement; change: (placement: Placement) => void }) {
  const ranges = [
    ["x", "Horizontal", -1, 1, .05], ["y", "Vertical", -1, 1, .05],
    ["size", "Tamaño", .55, 1.35, .05], ["angle", "Rotación", -25, 25, 1],
  ] as const;
  return <div className="lab-range-grid">{ranges.map(([key, label, min, max, step]) => (
    <label key={key}>{label}
      <output>{key === "angle" ? item[key] + "°" : item[key]}</output>
      <input type="range" min={min} max={max} step={step} value={item[key]} onChange={(e) => change({ ...item, [key]: Number(e.target.value) })} />
    </label>
  ))}</div>;
}

export function GraphicEditor({ kind, graphics, change, report, upload, busy }: {
  kind: GraphicKind; graphics: Graphics; change: (value: Graphics | ((old: Graphics) => Graphics), group?: string) => void;
  report: (message: string) => void; upload: (work: () => Promise<void>) => void; busy: boolean;
}) {
  const text = graphics.text ?? defaultText;
  const patch = graphics.patch ?? defaultPatch;
  const item = graphics[kind];
  return (
    <div className="lab-graphic-editor">
      {kind === "text" && <>
        <div className="lab-fields">
          <label>Tipo de texto<select value={text.mode} onChange={(e) => {
            const mode = e.target.value as typeof text.mode;
            change({ ...graphics, text: { ...text, mode, value: text.value.slice(0, mode === "iniciales" ? 4 : 22) } });
          }}><option value="iniciales">Iniciales</option><option value="texto">Texto corto</option></select></label>
          <label>{text.mode === "iniciales" ? "Iniciales" : "Texto"}<input value={text.value} maxLength={text.mode === "iniciales" ? 4 : 22}
            placeholder={text.mode === "iniciales" ? "CV" : "Tu texto"} onChange={(e) => change({ ...graphics, text: { ...text, value: e.target.value } }, "text")} /></label>
          <label>Fuente<select value={text.font} onChange={(e) => change({ ...graphics, text: { ...text, font: e.target.value as keyof typeof fonts } })}>
            <option value="sans">Sans</option><option value="serif">Serif</option><option value="mono">Monoespaciada</option>
          </select></label>
          <label>Alineación<select value={text.align} onChange={(e) => change({ ...graphics, text: { ...text, align: e.target.value as typeof text.align } })}>
            <option value="left">Izquierda</option><option value="center">Centro</option><option value="right">Derecha</option>
          </select></label>
          <label>Color del texto<input type="color" value={text.color} onChange={(e) => change({ ...graphics, text: { ...text, color: e.target.value } }, "text-color")} /></label>
        </div>
      </>}
      {kind === "patch" && <>
        <div className="lab-fields">
          <label>Parche<select value={graphics.patch?.shape ?? ""} onChange={(e) => {
            const shape = e.target.value as keyof typeof patches | "";
            change({ ...graphics, patch: shape ? { ...patch, shape } : undefined });
          }}><option value="">Sin parche</option>{Object.entries(patches).map(([key, label]) => <option key={key} value={key}>{label}</option>)}</select></label>
          <label>Color del parche<input type="color" value={patch.color} disabled={!item}
            onChange={(e) => change({ ...graphics, patch: { ...patch, color: e.target.value } }, "patch-color")} /></label>
        </div>
      </>}
      {kind === "image" && <>
        <label className="lab-upload">Cargar imagen
          <input type="file" accept="image/png,image/jpeg,image/webp" disabled={busy} onChange={(e) => {
            const file = e.target.files?.[0];
            e.target.value = "";
            if (!file) return;
            upload(async () => {
              const src = await normalizeRaster(file);
              change((old) => ({ ...old, image: { ...placement, ...old.image, src } }));
              report("Imagen aplicada a la corona.");
            });
          }} />
        </label>
        <p className="lab-note">PNG, JPEG o WebP. Máximo 4 MB, 4096 px por lado y 12 MP. Procesamiento local.</p>
      </>}
      {item && <>
        <PlacementControls item={item} change={(next) => change({ ...graphics, [kind]: { ...item, ...next } }, "placement-" + kind)} />
        <div className="lab-actions">
          <button type="button" onClick={() => change({ ...graphics, [kind]: { ...item, ...placement } })}>Centrar elemento</button>
          <button type="button" onClick={() => change({ ...graphics, [kind]: undefined })}>Quitar {kind === "text" ? "texto" : kind === "patch" ? "parche" : "imagen"}</button>
        </div>
      </>}
    </div>
  );
}
