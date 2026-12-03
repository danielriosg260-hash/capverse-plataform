"use client";

import Image from "next/image";
import { ProductPhotoTransition } from "../ProductPhotoTransition";
import { DepthSurface } from "../DepthSurface";
import type { Cap } from "@/types/cap";
import { productImage } from "@/data/catalogo";
import { useCommercialProduct } from "../commerce/Catalogue";
import { useProductSelection } from "./ProductSelection";

export function ProductGallery({ product }: { product: Cap }) {
  const current = useCommercialProduct(product);
  const { sku, select } = useProductSelection();
  const variants = current.variantes ?? [];
  const variant = variants.find(item => item.id === sku);
  const primary = productImage(current);
  const resource = variant?.imagen ?? primary;

  return (
    <div className="product-visual">
      <figure className="product-figure">
        <ProductPhotoTransition id={current.id} active={resource === primary}>
          <DepthSurface className="product-figure-media">
            <Image key={resource} src={resource} fill sizes="(max-width: 800px) 92vw, 55vw"
              loading={resource === primary ? "eager" : undefined}
              alt={variant ? `Vista editorial de ${current.nombre} en ${variant.nombre}` : `Vista editorial de ${current.nombre}`} />
          </DepthSurface>
        </ProductPhotoTransition>
        <figcaption><span>{variant?.nombre ?? "Vista editorial"}</span><span>{variant?.estado === "provisional" ? "Previsualización provisional" : "Imagen editorial"}</span></figcaption>
      </figure>
      {variants.length > 0 && <fieldset className="product-colors glass">
        <legend>Color de la gorra</legend>
        <div className="product-color-options">
          {variants.map(item => <label key={item.id}>
            <input type="radio" name="color-producto" checked={sku === item.id} onChange={() => select(item.id)} />
            <span className="product-color-dot" style={{ backgroundColor: item.hex }} aria-hidden="true" />
            <span>{item.nombre}</span>
          </label>)}
        </div>
      </fieldset>}
    </div>
  );
}
