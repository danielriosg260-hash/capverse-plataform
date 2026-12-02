import type { Metadata } from "next";
import Link from "next/link";
import { caps } from "@/data/caps";
import { NewDesignLink, SavedDesigns } from "@/components/customizer/SavedDesigns";

export const metadata: Metadata = { title: "Mis diseños | CAPVERSE", description: "Consulta tus configuraciones del Custom Lab guardadas localmente." };
export default function Page() {
  const products = Object.fromEntries(caps.flatMap((cap) => cap.studio?.customLab ? [[cap.id, {
    name: cap.nombre, slug: cap.slug, image: cap.studio.imagenAlternativa, version: cap.studio.modelo.version,
  }]] : []));
  return <main id="contenido" tabIndex={-1} className="editorial-page shell">
    <header className="editorial-header"><p className="eyebrow">Capverse Custom Lab</p><h1>Mis diseños.</h1>
      <p>Configuraciones guardadas en este navegador.</p>
      <div className="lab-actions">
        <NewDesignLink />
        <Link className="action action--secondary" href="/personalizar/urban-cap-classic">Volver al Custom Lab ↗</Link>
        <Link className="action action--secondary" href="/probador">Probar un diseño ↗</Link>
        <Link className="action action--secondary" href="/cuenta">Respaldar en mi cuenta ↗</Link>
      </div>
    </header>
    <SavedDesigns products={products} />
  </main>;
}
