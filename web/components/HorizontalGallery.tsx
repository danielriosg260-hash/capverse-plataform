"use client";
import { CommercialPrice } from "@/components/commerce/Catalogue";

import Image from "next/image";
import { ProductDetailLink } from "./catalogo/ProductDetailLink";
import { motion } from "framer-motion";
import { useCapverseReducedMotion } from "./useReducedMotion";
import { DepthSurface } from "./DepthSurface";
import type { Cap } from "@/types/cap";
import { productImage, productPath } from "@/data/catalogo";
import { ProductPhotoTransition } from "./ProductPhotoTransition";

export function HorizontalGallery({ caps }: { caps: Cap[] }) {
  const reduced = useCapverseReducedMotion();
  return (
    <ul className="product-grid" aria-label="Selección de gorras">
      {caps.map((cap, position) => (
        <motion.li key={cap.id}
          initial={reduced ? false : { y: 14 }}
          whileInView={{ y: 0 }}
          viewport={{ once: true, amount: .18 }}
          transition={reduced ? { duration: 0 } : { duration: .46, delay: Math.min(position, 2) * .045, ease: [.16, 1, .3, 1] }}>
          <article className="product-card glass" id={"producto-" + cap.id} tabIndex={-1}>
            <ProductDetailLink className="lookbook-product-link" href={productPath(cap)} aria-label={`Ver ficha de ${cap.nombre}`}>
              <ProductPhotoTransition id={cap.id}>
              <DepthSurface className="product-image">
              <Image
                src={productImage(cap)}
                alt=""
                fill
                loading={position < 2 ? "eager" : "lazy"}
                sizes="(max-width: 520px) 100vw, (max-width: 960px) 50vw, 33vw"
              />
              </DepthSurface>
              </ProductPhotoTransition>
            </ProductDetailLink>
            <div className="product-copy lookbook-product-copy">
              <p className="eyebrow">{cap.edicion}</p>
              <h2>{cap.nombre}</h2>
              <p>{cap.fraseEditorial}</p>
              <details className="product-details">
                <summary aria-label={`Detalles de ${cap.nombre}`}>Detalles <span className="detail-icon" aria-hidden="true" /></summary>
                <p>{cap.descripcion}</p>
                <p className="product-silhouette">{cap.silueta}</p>
                <p className="product-price">Valor de referencia <strong>{<CommercialPrice product={cap} />}</strong></p>
              </details>
            </div>
          </article>
        </motion.li>
      ))}
    </ul>
  );
}
