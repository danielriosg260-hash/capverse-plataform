import Image from "next/image";
import { DropCountdown } from "@/components/DropCountdown";

export const metadata = { title: "Lanzamientos | CAPVERSE" };

export default function Page() {
  const configured = process.env.CAPVERSE_DROP_AT;
  const target = configured && /T.*(?:Z|[+-]\d{2}:\d{2})$/i.test(configured) ? Date.parse(configured) : NaN;
  const date = Number.isFinite(target) ? new Date(target) : null;
  return <main id="contenido" tabIndex={-1} className="editorial-page shell">
    <header className="editorial-header"><h1>Lanzamientos.</h1></header>
    <section className="drop-campaign glass">
      <div className="drop-image"><Image src="/editorial/hero.jpg" fill loading="eager" sizes="(max-width: 760px) 100vw, 58vw" alt="Imagen de la campaña editorial CAPVERSE" /></div>
      <div className="drop-copy">
        <h2>Próximo lanzamiento.</h2>
        {date ? <>
          <p>Fecha programada <time dateTime={date.toISOString()}>{new Intl.DateTimeFormat("es-CO", {
            dateStyle: "long", timeStyle: "short", timeZone: "America/Bogota",
          }).format(date)} (Colombia)</time></p>
          <DropCountdown target={target} />
        </> : <p>Aún no hay una fecha anunciada para el próximo lanzamiento.</p>}
      </div>
    </section>
  </main>;
}
