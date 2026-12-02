"use client";

import { Suspense, useEffect, useMemo, useRef, type ComponentRef } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { OrbitControls } from "@react-three/drei";
import type { Group } from "three";
import type { CapStudio } from "@/types/cap";
import type { LabDesign } from "@/components/customizer/design";
import { CapModel } from "@/components/studio/StudioScene";
import { createMannequin } from "./mannequin-geometry";

const poses = { frontal: 0, lateral: Math.PI / 2, posterior: Math.PI };
type Pose = keyof typeof poses;
const graphite = "#626978";
const cameraHome = [0, .01, .88] as const;
const cameraTarget = [0, -.13, 0] as const;

function Mannequin({ studio, design, backward, pose, motion, onReady }: {
  studio: CapStudio; design: LabDesign; backward: boolean; pose: Pose; motion: boolean; onReady: () => void;
}) {
  const body = useRef<Group>(null);
  const geometry = useMemo(() => createMannequin(), []);
  useEffect(() => () => {
    geometry.head.dispose();
    geometry.torso.dispose();
  }, [geometry]);

  useFrame(({ clock }) => {
    if (body.current) body.current.rotation.y = poses[pose] + (motion ? Math.sin(clock.elapsedTime * 1.1) * .13 : 0);
  });

  return <group ref={body} rotation-y={poses[pose]}>
    <mesh geometry={geometry.head} castShadow receiveShadow>
      <meshStandardMaterial color={graphite} roughness={.67} metalness={.1} />
    </mesh>
    {[-1, 1].map((side) => <group key={side} position={[side * .078, -.112, -.011]} rotation-z={side * -.18}>
      <mesh scale={[.01, .025, .014]} castShadow>
        <sphereGeometry args={[1, 24, 16]} />
        <meshStandardMaterial color={graphite} roughness={.67} metalness={.1} />
      </mesh>
      <mesh position={[side * .007, .002, .003]} scale={[.003, .014, .007]}>
        <sphereGeometry args={[1, 20, 14]} />
        <meshStandardMaterial color="#3f4551" roughness={.79} />
      </mesh>
    </group>)}
    <mesh geometry={geometry.torso} castShadow receiveShadow>
      <meshStandardMaterial color="#3b424f" roughness={.76} metalness={.09} />
    </mesh>
    {/* The head's fitted ring at y=0 meets the pilot's rebased avatar_anchor. */}
    <group rotation-y={backward ? Math.PI : 0}>
      <CapModel studio={studio} design={design} ready={onReady} animate={false} engaged={false} reduced anchored />
    </group>
  </group>;
}

function CameraControls({ pose, motion }: { pose: Pose; motion: boolean }) {
  const controls = useRef<ComponentRef<typeof OrbitControls>>(null);
  const camera = useThree((state) => state.camera);
  useEffect(() => {
    camera.position.set(...cameraHome);
    controls.current?.target.set(...cameraTarget);
    controls.current?.update();
  }, [camera, pose]);
  return <OrbitControls ref={controls} target={cameraTarget} enablePan={false} minDistance={.53} maxDistance={1.25} enableDamping={motion} />;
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
  return <Canvas dpr={[1, 1.5]} shadows frameloop={props.motion ? "always" : "demand"}
    camera={{ position: cameraHome, fov: 40, near: .03, far: 5 }}
    fallback={<p role="status">WebGL 2 no está disponible.</p>}>
    <ContextLoss onLoss={onLoss} />
    <color attach="background" args={["#10141b"]} />
    <hemisphereLight args={["#e3edff", "#363d4b", 1.38]} />
    <directionalLight position={[.36, .53, .52]} intensity={2.3} color="#fff4e6" castShadow
      shadow-mapSize-width={1024} shadow-mapSize-height={1024} shadow-normalBias={.002}
      shadow-camera-left={-.32} shadow-camera-right={.32} shadow-camera-top={.32} shadow-camera-bottom={-.32} />
    <directionalLight position={[-.38, .12, .38]} intensity={1.2} color="#c5d8ff" />
    <directionalLight position={[-.4, .35, -.48]} intensity={2.4} color="#dfefa9" />
    <mesh position={[0, -.338, 0]} receiveShadow>
      <cylinderGeometry args={[.168, .173, .026, 64]} />
      <meshStandardMaterial color="#242a34" roughness={.56} metalness={.34} />
    </mesh>
    <mesh position={[0, -.349, 0]}>
      <cylinderGeometry args={[.173, .173, .003, 64]} />
      <meshStandardMaterial color="#7f8f51" roughness={.55} metalness={.21} />
    </mesh>
    <CameraControls pose={props.pose} motion={props.motion} />
    <Suspense fallback={null}><Mannequin {...props} /></Suspense>
  </Canvas>;
}
