"use client";

import dynamic from "next/dynamic";
import Image from "next/image";
import Link from "next/link";
import { Component, useCallback, useEffect, useState, type ReactNode } from "react";
import type { CapStudio } from "@/types/cap";
import { makeDesign, validDesign, type LabDesign } from "@/components/customizer/design";
import { listDesigns } from "@/components/customizer/storage";
import { useCapverseReducedMotion } from "@/components/useReducedMotion";
import { useCanvasEpoch } from "@/components/studio/useCanvasEpoch";

const Scene = dynamic(() => import("./AvatarScene"), { ssr: false, loading: () => <p role="status">Abriendo probador…</p> });
class SceneBoundary extends Component<{ children: ReactNode; fallback: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  render() { return this.state.failed ? this.props.fallback : this.props.children; }
}
export function Avatar({ studio, productId }: { studio: CapStudio; productId: string }) {
  const [designs, setDesigns] = useState<LabDesign[]>([]);
  const [selected, setSelected] = useState("");
  const [base, setBase] = useState<LabDesign>();
  const [readyFor, setReadyFor] = useState<number>();
  const canvasEpoch = useCanvasEpoch();
  const ready = canvasEpoch === readyFor;
  const markReady = useCallback(() => setReadyFor(canvasEpoch), [canvasEpoch]);
  const [activated, setActivated] = useState(false);
  const [unavailable, setUnavailable] = useState(false);
  const markUnavailable = useCallback(() => setUnavailable(true), []);
  const [status, setStatus] = useState("");
  const [backward, setBackward] = useState(false);
  const [pose, setPose] = useState<"frontal" | "lateral" | "posterior">("frontal");
  const [motion, setMotion] = useState(false);
  const reduced = useCapverseReducedMotion();
  useEffect(() => {
    let current = true;
    listDesigns().then((items) => {
      if (current) setDesigns(items.filter((item) => validDesign(item, productId, studio.modelo.version)));
    }).catch(() => { if (current) setStatus("El almacenamiento de diseños no está disponible."); });
    return () => { current = false; };
  }, [productId, studio.modelo.version]);
  const design = designs.find((item) => item.id === selected) ?? base;
  const fallback = <><Image src={studio.imagenAlternativa} fill sizes="(max-width: 800px) 100vw, 60vw" alt="Vista editorial de Urban Cap Classic" />
    <p role="status">Probador 3D no disponible en este navegador.</p></>;
  return <>
    <div className="lab-layout">
      <div className="avatar-viewport glass" data-ready={ready} aria-label="Vista del probador">
        {unavailable ? fallback : activated && design ? <SceneBoundary key={canvasEpoch} fallback={fallback}>
          <Scene studio={studio} design={design} backward={backward} pose={pose} motion={motion && !reduced} onReady={markReady} onLoss={markUnavailable} />
          {!ready && <p role="status">Cargando el modelo 3D…</p>}
        </SceneBoundary> : <Image src={studio.imagenAlternativa} fill loading="eager" sizes="(max-width: 800px) 100vw, 60vw" alt="Vista editorial de Urban Cap Classic" />}
      </div>
      <div className="lab-panel glass commerce-panel">
        {!activated && !unavailable && <button className="action action--primary" onClick={() => {
          setBase(makeDesign(productId, studio));
          try {
            const context = document.createElement("canvas").getContext("webgl2");
            if (!context) { setUnavailable(true); return; }
            context.getExtension("WEBGL_lose_context")?.loseContext();
            setActivated(true);
          } catch { setUnavailable(true); }
        }}>Abrir probador 3D</button>}
        <div className="catalog-field"><label htmlFor="avatar-design">Diseño</label><select id="avatar-design" value={selected} onChange={(event) => setSelected(event.target.value)}>
          <option value="">Urban Cap Classic original</option>
          {designs.map((item) => <option value={item.id} key={item.id}>{item.name}</option>)}
        </select></div>
        <div className="catalog-field"><label htmlFor="avatar-pose">Pose</label><select id="avatar-pose" value={pose} onChange={(event) => setPose(event.target.value as typeof pose)}>
          <option value="frontal">Frontal</option><option value="lateral">Lateral</option><option value="posterior">Posterior</option>
        </select></div>
        <div className="lab-actions">
          <button aria-pressed={backward} onClick={() => setBackward(!backward)}>Visera hacia atrás</button>
          <button disabled={reduced} aria-pressed={motion && !reduced} onClick={() => setMotion(!motion)}>Movimiento suave</button>
        </div>
        <p role="status">{status}</p>
        <Link className="catalog-back" href="/personalizar/urban-cap-classic">Abrir Custom Lab ↗</Link>
      </div>
    </div>
  </>;
}
