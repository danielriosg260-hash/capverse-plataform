"use client";

import type { ReactNode } from "react";
import Link from "next/link";
import { useFavorites } from "./favorites";
import { CollectionEmpty } from "./CollectionStates";

export function FavoriteCollection({ entries }: { entries: { id: string; card: ReactNode }[] }) {
  const saved = useFavorites();
  const cards = entries.filter(({ id }) => saved.includes(id));
  return cards.length ? (
    <><p className="polish-count" role="status">{cards.length} {cards.length === 1 ? "gorra guardada" : "gorras guardadas"} en este navegador</p>
      <ul className="catalog-grid" aria-label="Productos guardados">{cards.map(({ id, card }) => <li key={id}>{card}</li>)}</ul></>
  ) : (
    <CollectionEmpty title="Aún no hay favoritos" action={<Link className="action action--primary" href="/catalogo">Explorar catálogo</Link>}>
      Toca el corazón de una gorra para guardarla en este navegador.
    </CollectionEmpty>
  );
}
