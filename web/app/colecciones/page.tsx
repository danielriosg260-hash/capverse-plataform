import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { caps } from "@/data/caps";
import { catalogPath, collections, productImage } from "@/data/catalogo";

export const metadata: Metadata = {
  title: "Colecciones | CAPVERSE",
  description: "Explora las colecciones identificadas en la selección CAPVERSE.",
};

export default function CollectionsPage() {
  return (
    <main id="contenido" tabIndex={-1} className="editorial-page shell">
      <header className="editorial-header">
        <h1>Colecciones.</h1>
        <p>Elige una colección para ver sus siluetas en el catálogo.</p>
      </header>
      <ul className="collection-index">
        {collections.map((name) => {
          const products = caps.filter((cap) => cap.coleccion === name);
          const featured = products[0];
          return (
            <li key={name}>
              <Link href={catalogPath(new URLSearchParams({ coleccion: name }))}>
                <div className="collection-index-media"><Image src={productImage(featured)} alt={`Imagen conceptual de ${featured.nombre}`} fill sizes="(max-width: 640px) 100vw, 50vw" /></div>
                <h2>{name} <span aria-hidden="true">↗</span></h2>
                <p>{products.length} {products.length === 1 ? "producto" : "productos"}</p>
              </Link>
            </li>
          );
        })}
      </ul>
      <Link className="action action--secondary" href="/catalogo">Ver catálogo completo</Link>
    </main>
  );
}
