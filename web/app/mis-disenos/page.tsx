import type { Metadata } from "next";
import Link from "next/link";
import { caps } from "@/data/caps";
import { SavedDesigns } from "@/components/customizer/SavedDesigns";
import { CollectionHeading } from "@/components/catalogo/CollectionStates";

export const metadata: Metadata = { title: "Mis diseños | CAPVERSE", description: "Consulta tus configuraciones del Custom Lab guardadas localmente." };
export default function Page() {
  const products = Object.fromEntries(caps.flatMap((cap) => cap.studio?.customLab ? [[cap.id, {
    name: cap.nombre, slug: cap.slug, image: cap.studio.imagenAlternativa, version: cap.studio.modelo.version,
  }]] : []));
  return <main id="contenido" tabIndex={-1} className="editorial-page polish-page shell">
    <CollectionHeading><header className="editorial-header polish-masthead">
      <div><p className="eyebrow">Custom Lab</p><h1>Mis diseños.</h1>
        <p>Diseños guardados en este navegador.</p></div>
      <div className="polish-header-actions">
        <Link className="polish-masthead-link" href="/probador">Abrir probador ↗</Link>
        <Link className="polish-masthead-link" href="/cuenta">Respaldar en mi cuenta ↗</Link>
      </div>
    </header></CollectionHeading>
    <SavedDesigns products={products} />
  </main>;
}
