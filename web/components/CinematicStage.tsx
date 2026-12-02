"use client";

import { useEffect, useRef, type PointerEvent, type ReactNode } from "react";
import {
  motion, useInView, useMotionTemplate, useMotionValue,
  useScroll, useSpring, useTransform, type MotionStyle, type MotionValue,
} from "framer-motion";
import { useCapverseReducedMotion } from "./useReducedMotion";

const spring = { stiffness: 105, damping: 24, mass: 0.65 };
const clamp = (value: number) => Math.max(-1, Math.min(1, value));

export function CinematicStage({ children, artwork }: { children: ReactNode; artwork: ReactNode }) {
  const stage = useRef<HTMLElement>(null);
  const visible = useInView(stage);
  const reduced = useCapverseReducedMotion();
  const x = useSpring(0, spring);
  const y = useSpring(0, spring);
  const actionX = useSpring(0, spring);
  const actionY = useSpring(0, spring);
  const light = useSpring(0, spring);
  const aim = useMotionValue("50% 50%");
  const { scrollYProgress } = useScroll({ target: stage, offset: ["start start", "end start"] });

  const imageX = useTransform(x, [-1, 1], [-20, 20]);
  const imageY = useTransform(
    [y, scrollYProgress],
    ([pointer, progress]: number[]) => pointer * 13 + progress * 72,
  );
  const imageScale = useTransform(scrollYProgress, [0, 1], [1.055, 1.15]);
  const roll = useTransform(x, [-1, 1], [-2.2, 2.2]);
  const pitch = useTransform(y, [-1, 1], [2, -2]);
  const copyY = useTransform(scrollYProgress, [0, 1], [0, -26]);
  const imageOpacity = useTransform(scrollYProgress, [0, 0.25, 1], [1, 1, 0.25]);
  const frameX = useTransform(x, [-1, 1], [12, -12]);
  const frameY = useTransform(scrollYProgress, [0, 1], [0, -48]);
  const atmosphereX = useTransform(x, [-1, 1], [30, -30]);
  const atmosphereY = useTransform(scrollYProgress, [0, 1], [0, -64]);
  const lightX = useTransform(x, [-1, 1], [0, 100]);
  const lightY = useTransform(y, [-1, 1], [0, 100]);
  const spotlight = useMotionTemplate`radial-gradient(ellipse at ${lightX}% ${lightY}%, rgb(208 224 240 / 24%), transparent 53%)`;

  function move(event: PointerEvent<HTMLElement>) {
    if (reduced || event.pointerType !== "mouse" || !matchMedia("(hover: hover) and (pointer: fine)").matches) return;

    const rect = event.currentTarget.getBoundingClientRect();
    x.set(clamp(2 * (event.clientX - rect.left) / rect.width - 1));
    y.set(clamp(2 * (event.clientY - rect.top) / rect.height - 1));
    light.set(1);
    const target = event.target instanceof Element ? event.target.closest(".hero-action") : null;
    if (target) {
      const button = target.getBoundingClientRect();
      actionX.set(clamp(2 * (event.clientX - button.left) / button.width - 1) * 6);
      actionY.set(clamp(2 * (event.clientY - button.top) / button.height - 1) * 4);
      aim.set(`${(event.clientX - button.left) / button.width * 100}% ${(event.clientY - button.top) / button.height * 100}%`);
    } else {
      actionX.set(0);
      actionY.set(0);
      aim.set("50% 50%");
    }
  }

  function reset() {
    x.set(0);
    y.set(0);
    actionX.set(0);
    actionY.set(0);
    light.set(0);
    aim.set("50% 50%");
  }

  useEffect(() => {
    if (!visible || reduced) {
      x.jump(0);
      y.jump(0);
      actionX.jump(0);
      actionY.jump(0);
      light.jump(0);
      aim.set("50% 50%");
    }
  }, [visible, reduced, x, y, actionX, actionY, light, aim]);

  const actionStyle: MotionStyle & Record<"--action-x" | "--action-y" | "--action-light", MotionValue<number> | MotionValue<string>> = {
    "--action-x": actionX, "--action-y": actionY, "--action-light": aim,
  };

  return (
    <motion.section
      ref={stage}
      className="hero shell cinematic-stage"
      aria-labelledby="hero-title"
      data-in-view={visible}
      onPointerMove={move}
      onPointerLeave={reset}
      style={actionStyle}
    >
      <div className="hero-visual">
        <motion.div className="hero-image-plane" style={reduced ? undefined : {
          x: imageX, y: imageY, rotateY: roll, rotateX: pitch, scale: imageScale, opacity: imageOpacity,
        }}>
          <div className="hero-image-reveal">{artwork}</div>
        </motion.div>
        <motion.div className="hero-air-plane" aria-hidden="true"
          style={reduced ? undefined : { x: atmosphereX, y: atmosphereY }} />
        <div className="hero-dust" aria-hidden="true" />
        <motion.div className="hero-spotlight" aria-hidden="true" style={{ backgroundImage: spotlight, opacity: light }} />
      </div>
      <motion.div className="hero-register" aria-hidden="true" style={reduced ? undefined : { x: frameX, y: frameY }}>
        <span /><span /><span />
      </motion.div>
      <motion.div className="hero-copy" style={reduced ? undefined : { y: copyY }}>{children}</motion.div>
    </motion.section>
  );
}
