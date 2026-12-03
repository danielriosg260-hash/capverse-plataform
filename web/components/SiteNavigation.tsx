"use client";

import Link from "next/link";
import { useEffect, useRef } from "react";
import { usePathname } from "next/navigation";
import { useFavorites } from "./catalogo/favorites";

export function SiteNavigation() {
  const path = usePathname();
  const menu = useRef<HTMLDetailsElement>(null);
  const count = useFavorites().length;
  useEffect(() => {
    try { localStorage.removeItem("capverse:comparar"); }
    catch { /* Browser storage can be unavailable. */ }
  }, []);
  return (
    <>
      <a className="skip-link" href="#contenido" onClick={(event) => {
        const content = [...document.querySelectorAll<HTMLElement>("main#contenido")].find((main) => main.getClientRects().length > 0);
        if (!content) return;
        event.preventDefault();
        content.focus({ preventScroll: true });
        content.scrollIntoView({ block: "start" });
      }}>Saltar al contenido</a>
      <header className="site-header">
        <nav className="navigation glass" aria-label="Navegación principal">
          <Link className="wordmark" href="/" aria-label="CAPVERSE, inicio">CAPVERSE<span>.</span></Link>
          <div className="navigation-links">
            <Link href="/catalogo" aria-current={path === "/catalogo" ? "page" : path.startsWith("/producto/") ? "location" : undefined}>Catálogo</Link>
            <Link href="/favoritos" aria-current={path === "/favoritos" ? "page" : undefined}>
              Favoritos <span className="favorite-count" aria-label={`${count} guardados`}>{count}</span>
            </Link>
            <Link href="/personalizar/urban-cap-classic" aria-current={path.startsWith("/personalizar/") ? "page" : undefined}>Custom Lab</Link>
            <Link href="/mis-disenos" aria-current={path === "/mis-disenos" ? "page" : undefined}>Mis diseños</Link>
            <Link href="/carrito" aria-current={path === "/carrito" ? "page" : undefined}>Carrito</Link>
            <details className="navigation-more" ref={menu} onKeyDown={(event) => {
              if (event.key === "Escape" && menu.current?.open) {
                menu.current.open = false;
                menu.current.querySelector("summary")?.focus();
              }
            }}>
              <summary>Más</summary>
              <div className="navigation-more-links glass">
                {[
                  ["/probador", "Probador 3D"], ["/lookbook", "Editorial"],
                  ["/lanzamientos", "Lanzamientos"], ["/cuenta", "Mi cuenta"],
                ].map(([href, label]) => <Link key={href} href={href}
                  aria-current={path === href ? "page" : undefined}
                  onClick={() => { if (menu.current) menu.current.open = false; }}>{label}</Link>)}
              </div>
            </details>
          </div>
        </nav>
      </header>
    </>
  );
}
