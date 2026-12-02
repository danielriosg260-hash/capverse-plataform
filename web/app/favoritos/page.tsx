import type { Metadata } from "next";
import { FavoriteCollection } from "@/components/catalogo/FavoriteCollection";
import { ProductCard } from "@/components/catalogo/ProductCards";
import { caps } from "@/data/caps";

export const metadata: Metadata = {
  title: "Favoritos | CAPVERSE",
  description: "Consulta las gorras CAPVERSE guardadas en este navegador.",
};

export default function FavoritesPage() {
  return (
    <main id="contenido" tabIndex={-1} className="editorial-page shell">
      <header className="editorial-header">
        <h1>Favoritos.</h1>
      </header>
      <FavoriteCollection entries={caps.map((cap) => ({ id: cap.id, card: <ProductCard cap={cap} /> }))} />
    </main>
  );
}
