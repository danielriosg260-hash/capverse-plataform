"use client";

import Image from "next/image";
import Link from "next/link";
import { useRef, type PointerEvent } from "react";
import { motion, useInView, useScroll, useSpring, useTransform, type MotionValue } from "framer-motion";
import { useCapverseReducedMotion } from "./useReducedMotion";

const flights = [
  { image: "urban-003", start: 0, end: .77, height: 17, tilt: -10, depth: .86 },
  { image: "urban-006", start: .12, end: .89, height: -8, tilt: 6, depth: .72 },
  { image: "urban-004", start: .23, end: 1, height: 12, tilt: -5, depth: 1.08 },
] as const;

function FloatingCap({ flight, progress, pointer, active }: {
  flight: typeof flights[number];
  progress: MotionValue<number>;
  pointer: MotionValue<number>;
  active: boolean;
}) {
  const { image, start, end, height, tilt, depth } = flight;
  const span = end - start;
  const x = useTransform(progress, [start, start + span * .2, start + span * .5, start + span * .8, end],
    ["-82vw", "-30vw", "0vw", "30vw", "82vw"]);
  const y = useTransform(progress, [start, (start + end) / 2, end], [height + 24, height - 28, height + 12]);
  const scale = useTransform(progress, [start, (start + end) / 2, end], [depth * .73, depth, depth * .82]);
  const rotate = useTransform(progress, [start, end], [tilt - 8, tilt + 9]);
  const parallax = useTransform(pointer, [-1, 1], [-12 * depth, 12 * depth]);

  return (
    <motion.div className={`identity-flight identity-flight--${image}`} data-flight={image}
      style={active ? { x, y, scale, rotate } : undefined}>
      <motion.div className="identity-flight-parallax" style={active ? { x: parallax } : undefined}>
        <div className="identity-flight-drift">
          <Image src={`/editorial/coverflow/${image}.webp`} alt="" fill sizes="(max-width: 680px) 44vw, 27vw" />
        </div>
      </motion.div>
    </motion.div>
  );
}

export function IdentityCampaign() {
  const section = useRef<HTMLElement>(null);
  const nearscreen = useInView(section, { margin: "160px 0px" });
  const visible = useInView(section);
  const reduced = useCapverseReducedMotion();
  const pointer = useSpring(0, { stiffness: 120, damping: 24 });
  const { scrollYProgress } = useScroll({ target: section, offset: ["start end", "end end"] });
  const orbit = useTransform(scrollYProgress, [0, 1], [-12, 12]);
  const active = !reduced && nearscreen;

  function move(event: PointerEvent<HTMLDivElement>) {
    if (!active || event.pointerType !== "mouse") return;
    const bounds = event.currentTarget.getBoundingClientRect();
    if (bounds.width) pointer.set(Math.max(-1, Math.min(1, 2 * (event.clientX - bounds.left) / bounds.width - 1)));
  }

  return (
    <section ref={section} className="identity-campaign shell" aria-labelledby="identity-title">
      <div className="identity-flight-stage" data-flight-active={active} data-flight-visible={visible && active} aria-hidden="true"
        onPointerMove={move} onPointerLeave={() => pointer.set(0)} onPointerCancel={() => pointer.set(0)}>
        <div className="identity-atmosphere" />
        <motion.div className="identity-ring identity-ring--outer" style={active ? { rotate: orbit } : undefined} />
        <motion.div className="identity-ring identity-ring--inner" style={active ? { rotate: orbit } : undefined} />
        {flights.map((flight) => <FloatingCap key={flight.image} flight={flight} progress={scrollYProgress} pointer={pointer} active={active} />)}
      </div>
      <div className="identity-copy">
        <p className="eyebrow">Identidad CAPVERSE</p>
        <h2 id="identity-title">La ciudad es<br /><span>tu pasarela.</span></h2>
        <p>Coronas estructuradas, perfiles bajos y viseras curvas. Encuentra la silueta que va contigo.</p>
        <div className="identity-actions">
          <Link className="action action--primary" href="/personalizar/urban-cap-classic">Personalizar mi gorra <span aria-hidden="true">↗</span></Link>
        </div>
      </div>
    </section>
  );
}
