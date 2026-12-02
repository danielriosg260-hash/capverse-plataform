"use client";

import Image from "next/image";
import Link from "next/link";
import { useRef } from "react";
import { motion, useScroll, useTransform } from "framer-motion";
import { useCapverseReducedMotion } from "./useReducedMotion";

export function IdentityCampaign() {
  const section = useRef<HTMLElement>(null);
  const reduced = useCapverseReducedMotion();
  const { scrollYProgress } = useScroll({ target: section, offset: ["start end", "end start"] });
  const leftY = useTransform(scrollYProgress, [0, 1], [80, -50]);
  const rightY = useTransform(scrollYProgress, [0, 1], [20, -95]);
  const productScale = useTransform(scrollYProgress, [0, .52, 1], [.82, 1.02, 1]);
  const orbit = useTransform(scrollYProgress, [0, 1], [-12, 12]);

  return (
    <section ref={section} className="identity-campaign shell" aria-labelledby="identity-title">
      <motion.div className="identity-atmosphere" aria-hidden="true" />
      <motion.div className="identity-ring identity-ring--outer" aria-hidden="true" style={reduced ? undefined : { rotate: orbit }} />
      <motion.div className="identity-ring identity-ring--inner" aria-hidden="true" style={reduced ? undefined : { rotate: orbit }} />
      <motion.div className="identity-product identity-product--left" aria-hidden="true" style={reduced ? undefined : { y: leftY, scale: productScale }}>
        <Image src="/editorial/coverflow/urban-003.webp" alt="" fill sizes="(max-width: 760px) 38vw, 26vw" />
      </motion.div>
      <motion.div className="identity-product identity-product--right" aria-hidden="true" style={reduced ? undefined : { y: rightY, scale: productScale }}>
        <Image src="/editorial/coverflow/urban-006.webp" alt="" fill sizes="(max-width: 760px) 38vw, 26vw" />
      </motion.div>
      <motion.div className="identity-copy">
        <p className="eyebrow">Identidad CAPVERSE</p>
        <h2 id="identity-title">La ciudad es<br /><span>tu pasarela.</span></h2>
        <p>Coronas estructuradas, perfiles bajos y viseras curvas. Encuentra la silueta que va contigo.</p>
        <div className="identity-actions">
          <Link className="action action--primary" href="/catalogo">Explorar colección <span aria-hidden="true">↗</span></Link>
          <Link className="action action--secondary" href="/personalizar/urban-cap-classic">Personalizar mi gorra <span aria-hidden="true">↗</span></Link>
        </div>
      </motion.div>
    </section>
  );
}
