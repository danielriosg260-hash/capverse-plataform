"use client";

import { Suspense, useEffect, useRef } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { OrbitControls } from "@react-three/drei";
import { Vector2, type Group } from "three";
import type { CapStudio } from "@/types/cap";
import type { LabDesign } from "@/components/customizer/design";
import { CapModel } from "@/components/studio/StudioScene";

const poses = { frontal: 0, lateral: Math.PI / 2, posterior: Math.PI };
// Profile and seating plane are in GLB meters, relative to avatar_anchor.
const capSeatY = -.005;
const headProfile = [
  [0, -.19], [.037, -.184], [.055, -.165], [.072, -.133], [.083, -.101],
  [.087, -.065], [.089, -.022], [.087, .003], [.079, .026], [.064, .044],
  [.042, .057], [.017, .064], [0, .066],
].map(([radius, height]) => new Vector2(radius, height));

function Mannequin({ studio, design, backward, pose, motion, onReady }: {
  studio: CapStudio; design: LabDesign; backward: boolean; pose: keyof typeof poses; motion: boolean; onReady: () => void;
}) {
  const body = useRef<Group>(null);
  useFrame(({ clock }) => {
    if (body.current) body.current.rotation.y = poses[pose] + (motion ? Math.sin(clock.elapsedTime * 1.1) * .15 : 0);
  });
  return <group ref={body} rotation-y={poses[pose]}>
    <mesh scale={[1, 1, 1.04]}>
      <latheGeometry args={[headProfile, 64]} />
      <meshStandardMaterial color="#8a929f" roughness={.83} />
    </mesh>
    <mesh position={[0, -.104, .081]} scale={[.015, .022, .019]}><sphereGeometry /><meshStandardMaterial color="#8a929f" roughness={.83} /></mesh>
    {[-.085, .085].map((x) => <mesh key={x} position={[x, -.088, 0]} scale={[.012, .025, .017]}>
      <sphereGeometry /><meshStandardMaterial color="#8a929f" roughness={.83} />
    </mesh>)}
    <mesh position={[0, -.186, 0]}><cylinderGeometry args={[.047, .052, .095, 32]} /><meshStandardMaterial color="#8a929f" roughness={.83} /></mesh>
    <mesh position={[0, -.249, 0]} scale={[.183, .059, .093]}><sphereGeometry args={[1, 40, 24]} /><meshStandardMaterial color="#282e39" roughness={.88} /></mesh>
    <group rotation-y={backward ? Math.PI : 0} position-y={capSeatY}>
      <CapModel studio={studio} design={design} ready={onReady} animate={false} engaged={false} reduced anchored />
    </group>
  </group>;
}
function ContextLoss({ onLoss }: { onLoss: () => void }) {
  const canvas = useThree((state) => state.gl.domElement);
  useEffect(() => {
    const lost = (event: Event) => { event.preventDefault(); onLoss(); };
    canvas.addEventListener("webglcontextlost", lost);
    return () => canvas.removeEventListener("webglcontextlost", lost);
  }, [canvas, onLoss]);
  return null;
}

export default function AvatarScene({ onLoss, ...props }: Parameters<typeof Mannequin>[0] & { onLoss: () => void }) {
  return <Canvas dpr={[1, 1.5]} frameloop={props.motion ? "always" : "demand"}
    camera={{ position: [.29, .092, .62], fov: 39, near: .03, far: 6 }}
    fallback={<p role="status">WebGL 2 no está disponible.</p>}>
    <ContextLoss onLoss={onLoss} />
    <color attach="background" args={["#12151c"]} />
    <hemisphereLight args={["#e9efff", "#4c5260", 1.6]} />
    <directionalLight position={[.36, .59, .6]} intensity={2.35} color="#fff7ef" />
    <directionalLight position={[-.2, .4, -.47]} intensity={2.8} color="#e2ecff" />
    <OrbitControls target={[0, -.09, 0]} enablePan={false} minDistance={.43} maxDistance={1.05} enableDamping={props.motion} />
    <Suspense fallback={null}><Mannequin {...props} /></Suspense>
  </Canvas>;
}
