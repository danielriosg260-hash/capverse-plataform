"use client";

import type { ReactNode } from "react";
import Link from "next/link";
import { useFavorites } from "./favorites";

export function FavoriteCollection({ entries }: { entries: { id: string; card: ReactNode }[] }) {
  const saved = useFavorites();
  const cards = entries.filter(({ id }) => saved.includes(id));
  return cards.length ? (
    <ul className="catalog-grid" aria-label="Productos guardados">{cards.map(({ id, card }) => <li key={id}>{card}</li>)}</ul>
  ) : (
    <section className="catalog-empty glass">
      <h2>Todavía no hay favoritos.</h2>
      <p>Guarda las gorras que quieras volver a consultar en este navegador.</p>
      <Link className="action action--primary" href="/catalogo">Explorar catálogo</Link>
    </section>
  );
}
