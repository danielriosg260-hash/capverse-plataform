"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState, type MouseEvent } from "react";
import "./editorial-trace.css";

const stages = [
  { id: "concepto", label: "Concepto", note: "Estudio a lápiz" },
  { id: "trazado", label: "Construcción", note: "Vista de referencia y detalles ampliados" },
  { id: "foto", label: "Fotografía", note: "Imagen editorial de referencia" },
] as const;

export type EditorialStudy = {
  id: string; name: string; slug: string; photo: string; observation: string;
};

function isBackdrop(event: MouseEvent<HTMLDialogElement>) {
  if (event.target !== event.currentTarget) return false;
  const bounds = event.currentTarget.getBoundingClientRect();
  return event.clientX < bounds.left || event.clientX >= bounds.right
    || event.clientY < bounds.top || event.clientY >= bounds.bottom;
}

export function EditorialTrace({ studies }: { studies: readonly EditorialStudy[] }) {
  const [position, selectModel] = useState(0);
  const [stage, selectStage] = useState(0);
  const [visible, setVisible] = useState(false);
  const [readyFrame, setReadyFrame] = useState("");
  const [magnification, setMagnification] = useState(100);
  const scene = useRef<HTMLDivElement>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const zoom = useRef<HTMLButtonElement>(null);
  const startedOnBackdrop = useRef(false);
  const scrollBeforeZoom = useRef(0);
  const study = studies[position];
  const phase = stages[stage];
  const photo = phase.id === "foto";
  const art = photo ? study.photo : `/editorial/sketches/${study.id}-${phase.id}.svg`;
  const alt = `${phase.note} de ${study.name}`;
  const frame = `${study.id}-${phase.id}`;

  useEffect(() => {
    if (!scene.current || !("IntersectionObserver" in window)) return;
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      setVisible(true);
      observer.disconnect();
    }, { threshold: .12 });
    observer.observe(scene.current);
    return () => observer.disconnect();
  }, []);

  useEffect(() => () => {
    document.documentElement.style.removeProperty("--editorial-trace-scroll");
  }, []);

  return <section id="bocetos" className="editorial-trace" aria-labelledby="editorial-trace-title">
    <header className="editorial-trace-heading">
      <div><h2 id="editorial-trace-title">Del trazo a la <em>realidad.</em></h2>
        <p>Reinterpretaciones conceptuales a partir de las fotografías de seis gorras CAPVERSE.</p></div>
    </header>
    <div className="editorial-trace-models" role="group" aria-label="Elegir modelo">
      {studies.map((item, index) => <button key={item.id} type="button" aria-pressed={index === position} onClick={() => selectModel(index)}>{item.name}</button>)}
    </div>
    <div className="editorial-trace-layout" ref={scene} data-revealed={visible}>
      <figure className="editorial-trace-figure">
        <div className="editorial-trace-stage" data-phase={phase.id} data-ready={readyFrame === frame} key={frame}>
          <Image src={art} alt={alt} unoptimized fill sizes="(max-width: 800px) 92vw, 64vw" onLoad={() => setReadyFrame(frame)} />
          {!photo && <svg className="editorial-trace-stroke" aria-hidden="true" viewBox="0 0 840 620">
            <use href={art + "#trazo"} />
          </svg>}
        </div>
        <figcaption>
          <span role="status">{study.name} · {phase.note}</span>
          <button type="button" ref={zoom} onClick={() => {
            setMagnification(matchMedia("(max-width: 800px)").matches ? 160 : 120);
            startedOnBackdrop.current = false;
            scrollBeforeZoom.current = window.scrollY;
            document.documentElement.style.setProperty("--editorial-trace-scroll", `${-scrollBeforeZoom.current}px`);
            dialog.current?.showModal();
          }}>Ampliar <span aria-hidden="true">↗</span></button>
        </figcaption>
      </figure>
      <div className="editorial-trace-copy">
        <h3>{study.name}</h3>
        <p>{study.observation}</p>
        <div className="editorial-trace-phases" role="group" aria-label="Etapas del estudio">
          {stages.map((item, index) => <button key={item.id} type="button" aria-pressed={stage === index} onClick={() => selectStage(index)}>
            <span>{item.label}</span><span aria-hidden="true">↗</span>
          </button>)}
        </div>
        <Link href={`/producto/${study.slug}`}>Ver ficha de la gorra <span aria-hidden="true">↗</span></Link>
      </div>
    </div>
    <dialog ref={dialog} className="editorial-trace-dialog" aria-labelledby="editorial-trace-dialog-title"
      onPointerDown={event => { startedOnBackdrop.current = isBackdrop(event); }}
      onPointerCancel={() => { startedOnBackdrop.current = false; }}
      onClick={event => {
        if (startedOnBackdrop.current && isBackdrop(event)) event.currentTarget.close();
        startedOnBackdrop.current = false;
      }}
      onClose={() => {
        document.documentElement.style.removeProperty("--editorial-trace-scroll");
        window.scrollTo({ top: scrollBeforeZoom.current, behavior: "instant" });
        zoom.current?.focus({ preventScroll: true });
      }}>
      <header>
        <h3 id="editorial-trace-dialog-title">{alt}</h3>
        <form method="dialog"><button type="submit" autoFocus>Cerrar</button></form>
      </header>
      <label className="editorial-trace-zoom">Acercamiento
        <input type="range" min={100} max={230} step={10} value={magnification} onChange={event => setMagnification(Number(event.target.value))} />
        <span aria-hidden="true">{magnification} %</span>
      </label>
      <div className="editorial-trace-viewport" tabIndex={0} role="region" aria-label="Lámina ampliada">
        <div className="editorial-trace-enlargement" data-phase={phase.id} style={{ width: `${magnification}%` }}>
          <Image src={art} alt={alt} unoptimized fill sizes="90vw" />
        </div>
      </div>
    </dialog>
  </section>;
}
