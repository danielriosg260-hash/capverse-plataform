"use client";

import { useState } from "react";
import type { CapStudio } from "@/types/cap";
import { finishes, isHex, palettes, partNames, parts, presets, type Finish, type LabDesign, type LabPart } from "./design";

export function PartPanel({ studio, part, select, design, recent, color, finish, auto, setAuto }: {
  studio: CapStudio; part: LabPart; select: (part: LabPart) => void; design: LabDesign;
  recent: string[]; color: (value: string, group?: string) => void; finish: (value: Finish | "") => void;
  auto: boolean; setAuto: (value: boolean) => void;
}) {
  const [palette, setPalette] = useState<keyof typeof palettes>("Neutros");
  const [hex, setHex] = useState<string>();
  const value = design.colores[part] ?? "#313946";
  const displayed = hex ?? value;
  return <>
    <div className="lab-parts" role="group" aria-label="Pieza activa">
      {parts.filter((item) => studio.materiales[item]).map((item) => (
        <button key={item} type="button" aria-pressed={part === item} onClick={() => { setHex(undefined); select(item); }}>{partNames[item]}</button>
      ))}
    </div>
    <label className="lab-check"><input type="checkbox" checked={auto} onChange={(e) => setAuto(e.target.checked)} /> Enfocar al seleccionar</label>
    <div className="lab-fields">
      <label>Paleta<select value={palette} onChange={(e) => setPalette(e.target.value as keyof typeof palettes)}>
        {Object.keys(palettes).map((name) => <option key={name}>{name}</option>)}
      </select></label>
      {part !== "costuras" && <label>Acabado<select value={design.acabados[part] ?? ""} onChange={(e) => finish(e.target.value as Finish | "")}>
        <option value="">Original</option>
        {Object.entries(finishes).map(([key, item]) => <option key={key} value={key}>{item.label}</option>)}
      </select></label>}
    </div>
    <div className="lab-swatches" role="group" aria-label="Colores de paleta y recientes">
      {[...new Set([...palettes[palette], ...recent])].map((item) => <button key={item} type="button" aria-label={"Color " + item} title={item}
        aria-pressed={item === value} onClick={() => { setHex(undefined); color(item); }}><span style={{ backgroundColor: item }} /></button>)}
    </div>
    <div className="lab-fields">
      <label>Color personalizado<input type="color" value={value} onChange={(e) => { setHex(undefined); color(e.target.value, "picker-" + part); }} /></label>
      <label>Hexadecimal
        <input value={displayed} maxLength={7} spellCheck={false} onBlur={() => setHex(undefined)} aria-invalid={!isHex(displayed)} onChange={(e) => {
          const input = e.target.value;
          setHex(input);
          if (isHex(input)) color(input.toLowerCase(), "hex-" + part);
        }} />
      </label>
    </div>
    {!isHex(displayed) && <p className="lab-note">Usa el formato #RRGGBB.</p>}
    <p className="lab-note">Los acabados y colores son simulaciones visuales.</p>
  </>;
}

export function PresetPanel({ select, random }: { select: (id: number) => void; random: () => void }) {
  return <>
    <div className="lab-presets">{presets.map((preset, index) => (
      <button type="button" key={preset.name} onClick={() => select(index)}>
        <span aria-hidden="true">{parts.slice(0, 3).map((part, slot) => <i key={part} style={{ backgroundColor: preset.colors[slot] }} />)}</span>{preset.name}
      </button>
    ))}</div>
    <button type="button" className="action action--secondary" onClick={random}>Sorpréndeme <span aria-hidden="true">↗</span></button>
    <p className="lab-note">Cambia piezas y acabados. Conserva tus gráficos.</p>
  </>;
}
