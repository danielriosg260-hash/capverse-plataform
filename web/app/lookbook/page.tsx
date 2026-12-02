import Image from "next/image";
import Link from "next/link";
import { caps } from "@/data/caps";
import { productImage, productPath } from "@/data/catalogo";

export const metadata = { title: "Lookbook | CAPVERSE" };
export default function Page() {
  return <main id="contenido" tabIndex={-1} className="editorial-page shell">
    <header className="editorial-header"><h1>Lookbook.</h1><p>Seis siluetas de la colección CAPVERSE.</p></header>
    <div className="lookbook-grid">{caps.map((cap) => <article key={cap.id} className="lookbook-card glass">
      <Link href={productPath(cap)}>
        <div className="lookbook-image"><Image src={productImage(cap)} fill sizes="(max-width: 640px) 100vw, 50vw" alt={`Vista editorial de ${cap.nombre}`} /></div>
        <div className="lookbook-copy"><h2>{cap.nombre}</h2><p>{cap.fraseEditorial}</p></div>
      </Link>
    </article>)}</div>
    <section className="lookbook-story">
      <Image src="/editorial/stitch-detail.webp" alt="Detalle editorial de las costuras de una gorra" width={640} height={480} sizes="(max-width: 640px) 100vw, 50vw" />
      <div><h2>Carácter en cada costura.</h2>
        <p>Empieza por la silueta. Una corona baja y una visera corta cambian el perfil de la gorra. En el Custom Lab puedes explorar cómo cambia esa misma pieza con otros acabados, colores y gráficos.</p>
        <Link href="/personalizar/urban-cap-classic" className="action action--secondary">Abrir Custom Lab ↗</Link>
      </div>
    </section>
    <Link href="/lanzamientos" className="action action--secondary">Ver lanzamientos ↗</Link>
  </main>;
}
