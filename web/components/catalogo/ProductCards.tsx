import { CommercialPrice } from "@/components/commerce/Catalogue";
import Image from "next/image";
import { ProductPhotoTransition } from "../ProductPhotoTransition";
import { ProductDetailLink } from "./ProductDetailLink";
import type { Cap } from "@/types/cap";
import { colorName, productImage, productPath } from "@/data/catalogo";
import { FavoriteButton } from "./favorites";
import { DepthSurface } from "../DepthSurface";

export function ProductCard({ cap, editorial = false, nested = false, eager = false }: { cap: Cap; editorial?: boolean; nested?: boolean; eager?: boolean }) {
  const Heading = nested ? "h3" : "h2";
  const photo = (
    <DepthSurface className="catalog-card-media">
      <Image src={productImage(cap)} fill loading={eager ? "eager" : "lazy"} alt={`Vista editorial de ${cap.nombre}`}
        sizes={editorial ? "(max-width: 640px) 100vw, (max-width: 960px) 50vw, 60vw" : "(max-width: 520px) 100vw, (max-width: 960px) 50vw, 33vw"} />
    </DepthSurface>
  );
  return (
    <article className="catalog-card">
      <ProductDetailLink className="catalog-card-link" href={productPath(cap)}>
        {nested ? photo : <ProductPhotoTransition id={cap.id}>{photo}</ProductPhotoTransition>}
        <div className="catalog-card-copy">
          <p className="eyebrow">{cap.coleccion ?? cap.edicion}</p>
          <Heading>{cap.nombre}</Heading>
          <p>{cap.silueta}</p>
          {cap.studio && <p className="catalog-card-3d">Estudio 3D disponible</p>}
          <span className="catalog-card-arrow" aria-hidden="true">↗</span>
        </div>
      </ProductDetailLink>
      <FavoriteButton id={cap.id} name={cap.nombre} />
      <div className="catalog-card-meta">
        <div className="catalog-swatches" aria-label="Colores">
          {cap.colores.map((color) => <span key={color} title={colorName(color)} style={{ backgroundColor: color }} />)}
          <span className="sr-only">{cap.colores.map(colorName).join(", ")}</span>
        </div>
        <p>Valor de referencia <strong>{<CommercialPrice product={cap} />}</strong></p>
      </div>
    </article>
  );
}

export function ProductCards({ products, editorial = false, nested = false, eagerCount = 0 }: { products: Cap[]; editorial?: boolean; nested?: boolean; eagerCount?: number }) {
  return (
    <ul className={`catalog-grid${editorial ? " catalog-grid--editorial" : ""}`} aria-label="Productos">
      {products.map((cap, index) => (
        <li key={cap.id} style={{ animationDelay: `${Math.min(index, 5) * 36}ms` }}>
          <ProductCard cap={cap} editorial={editorial} nested={nested} eager={index < eagerCount} />
        </li>
      ))}
    </ul>
  );
}
