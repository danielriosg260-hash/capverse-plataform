import Link from "next/link";

export default function NotFound() {
  return (
    <main id="contenido" tabIndex={-1} className="editorial-page shell">
      <div className="editorial-header">
        <p className="eyebrow">404</p>
        <h1>Página no encontrada.</h1>
        <Link className="action action--primary" href="/catalogo">Volver al catálogo</Link>
      </div>
    </main>
  );
}
