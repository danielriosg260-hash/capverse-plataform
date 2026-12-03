import type { Metadata } from "next";
import Link from "next/link";
import { loadCatalogue } from "@/data/remote-catalogue";
import { Suspense } from "react";
import { ProductCards } from "@/components/catalogo/ProductCards";
import { CollectionEmpty, CollectionHeading, CollectionLoading } from "@/components/catalogo/CollectionStates";
import { catalogPath, collections, colorName, facets, readCatalogQuery, sorts, type CatalogQuery } from "@/data/catalogo";

export const metadata: Metadata = {
  title: "Catálogo editorial | CAPVERSE",
  description: "Explora las siluetas, ediciones y colores de CAPVERSE.",
};

async function CatalogResults({ searchParams }: { searchParams: Promise<CatalogQuery> }) {
  const { q, sort, view, selected, results, params } = readCatalogQuery(await searchParams, (await loadCatalogue()).products);
  const active = facets.flatMap(({ key, label }) => (selected.get(key) ?? []).map((value) => ({ key, label, value })));
  const filtersCount = active.length;
  const activeCollections = selected.get("coleccion") ?? [];

  return (
    <>
      <nav id="colecciones-catalogo" className="catalog-view catalog-collections" aria-label="Filtrar por colección">
        {[null, ...collections].map((collection) => {
          const next = new URLSearchParams(params);
          next.delete("coleccion");
          if (collection) next.set("coleccion", collection);
          const current = collection
            ? activeCollections.length === 1 && activeCollections[0] === collection
            : activeCollections.length === 0;
          return <Link key={collection ?? ""} href={catalogPath(next)} aria-current={current ? "page" : undefined}>
            {collection ?? "Todas las colecciones"}
          </Link>;
        })}
      </nav>
      <form key={params.toString()} action="/catalogo" method="get" className="catalog-filters glass" aria-label="Búsqueda y filtros">
        {view !== "editorial" && <input type="hidden" name="vista" value={view} />}
        <div className="catalog-filter-row">
          <label className="catalog-field">
            <span>Buscar gorras</span>
            <input type="search" name="q" defaultValue={q} placeholder="Nombre, silueta o color" maxLength={120} />
          </label>
          <label className="catalog-field">
            <span>Ordenar por</span>
            <select name="orden" defaultValue={sort}>{Object.entries(sorts).map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select>
          </label>
          <button type="submit" className="action action--primary">Aplicar <span aria-hidden="true">↗</span></button>
        </div>
        <details className="catalog-filter-panel">
          <summary>Filtros {filtersCount > 0 && <span>({filtersCount})</span>} <span className="filter-marker" aria-hidden="true">+</span></summary>
          <div className="catalog-facets">
            {facets.map(({ key, label, options }) => (
              <fieldset key={key}>
                <legend>{label}</legend>
                {options.map((option) => (
                  <label key={option}>
                    <input type="checkbox" name={key} value={option} defaultChecked={selected.get(key)?.includes(option)} />
                    <span>{key === "color" ? colorName(option) : option}</span>
                  </label>
                ))}
              </fieldset>
            ))}
          </div>
          <button type="submit" className="action action--secondary catalog-filter-apply">Aplicar filtros</button>
        </details>
      </form>
      <div className="catalog-results-bar">
        <p>{results.length} {results.length === 1 ? "resultado" : "resultados"}</p>
        <nav aria-label="Vista del catálogo" className="catalog-view">
          {(["editorial", "cuadricula"] as const).map((option) => {
            const next = new URLSearchParams(params);
            if (option === "editorial") next.delete("vista");
            else next.set("vista", option);
            return <Link key={option} href={catalogPath(next)} aria-current={view === option ? "page" : undefined}>{option === "editorial" ? "Editorial" : "Cuadrícula"}</Link>;
          })}
        </nav>
      </div>
      {(q || filtersCount > 0 || sort !== "destacados") && (
        <div className="catalog-chips">
          {q && <Link href={catalogPath(new URLSearchParams([...params].filter(([name]) => name !== "q")))} aria-label="Quitar búsqueda">«{q}» ×</Link>}
          {active.map(({ key, label, value }) => {
            const next = new URLSearchParams(params);
            next.delete(key, value);
            const text = key === "color" ? colorName(value) : value;
            return <Link key={key + value} href={catalogPath(next)} aria-label={`Quitar filtro ${label}: ${text}`}>{text} ×</Link>;
          })}
          {results.length > 0 && <Link href="/catalogo">Limpiar todo</Link>}
        </div>
      )}
      {results.length ? <ProductCards products={results} editorial={view === "editorial"} eagerCount={2} /> : (
        <CollectionEmpty title="No encontramos gorras" action={<Link className="action action--primary" href="/catalogo">Limpiar búsqueda y filtros</Link>}>
          Prueba otro término o elimina algún filtro.
        </CollectionEmpty>
      )}
    </>
  );
}

export default function CatalogPage({ searchParams }: { searchParams: Promise<CatalogQuery> }) {
  return (
    <main id="contenido" tabIndex={-1} className="editorial-page polish-page shell">
      <CollectionHeading><header className="editorial-header polish-masthead polish-masthead--catalogue">
        <div><h1>Catálogo editorial.</h1>
          <p>Explora la colección por silueta, edición o color.</p></div>
        <a href="#colecciones-catalogo" className="polish-masthead-link">Buscar y filtrar <span aria-hidden="true">↓</span></a>
      </header></CollectionHeading>
      <Suspense fallback={<CollectionLoading label="Cargando catálogo…" />}>
        <CatalogResults searchParams={searchParams} />
      </Suspense>
    </main>
  );
}
