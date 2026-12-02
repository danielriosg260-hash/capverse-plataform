"use client";

import Image from "next/image";
import { useState } from "react";
import { ProductPhotoTransition } from "../ProductPhotoTransition";
import type { Cap } from "@/types/cap";
import { colorName } from "@/data/catalogo";

export function ProductGallery({ product }: { product: Cap }) {
  const variants = product.variantes ?? product.colores.map((hex, index) => ({
    id: `${product.id}-${index}`, nombre: colorName(hex), hex, imagen: product.imagenEditorial ?? product.imagenes[0], disponible: false,
  }));
  const primary = variants.find((variant) => variant.disponible)?.imagen ?? product.imagenEditorial ?? product.imagenes[0];
  const [resource, setResource] = useState(primary);
  const [variant, setVariant] = useState(variants.find((item) => item.disponible) ?? variants[0]);
  const label = "Vista editorial";

  return (
    <div className="product-visual">
      <figure className="product-figure">
        <ProductPhotoTransition id={product.id}>
        <div className="product-figure-media">
          <Image key={resource} src={resource} fill sizes="(max-width: 800px) 100vw, 58vw" preload={resource === primary}
            alt={`${label} de ${product.nombre}`} />
        </div>
        </ProductPhotoTransition>
        <figcaption>{label}</figcaption>
      </figure>
      <fieldset className="product-colors glass">
        <legend>Variantes de color</legend>
        <div className="product-color-options">
          {variants.map((item) => (
            <label key={item.id}>
              <input type="radio" name="color-producto" checked={variant?.id === item.id} onChange={() => {
                setVariant(item);
                setResource(item.disponible ? item.imagen : primary);
                window.dispatchEvent(new CustomEvent("capverse:variant", { detail: { productId: product.id, variant: item } }));
              }} />
              <span className="product-color-dot" style={{ backgroundColor: item.hex }} aria-hidden="true" />
              <span>{item.nombre}</span>
            </label>
          ))}
        </div>
        {variant && <p>{variant.disponible
          ? variant.estado === "provisional"
            ? "Previsualización provisional; imagen comercial pendiente."
            : "Variante representada visualmente."
          : "Variante pendiente de representación visual."}</p>}
      </fieldset>
    </div>
  );
}
