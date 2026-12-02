"use client";

import Image from "next/image";
import { useRef } from "react";
import { motion, useScroll, useTransform } from "framer-motion";
import { useCapverseReducedMotion } from "./useReducedMotion";

export function CollectionPreview() {
  const section = useRef<HTMLElement>(null);
  const reduced = useCapverseReducedMotion();
  const { scrollYProgress } = useScroll({ target: section, offset: ["start end", "end start"] });
  const imageY = useTransform(scrollYProgress, [0, 1], [-30, 35]);
  const inset = useTransform(scrollYProgress, [0, 0.44], ["inset(9% 8% 9% 8%)", "inset(0% 0% 0% 0%)"]);
  const subtitleY = useTransform(scrollYProgress, [0, 0.37], [22, 0]);
  const titleY = useTransform(scrollYProgress, [0.08, 0.47], [36, 0]);
  const glow = useTransform(scrollYProgress, [0, 0.49, 1], [0.24, 1, 0.32]);
  const textureScale = useTransform(scrollYProgress, [0, 0.3], [1.22, 1.08]);
  const textureOpacity = useTransform(scrollYProgress, [0, 0.2, 0.38], [1, 1, 0.18]);
  const constructionOpacity = useTransform(scrollYProgress, [0.28, 0.42, 0.72], [0, 1, 0.72]);
  const constructionY = useTransform(scrollYProgress, [0.28, 0.65], [18, -10]);
  const identityOpacity = useTransform(scrollYProgress, [0.62, 0.78, 1], [0, 1, 1]);
  const identityY = useTransform(scrollYProgress, [0.62, 0.82], [34, 0]);

  return (
    <section ref={section} className="collection-preview shell" id="avance" aria-labelledby="preview-title">
      <motion.div className="preview-ambient" aria-hidden="true" style={reduced ? undefined : { opacity: glow }} />
      <motion.div className="preview-media" style={reduced ? undefined : { clipPath: inset }}>
        <motion.div className="preview-image" style={reduced ? undefined : { y: imageY, scale: textureScale }}>
          <Image
            src="/editorial/stitch-detail.webp"
            alt="Primer plano editorial de las costuras y el bordado de una gorra negra"
            fill
            sizes="(max-width: 760px) 100vw, 65vw"
          />
        </motion.div>
        <motion.div className="preview-texture-wash" aria-hidden="true" style={reduced ? undefined : { opacity: textureOpacity }} />
        <motion.div className="preview-construction" aria-hidden="true" style={reduced ? undefined : { opacity: constructionOpacity, y: constructionY }}>
          <span className="preview-seam preview-seam--one" />
          <span className="preview-seam preview-seam--two" />
          <span className="preview-node preview-node--one">01</span>
          <span className="preview-node preview-node--two">02</span>
        </motion.div>
      </motion.div>
      <div className="preview-copy">
        <motion.p className="eyebrow" style={reduced ? undefined : { y: subtitleY }}>La colección</motion.p>
        <motion.h2 id="preview-title" style={reduced ? undefined : { y: titleY }}>Carácter en<br />cada costura.</motion.h2>
        <motion.div className="preview-story" aria-live="polite" style={reduced ? undefined : { opacity: identityOpacity, y: identityY }}>
          <p><span>01</span> Textura</p>
          <p><span>02</span> Construcción</p>
          <p><span>03</span> Identidad</p>
        </motion.div>
      </div>
    </section>
  );
}
