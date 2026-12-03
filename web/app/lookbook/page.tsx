import Image from "next/image";
import Link from "next/link";
import { caps } from "@/data/caps";
import { HorizontalGallery } from "@/components/HorizontalGallery";
import { CollectionHeading } from "@/components/catalogo/CollectionStates";

const originalArtwork: Record<string, string> = {
  "urban-001": "urban-cap", "urban-002": "luxury-mesh", "urban-003": "midnight-shadow",
  "urban-004": "gold-label", "urban-005": "street-weaver", "urban-006": "obsidian-elite",
};

export const metadata = { title: "Editorial | CAPVERSE" };
export default function Page() {
  return <main id="contenido" tabIndex={-1} className="editorial-page polish-page shell">
    <CollectionHeading><header className="editorial-header polish-masthead">
      <div><h1>Editorial.</h1>
        <p>Seis siluetas a través de sus perfiles, acabados y detalles.</p></div>
      <a className="polish-masthead-link" href="#bocetos">Bocetos originales ↓</a>
    </header></CollectionHeading>
    <HorizontalGallery caps={caps} />
    <section className="lookbook-story">
      <Image src="/editorial/stitch-detail.webp" alt="Detalle editorial de las costuras de una gorra" width={640} height={480} sizes="(max-width: 640px) 100vw, 50vw" />
      <div><h2>El perfil cambia la silueta.</h2>
        <p>Empieza por la silueta. Una corona baja y una visera corta cambian el perfil de la gorra. En el Custom Lab puedes explorar cómo cambia esa misma pieza con otros acabados, colores y gráficos.</p>
        <Link href="/personalizar/urban-cap-classic" className="action action--secondary">Abrir Custom Lab ↗</Link>
      </div>
    </section>
    <section id="bocetos" className="polish-archive" aria-labelledby="original-art-title">
      <header><h2 id="original-art-title">Bocetos originales</h2>
        <p>Estudios gráficos históricos de CAPVERSE, anteriores a las imágenes editoriales actuales.</p></header>
      <div>{caps.map(cap => <details key={cap.id} className="glass">
        <summary>{cap.nombre}</summary>
        <div className="polish-archive-pair">{["01", "02"].map((version, index) => {
          const src = `/svgs/${originalArtwork[cap.id]}-${version}.svg`;
          return <figure key={src}>
            <Image src={src} width={400} height={500} unoptimized alt={`Boceto original ${index + 1} de ${cap.nombre}`} />
            <figcaption><a href={src} target="_blank" rel="noreferrer">Ampliar boceto {index + 1} <span aria-hidden="true">↗</span></a></figcaption>
          </figure>;
        })}</div>
      </details>)}</div>
    </section>
  </main>;
}
