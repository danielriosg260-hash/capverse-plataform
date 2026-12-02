"use client";

import Image from "next/image";
import { useRef, type PointerEvent } from "react";
import { motion, useMotionTemplate, useScroll, useSpring, useTransform } from "framer-motion";
import { useCapverseReducedMotion } from "./useReducedMotion";

const reflectionSpring = { stiffness: 145, damping: 27 };

export function CollectionPreview() {
  const section = useRef<HTMLElement>(null);
  const reduced = useCapverseReducedMotion();
  const { scrollYProgress } = useScroll({ target: section, offset: ["start end", "end start"] });
  const imageY = useTransform(scrollYProgress, [0, 1], [-30, 35]);
  const inset = useTransform(scrollYProgress, [0, 0.44], ["inset(9% 8% 9% 8%)", "inset(0% 0% 0% 0%)"]);
  const subtitleY = useTransform(scrollYProgress, [0, 0.37], [22, 0]);
  const titleLead = useTransform(scrollYProgress, [0.08, 0.39], [24, 0]);
  const titleFinish = useTransform(scrollYProgress, [0.18, 0.48], [24, 0]);
  const glow = useTransform(scrollYProgress, [0, 0.49, 1], [0.24, 1, 0.32]);
  const textureScale = useTransform(scrollYProgress, [0, 0.3], [1.22, 1.08]);
  const textureOpacity = useTransform(scrollYProgress, [0, 0.2, 0.38], [1, 1, 0.18]);
  const constructionOpacity = useTransform(scrollYProgress, [0.28, 0.42, 0.72], [0, 1, 0.72]);
  const constructionY = useTransform(scrollYProgress, [0.28, 0.65], [18, -10]);
  const identityOpacity = useTransform(scrollYProgress, [0.26, 0.55], [.58, 1]);
  const identityY = useTransform(scrollYProgress, [0.26, 0.55], [14, 0]);
  const textureLabelY = useTransform(scrollYProgress, [0.25, 0.4], [8, 0]);
  const buildLabelY = useTransform(scrollYProgress, [0.32, 0.48], [10, 0]);
  const identityLabelY = useTransform(scrollYProgress, [0.39, 0.55], [12, 0]);
  const lightX = useSpring(50, reflectionSpring);
  const lightY = useSpring(50, reflectionSpring);
  const lightOpacity = useSpring(0, reflectionSpring);
  const reflection = useMotionTemplate`radial-gradient(ellipse at ${lightX}% ${lightY}%, rgb(224 245 173 / 23%), transparent 51%)`;

  function followPointer(event: PointerEvent<HTMLDivElement>) {
    if (reduced || event.pointerType !== "mouse") return;
    const area = event.currentTarget.getBoundingClientRect();
    lightX.set((event.clientX - area.left) / area.width * 100);
    lightY.set((event.clientY - area.top) / area.height * 100);
    lightOpacity.set(1);
  }

  return (
    <section ref={section} className="collection-preview shell" id="avance" aria-labelledby="preview-title">
      <motion.div className="preview-ambient" aria-hidden="true" style={reduced ? undefined : { opacity: glow }} />
      <motion.div className="preview-media" style={reduced ? undefined : { clipPath: inset }}
        onPointerMove={followPointer} onPointerLeave={() => lightOpacity.set(0)} onPointerCancel={() => lightOpacity.set(0)}>
        <motion.div className="preview-image" style={reduced ? undefined : { y: imageY, scale: textureScale }}>
          <Image
            src="/editorial/stitch-detail.webp"
            alt="Primer plano editorial de las costuras y el bordado de una gorra negra"
            fill
            sizes="(max-width: 760px) 100vw, 65vw"
          />
        </motion.div>
        <motion.div className="preview-texture-wash" aria-hidden="true" style={reduced ? undefined : { opacity: textureOpacity }} />
        {!reduced && <motion.div className="preview-reflection" aria-hidden="true"
          style={{ backgroundImage: reflection, opacity: lightOpacity }} />}
        <motion.div className="preview-construction" aria-hidden="true" style={reduced ? undefined : { opacity: constructionOpacity, y: constructionY }}>
          <span className="preview-seam preview-seam--one" />
          <span className="preview-seam preview-seam--two" />
          <span className="preview-node preview-node--one">01</span>
          <span className="preview-node preview-node--two">02</span>
        </motion.div>
      </motion.div>
      <div className="preview-copy">
        <motion.p className="eyebrow" style={reduced ? undefined : { y: subtitleY }}>La colección</motion.p>
        <h2 id="preview-title">
          <motion.span style={reduced ? undefined : { y: titleLead }}>Carácter en</motion.span>{" "}
          <motion.span style={reduced ? undefined : { y: titleFinish }}>cada costura.</motion.span>
        </h2>
        <motion.div className="preview-story" style={reduced ? undefined : { opacity: identityOpacity, y: identityY }}>
          <motion.p style={reduced ? undefined : { y: textureLabelY }}><span>01</span> Textura</motion.p>
          <motion.p style={reduced ? undefined : { y: buildLabelY }}><span>02</span> Construcción</motion.p>
          <motion.p style={reduced ? undefined : { y: identityLabelY }}><span>03</span> Identidad</motion.p>
        </motion.div>
      </div>
    </section>
  );
}
