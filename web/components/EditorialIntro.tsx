import Image from "next/image";
import { ActionLink } from "./ActionLink";
import { CinematicStage } from "./CinematicStage";

export function EditorialIntro() {
  return (
    <CinematicStage artwork={
      <Image
        src="/editorial/hero.jpg"
        alt="Gorra negra sobre piedra volcánica, iluminada de perfil"
        fill
        sizes="(max-width: 760px) 100vw, 75vw"
        preload
      />
    }>
      <p className="eyebrow hero-brand"><span className="signal" aria-hidden="true" /> CAPVERSE</p>
      <h1 id="hero-title" className="display">
        <span className="hero-line"><span>NOT JUST</span></span>{" "}
        <span className="hero-line"><span>A CAP.</span></span>
      </h1>
      <p className="hero-statement">IT&apos;S YOUR IDENTITY.</p>
      <p className="hero-description">Beyond the Cap.</p>
      <div className="hero-controls">
        <div className="hero-action">
          <ActionLink href="#coleccion">Explorar colección <span aria-hidden="true">↗</span></ActionLink>
        </div>
        <a className="hero-scroll glass" href="#avance" aria-label="Desplazarse a la presentación de la colección">
          <span aria-hidden="true">↓</span>
        </a>
      </div>
    </CinematicStage>
  );
}
