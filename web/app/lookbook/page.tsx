import Image from "next/image";
import Link from "next/link";
import { caps } from "@/data/caps";
import { HorizontalGallery } from "@/components/HorizontalGallery";
import { CollectionHeading } from "@/components/catalogo/CollectionStates";
import { EditorialTrace } from "@/components/EditorialTrace";
import { productImage } from "@/data/catalogo";

const studies: Record<string, { history: string; observation: string }> = {
  "urban-001": { history: "urban-cap", observation: "La costura central guía la mirada hacia el emblema y el arco marcado de la visera." },
  "urban-002": { history: "luxury-mesh", observation: "Los laterales de trama abierta enmarcan un frente limpio y una visera casi recta en la fotografía." },
  "urban-003": { history: "midnight-shadow", observation: "Los paneles curvos convergen sobre el emblema. La visera corta conserva su borde ondulado." },
  "urban-004": { history: "gold-label", observation: "El emblema de cuatro puntas marca el centro de la corona sobre la visera ancha." },
  "urban-005": { history: "street-weaver", observation: "Las puntadas paralelas siguen la curva de la visera, bajo el emblema orbital." },
  "urban-006": { history: "obsidian-elite", observation: "La corona alta y el bordado oscuro contrastan con la curva profunda de la visera." },
};

export const metadata = { title: "Editorial | CAPVERSE" };
export default function Page() {
  return <main id="contenido" tabIndex={-1} className="editorial-page polish-page shell">
    <CollectionHeading><header className="editorial-header polish-masthead">
      <div><h1>Editorial.</h1>
        <p>Seis siluetas a través de sus perfiles, acabados y detalles.</p></div>
      <a className="polish-masthead-link" href="#bocetos">Del trazo a la realidad ↓</a>
    </header></CollectionHeading>
    <HorizontalGallery caps={caps} />
    <section className="lookbook-story">
      <Image src="/editorial/stitch-detail.webp" alt="Detalle editorial de las costuras de una gorra" width={640} height={480} sizes="(max-width: 640px) 100vw, 50vw" />
      <div><h2>El perfil cambia la silueta.</h2>
        <p>Empieza por la silueta. Una corona baja y una visera corta cambian el perfil de la gorra. En el Custom Lab puedes explorar cómo cambia esa misma pieza con otros acabados, colores y gráficos.</p>
        <Link href="/personalizar/urban-cap-classic" className="action action--secondary">Abrir Custom Lab ↗</Link>
      </div>
    </section>
    <EditorialTrace studies={caps.map(cap => ({ id: cap.id, name: cap.nombre, slug: cap.slug, photo: productImage(cap), ...studies[cap.id] }))} />
  </main>;
}
