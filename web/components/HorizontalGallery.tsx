"use client";

import Image from "next/image";
import { motion } from "framer-motion";
import { useCapverseReducedMotion } from "./useReducedMotion";
import type { Cap } from "@/types/cap";
import { formatPrice } from "@/data/catalogo";

export function HorizontalGallery({ caps }: { caps: Cap[] }) {
  const reduced = useCapverseReducedMotion();
  return (
    <ul className="product-grid" aria-label="Selección de gorras">
      {caps.map((cap) => (
        <motion.li key={cap.id}
          initial={reduced ? false : { opacity: 0, y: 24, scale: .98 }}
          whileInView={{ opacity: 1, y: 0, scale: 1 }}
          viewport={{ once: true, amount: .18 }}
          transition={reduced ? { duration: 0 } : { duration: .62, delay: Math.min(caps.indexOf(cap), 5) * .055, ease: [.16, 1, .3, 1] }}>
          <article className="product-card glass" id={"producto-" + cap.id} tabIndex={-1}>
            <div className="product-image">
              <Image
                src={cap.imagenes[0]}
                alt=""
                fill
                sizes="(max-width: 520px) 100vw, (max-width: 960px) 50vw, 33vw"
              />
            </div>
            <div className="product-copy">
              <p className="eyebrow">{cap.edicion}</p>
              <h3>{cap.nombre}</h3>
              <details className="product-details">
                <summary aria-label={`Detalles de ${cap.nombre}`}>Detalles <span className="detail-icon" aria-hidden="true" /></summary>
                <p>{cap.descripcion}</p>
                <p className="product-silhouette">{cap.silueta}</p>
                <p className="product-price">Valor de referencia <strong>{formatPrice(cap.precio)}</strong></p>
              </details>
            </div>
          </article>
        </motion.li>
      ))}
    </ul>
  );
}
