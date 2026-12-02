"use client";

import Image from "next/image";
import { Component, useCallback, useImperativeHandle, useRef, useState, useSyncExternalStore, type KeyboardEvent, type ReactNode, type Ref } from "react";
import { useInView } from "framer-motion";
import { useCanvasEpoch } from "./useCanvasEpoch";
import type { CapPart, CapStudio, CapStudioDesign, StudioView } from "@/types/cap";
import { clearStudioModel, StudioCanvas, StudioLoading, type Capture } from "./StudioCanvas";
import Link from "next/link";
import type { LabDesign, LabPart } from "../customizer/design";
import { studioViews, type CameraAction, type CameraCommand } from "./studio-types";

const partNames: Record<CapPart, string> = {
  corona: "Corona", visera: "Visera", boton: "Botón", cierre: "Cierre",
  costuras: "Costuras", bordado: "Bordado", parche: "Parche",
};
const names: Record<string, string> = {
  "#313946": "Carbón azulado", "#292f3a": "Negro basalto", "#aab5ba": "Plata fría",
  "#764940": "Arcilla", "#787c4d": "Oliva", "#c0ad85": "Arena", "#606771": "Gris hilo",
};

class SceneBoundary extends Component<{ children: ReactNode; onError: () => void }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  componentDidCatch() { this.props.onError(); }
  render() { return this.state.failed ? null : this.props.children; }
}

function hasWebGL() {
  try {
    const gl = document.createElement("canvas").getContext("webgl2");
    gl?.getExtension("WEBGL_lose_context")?.loseContext();
    return Boolean(gl);
  } catch { return false; }
}

function useMediaFlag(query: string) {
  const read = useCallback(() => matchMedia(query).matches, [query]);
  const subscribe = useCallback((listener: () => void) => {
    const media = matchMedia(query);
    media.addEventListener("change", listener);
    return () => media.removeEventListener("change", listener);
  }, [query]);
  return useSyncExternalStore(subscribe, read, () => false);
}

function startingDesign(studio: CapStudio): CapStudioDesign {
  const colores = Object.fromEntries(Object.entries(studio.materiales).map(([part, material]) => [part, material.inicial]));
  return { versionModelo: studio.modelo.version, colores };
}

export type StudioActions = { focus: (view: StudioView) => void; capture: Capture };

export default function ProductStudio({ studio, name, customDesign, highlight, actions, customizeHref, initialStudioColor }: {
  studio: CapStudio; name: string; customDesign?: LabDesign; highlight?: LabPart;
  actions?: Ref<StudioActions>; customizeHref?: string; initialStudioColor?: Partial<Record<CapPart, string>>;
}) {
  const capture = useRef<Capture | null>(null);
  const viewport = useRef<HTMLDivElement>(null);
  const visible = useInView(viewport);
  const reduced = useMediaFlag("(prefers-reduced-motion: reduce)");
  const [supported, setSupported] = useState(hasWebGL);
  const [readyFor, setReadyFor] = useState<string>();
  const [error, setError] = useState<string>();
  const [retry, setRetry] = useState(0);
  const epoch = useCanvasEpoch();
  const canvasKey = `${epoch}:${retry}`;
  const ready = readyFor === canvasKey;
  const [auto, setAuto] = useState(false);
  const [engaged, setEngaged] = useState(false);
  const [wheel, setWheel] = useState(false);
  const touch = useMediaFlag("(pointer: coarse)");
  const [gestures, setGestures] = useState(false);
  const [view, setView] = useState<StudioView | "manual">("general");
  const [command, setCommand] = useState<CameraCommand | null>(null);
  const [design, setDesign] = useState(() => {
    const base = startingDesign(studio);
    return initialStudioColor ? { ...base, colores: { ...base.colores, ...initialStudioColor } } : base;
  });
  const [part, setPart] = useState<CapPart>("corona");
  const current = studio.materiales[part];
  const activeMotion = auto && visible && !engaged && !reduced;
  const markReady = useCallback(() => setReadyFor(canvasKey), [canvasKey]);
  const markError = useCallback(() => setError("No se pudo cargar el modelo tridimensional."), []);
  const markLoss = useCallback(() => setError("Se perdió la conexión con el motor gráfico."), []);
  const markEngaged = useCallback((value: boolean) => {
    setEngaged(value);
    if (value) setView("manual");
  }, []);

  function move(action: CameraAction, nextView: StudioView | "manual" = "manual") {
    setAuto(false);
    setView(nextView);
    setCommand({ action });
  }

  useImperativeHandle(actions, () => ({
    focus: (preset) => move(preset, preset),
    capture: (type) => ready && !error && capture.current ? capture.current(type) : Promise.reject(Error("El visor todavía no está listo.")),
  }));

  function restart() {
    clearStudioModel(studio.modelo.src);
    setError(undefined);
    setSupported(hasWebGL());
    setRetry((value) => value + 1);
    move("general", "general");
  }

  function onKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    const keys: Record<string, CameraAction> = { ArrowLeft: "izquierda", ArrowRight: "derecha", "+": "acercar", "-": "alejar", Home: "general" };
    const action = keys[event.key];
    if (!action || event.target !== event.currentTarget || !ready || error) return;
    event.preventDefault();
    move(action, action === "general" ? "general" : "manual");
  }

  const unavailable = error ?? (!supported ? "Este navegador no tiene WebGL 2 disponible." : undefined);
  return (
    <section className="product-studio" aria-label={`Estudio 3D de ${name}`}>
      <div className="studio-heading">
        <div><p className="eyebrow">Estudio 3D</p><h2>{name}</h2></div>
        <p className="studio-badge"><span className="signal" aria-hidden="true" /> Modelo conceptual</p>
      </div>
      <div className="studio-viewport" ref={viewport} tabIndex={0} aria-label="Visor 3D: flechas para girar, más y menos para zoom"
        onKeyDown={onKeyDown} data-gestures={touch && gestures}
        onPointerDown={(event) => {
          if (event.pointerType === "mouse") {
            viewport.current?.focus({ preventScroll: true });
            setWheel(true);
          }
        }}
        onFocus={() => setWheel(true)} onBlur={() => setWheel(false)}>
        {(!ready || unavailable) && <Image className="studio-fallback-image" src={studio.imagenAlternativa}
          fill sizes="(max-width: 800px) 100vw, 58vw" alt={`Imagen editorial conceptual de ${name}`} />}
        {supported && !unavailable && (
          <div className="studio-canvas" data-ready={ready}>
            <SceneBoundary key={canvasKey} onError={markError}>
              <StudioCanvas studio={studio} design={customDesign ?? design} command={command} highlight={highlight} captureRef={actions ? capture : undefined} visible={visible} reduced={reduced}
                auto={activeMotion} gestures={!touch || gestures} wheel={touch ? gestures : wheel}
                onReady={markReady} onLoss={markLoss} onEngaged={markEngaged} />
            </SceneBoundary>
          </div>
        )}
        {unavailable ? <div className="studio-error glass" role="status">
          <p>{unavailable} Puedes seguir usando la galería editorial.</p>
          <button type="button" className="action action--primary" onClick={restart}>Reintentar</button>
        </div> : !ready && <StudioLoading />}
      </div>

      {ready && !unavailable && <div className="studio-controls glass">
        <div className="studio-controls-row">
          <label className="catalog-field"><span>Encuadre</span>
            <select aria-label="Encuadre" value={view} onChange={(event) => {
              const next = event.target.value as StudioView;
              move(next, next);
            }}>
              <option value="manual" disabled>Vista manual</option>
              {studioViews.map(([id, label]) => <option key={id} value={id}>{label}</option>)}
            </select>
          </label>
          <div className="studio-button-group" role="group" aria-label="Controles de cámara">
            <button type="button" aria-label="Girar a la izquierda" onClick={() => move("izquierda")}>←</button>
            <button type="button" aria-label="Girar a la derecha" onClick={() => move("derecha")}>→</button>
            <button type="button" aria-label="Acercar" onClick={() => move("acercar")}>+</button>
            <button type="button" aria-label="Alejar" onClick={() => move("alejar")}>−</button>
            <button type="button" onClick={() => move("general", "general")}>Restablecer vista</button>
          </div>
        </div>
        <div className="studio-motion">
          {touch && <button type="button" aria-pressed={gestures} onClick={() => setGestures((value) => !value)}>Gestos táctiles</button>}
          <button type="button" aria-pressed={auto && !reduced} disabled={reduced} onClick={() => setAuto((value) => !value)}>Giro automático</button>
          <p>{touch ? "Activa los gestos para arrastrar y usar el zoom con dos dedos." : "Arrastra para girar. Enfoca el visor para acercar con la rueda."}</p>
        </div>
        {customizeHref && <Link className="action action--primary studio-customize" href={customizeHref}>Personalizar mi gorra</Link>}
        {!customDesign && <div className="studio-materials">
          <label className="catalog-field"><span>Pieza</span>
            <select aria-label="Pieza" value={part} onChange={(event) => setPart(event.target.value as CapPart)}>
              {Object.keys(studio.materiales).map((key) => <option key={key} value={key}>{partNames[key as CapPart]}</option>)}
            </select>
          </label>
          <div className="studio-swatches" role="group" aria-label={`Colores para ${partNames[part]}`}>
            {current?.colores.map((hex) => (
              <button key={hex} type="button" aria-label={names[hex] ?? hex} title={names[hex] ?? hex}
                aria-pressed={design.colores[part] === hex}
                onClick={() => setDesign((old) => ({ ...old, colores: { ...old.colores, [part]: hex } }))}>
                <span style={{ backgroundColor: hex }} aria-hidden="true" />
              </button>
            ))}
          </div>
          <button type="button" className="studio-reset-colors" onClick={() => setDesign(startingDesign(studio))}>Restablecer colores</button>
        </div>}
      </div>}
    </section>
  );
}
