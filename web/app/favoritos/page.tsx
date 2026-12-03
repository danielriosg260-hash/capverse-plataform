import type { Metadata } from "next";
import { FavoriteCollection } from "@/components/catalogo/FavoriteCollection";
import { ProductCard } from "@/components/catalogo/ProductCards";
import { caps } from "@/data/caps";
import { CollectionHeading } from "@/components/catalogo/CollectionStates";

export const metadata: Metadata = {
  title: "Favoritos | CAPVERSE",
  description: "Consulta las gorras CAPVERSE guardadas en este navegador.",
};

export default function FavoritesPage() {
  return (
    <main id="contenido" tabIndex={-1} className="editorial-page polish-page shell">
      <CollectionHeading><header className="editorial-header polish-masthead"><div><h1>Favoritos.</h1></div></header></CollectionHeading>
      <FavoriteCollection entries={caps.map((cap) => ({ id: cap.id, card: <ProductCard cap={cap} /> }))} />
    </main>
  );
}
