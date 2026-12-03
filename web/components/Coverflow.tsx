"use client";
import { CommercialPrice } from "@/components/commerce/Catalogue";

import Image from "next/image";
import Link from "next/link";
import { FavoriteButton } from "./catalogo/favorites";
import { AnimatePresence, motion, useInView } from "framer-motion";
import { useCapverseReducedMotion } from "./useReducedMotion";
import type { Cap } from "@/types/cap";
import { useCoverflowNavigation } from "./useCoverflowNavigation";
import { colorName } from "@/data/catalogo";

const spring = { type: "spring", stiffness: 175, damping: 25, mass: 0.85 } as const;
const instant = { duration: 0 };
const dimensions = (index: number) => String(index).padStart(2, "0");

export function Coverflow({ caps }: { caps: Cap[] }) {
  const navigation = useCoverflowNavigation(caps.length);
  const { active, choose, step, viewport, drag, light, handlers, onKeyDown } = navigation;
  const reduced = useCapverseReducedMotion();
  const inView = useInView(viewport);
  const product = caps[active];

  if (!product) return null;

  return (
    <div className="coverflow" role="region" aria-label="Siluetas CAPVERSE" aria-roledescription="carrusel" onKeyDown={onKeyDown}>
      <div
        ref={viewport}
        className="coverflow-viewport"
        tabIndex={0}
        aria-label="Usa las flechas izquierda y derecha para explorar"
        data-active={active}
        data-in-view={inView}
        {...handlers}
      >
        <motion.div className="coverflow-glow" aria-hidden="true" style={reduced ? undefined : { x: light }}>
          <AnimatePresence initial={false}>
            <motion.div
              key={product.id}
              initial={reduced ? false : { opacity: 0, scale: 0.86 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0 }}
              transition={reduced ? instant : { duration: 0.45 }}
            />
          </AnimatePresence>
        </motion.div>
        <div className="coverflow-floor" aria-hidden="true" />
        <motion.div className="coverflow-track" style={reduced ? undefined : { x: drag }}>
          {caps.map((cap, index) => {
            const offset = index - active;
            const distance = Math.abs(offset);
            const sign = Math.sign(offset);
            const src = cap.imagenEditorial ?? cap.imagenes[0];

            return (
              <motion.button
                key={cap.id}
                type="button"
                aria-label={`Seleccionar ${cap.nombre}`}
                aria-current={offset === 0 ? "true" : undefined}
                aria-hidden={distance > 2 || undefined}
                tabIndex={-1}
                data-offset={offset}
                className="coverflow-slide"
                onClick={() => {
                  choose(index);
                  viewport.current?.focus({ preventScroll: true });
                }}
                initial={false}
                animate={{
                  x: `${sign * (distance === 1 ? 74 : 122 + (distance - 2) * 38)}%`,
                  z: reduced ? 0 : -distance * 105,
                  rotateY: reduced ? 0 : sign * -35,
                  scale: Math.max(0.53, 1 - distance * 0.15),
                  opacity: distance > 2 ? 0 : distance === 0 ? 1 : distance === 1 ? 0.78 : 0.52,
                }}
                transition={reduced ? instant : spring}
                style={{ zIndex: caps.length - distance }}
              >
                <span className="coverflow-shadow" aria-hidden="true" />
                <Image src={src} alt="" fill sizes="(max-width: 600px) 74vw, (max-width: 960px) 52vw, 43vw" draggable={false} />
              </motion.button>
            );
          })}
        </motion.div>
      </div>

      <div className="coverflow-toolbar glass">
        <p className="coverflow-hint">Arrastra o usa las flechas</p>
        <div className="coverflow-controls">
          <button type="button" aria-label="Producto anterior" onClick={() => step(-1)} disabled={active === 0}>←</button>
          <span className="coverflow-count" aria-hidden="true">{dimensions(active + 1)} <span>/</span> {dimensions(caps.length)}</span>
          <button type="button" aria-label="Producto siguiente" onClick={() => step(1)} disabled={active === caps.length - 1}>→</button>
        </div>
        <div className="coverflow-dots" role="group" aria-label="Seleccionar producto">
          {caps.map((cap, index) => (
            <button key={cap.id} type="button" aria-label={`${index + 1}. ${cap.nombre}`} aria-current={index === active ? "true" : undefined} onClick={() => choose(index)} />
          ))}
        </div>
      </div>

      <p className="sr-only" role="status" aria-atomic="true">{product.nombre}, {active + 1} de {caps.length}</p>
      <div className="coverflow-info glass">
        <AnimatePresence initial={false} mode="popLayout">
          <motion.div
            key={product.id}
            className="coverflow-product"
            initial={reduced ? false : { opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={reduced ? { opacity: 0 } : { opacity: 0, y: -8 }}
            transition={reduced ? instant : { duration: 0.24 }}
          >
            <div>
              <p className="eyebrow">{product.edicion}</p>
              <h3>{product.nombre}</h3>
              <p>{product.silueta}</p>
            </div>
            <div className="coverflow-product-secondary">
              <p className="coverflow-quote">«{product.fraseEditorial}»</p>
              <div className="coverflow-swatches" aria-label="Colores del producto">
                {product.colores.map((color) => <span key={color} title={colorName(color)} style={{ backgroundColor: color }} />)}
                <span className="sr-only">{product.colores.map(colorName).join(", ")}</span>
              </div>
              <p>Valor de referencia <strong>{<CommercialPrice product={product} />}</strong></p>
            </div>
          </motion.div>
        </AnimatePresence>
        <div className="coverflow-product-actions">
          <Link className="action action--primary" href={"/producto/" + product.slug}>
            Explorar producto <span aria-hidden="true">↗</span>
          </Link>
          <FavoriteButton id={product.id} name={product.nombre} />
        </div>
      </div>
      <p className="coverflow-concept">Imágenes conceptuales de la colección</p>
    </div>
  );
}
