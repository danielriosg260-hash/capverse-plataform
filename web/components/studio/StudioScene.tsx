"use client";

import { useEffect, useMemo, useRef, type ComponentRef, type RefObject } from "react";
import { OrbitControls } from "@react-three/drei";
import { useFrame, useLoader, useThree } from "@react-three/fiber";
import { Color, Group, Mesh, MeshStandardMaterial, Spherical, Vector3 } from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import type { CapStudio, CapStudioDesign } from "@/types/cap";
import type { CameraCommand } from "./studio-types";
import { finishes, type LabDesign, type LabPart } from "../customizer/design";
import { CrownGraphics } from "../customizer/CrownGraphics";

type Controls = ComponentRef<typeof OrbitControls>;
const minZoom = .315;
const maxZoom = .95;

export function CapModel({ studio, design, ready, animate, engaged, reduced, highlight, anchored = false, finishMaterialMotionRef }: {
  studio: CapStudio; design: CapStudioDesign & Partial<LabDesign>; ready: () => void;
  animate: boolean; engaged: boolean; reduced: boolean; highlight?: LabPart; anchored?: boolean;
  finishMaterialMotionRef?: RefObject<(() => void) | null>;
}) {
  const { scene } = useLoader(GLTFLoader, studio.modelo.src);
  const invalidate = useThree((state) => state.invalidate);
  const group = useRef<Group>(null);
  const phase = useRef(0);
  const startedAt = useRef<number | null>(null);
  const colorsInitialized = useRef(false);
  const colorMotion = useRef(new Map<MeshStandardMaterial, { from: Color; to: Color; started: number }>());
  const owned = useMemo(() => {
    const object = scene.clone(true);
    const byName = new Map<string, MeshStandardMaterial>();
    const initial = new Map<string, MeshStandardMaterial>();
    object.traverse((item) => {
      if (!(item instanceof Mesh) || !(item.material instanceof MeshStandardMaterial)) return;
      const source = item.material;
      let material = byName.get(source.name);
      if (!material) {
        material = source.clone();
        byName.set(source.name, material);
        initial.set(source.name, source);
      }
      item.material = material;
      item.castShadow = true;
    });
    return { object, byName, initial };
  }, [scene]);

  const anchor = anchored ? owned.object.getObjectByName(studio.anclajeAvatar)?.position : undefined;
  const { colores, acabados, graphics } = design;
  useEffect(() => {
    for (const [part, hex] of Object.entries(colores)) {
      const key = studio.materiales[part as keyof typeof studio.materiales]?.nombre ?? "";
      const material = owned.byName.get(key);
      const original = owned.initial.get(key);
      if (!material || !original) continue;
      const target = new Color(hex);
      if (finishMaterialMotionRef && colorsInitialized.current && !reduced && !engaged && !material.color.equals(target)) {
        colorMotion.current.set(material, { from: material.color.clone(), to: target, started: performance.now() });
      } else {
        colorMotion.current.delete(material);
        material.color.copy(target);
      }
      const finish = acabados?.[part as LabPart];
      material.roughness = finish ? finishes[finish].roughness : original.roughness;
      material.normalScale.copy(original.normalScale).multiplyScalar(1.35);
      if (finish && material.normalMap) material.normalScale.setScalar(finishes[finish].normal);
    }
    invalidate();
    colorsInitialized.current = true;
  }, [colores, acabados, studio, owned, invalidate, finishMaterialMotionRef, reduced, engaged]);

  useEffect(() => {
    if (!finishMaterialMotionRef) return;
    const transitions = colorMotion.current;
    finishMaterialMotionRef.current = () => {
      transitions.forEach(({ to }, material) => material.color.copy(to));
      transitions.clear();
    };
    return () => {
      finishMaterialMotionRef.current = null;
      transitions.clear();
    };
  }, [finishMaterialMotionRef, owned]);

  useEffect(() => {
    const name = highlight && studio.materiales[highlight]?.nombre;
    const material = name ? owned.byName.get(name) : undefined;
    if (!material || reduced) return;
    material.emissive.set("#b8ff52");
    material.emissiveIntensity = .18;
    invalidate();
    const clear = () => { material.emissiveIntensity = 0; invalidate(); };
    const timeout = window.setTimeout(clear, 390);
    return () => { window.clearTimeout(timeout); clear(); };
  }, [highlight, reduced, studio, owned, invalidate]);

  useEffect(() => {
    ready();
    invalidate();
    return () => owned.byName.forEach((material) => material.dispose());
  }, [owned, ready, invalidate]);

  useFrame((state, dt) => {
    colorMotion.current.forEach(({ from, to, started }, material) => {
      const progress = Math.min(1, (performance.now() - started) / 210);
      material.color.lerpColors(from, to, 1 - (1 - progress) ** 3);
      if (progress === 1) colorMotion.current.delete(material);
    });
    if (colorMotion.current.size) state.invalidate();
    const object = group.current;
    if (!object) return;
    startedAt.current ??= performance.now();
    const progress = reduced ? 1 : Math.min(1, (performance.now() - startedAt.current) / 460);
    const enter = (1 - progress) ** 3;
    if (animate && !engaged) phase.current += Math.min(dt, .045);
    const idleY = animate && !engaged ? Math.sin(phase.current * 1.6) * .003 : 0;
    object.position.y = studio.posicion[1] - enter * .022 + idleY;
    object.scale.setScalar(studio.escala * (1 - enter * .07));
    if (enter > 0 || (animate && !engaged)) state.invalidate();
  });

  return <group ref={group} position={studio.posicion} scale={studio.escala}><group position={anchor ? [-anchor.x, -anchor.y, -anchor.z] : undefined}><primitive object={owned.object} dispose={null} />
    {graphics && (graphics.text?.value.trim() || graphics.patch || graphics.image) && <CrownGraphics object={owned.object} graphics={graphics} />}
  </group></group>;
}

export function CameraRig({ studio, command, reduced, auto, wheel, gestures, onEngaged }: {
  studio: CapStudio; command: CameraCommand | null; reduced: boolean; auto: boolean;
  wheel: boolean; gestures: boolean; onEngaged: (value: boolean) => void;
}) {
  const controls = useRef<Controls>(null);
  const previous = useRef<CameraCommand | null>(null);
  const goal = useRef<{ position: Vector3; target: Vector3; offset: Spherical; end: Spherical; startedAt: number } | null>(null);
  const camera = useThree((state) => state.camera);
  const canvas = useThree((state) => state.gl.domElement);
  const invalidate = useThree((state) => state.invalidate);
  const initial = useMemo(() => new Vector3(...studio.camaras.general.objetivo), [studio]);

  useEffect(() => { invalidate(); }, [command, auto, reduced, invalidate]);

  useFrame((state, delta) => {
    const orbit = controls.current;
    if (!orbit) return;
    if (command && previous.current !== command) {
      previous.current = command;
      const action = command.action;
      const offset = new Spherical().setFromVector3(camera.position.clone().sub(orbit.target));
      const end = offset.clone();
      const target = orbit.target.clone();
      if (action === "izquierda" || action === "derecha") end.theta += action === "izquierda" ? -.55 : .55;
      else if (action === "acercar" || action === "alejar") {
        end.radius = Math.min(maxZoom, Math.max(minZoom, offset.radius * (action === "acercar" ? .82 : 1.22)));
      } else {
        const view = studio.camaras[action];
        target.set(...view.objetivo);
        end.setFromVector3(new Vector3(...view.posicion).sub(target));
        end.radius = Math.max(minZoom, end.radius);
      }
      end.theta = offset.theta + Math.atan2(Math.sin(end.theta - offset.theta), Math.cos(end.theta - offset.theta));
      goal.current = { position: orbit.target.clone(), target, offset, end, startedAt: performance.now() };
    }

    if (goal.current) {
      const move = goal.current;
      const progress = reduced ? 1 : Math.min(1, (performance.now() - move.startedAt) / 360);
      const t = 1 - (1 - progress) ** 3;
      orbit.target.copy(move.position).lerp(move.target, t);
      const spherical = new Spherical(
        move.offset.radius + (move.end.radius - move.offset.radius) * t,
        move.offset.phi + (move.end.phi - move.offset.phi) * t,
        move.offset.theta + (move.end.theta - move.offset.theta) * t,
      );
      camera.position.setFromSpherical(spherical).add(orbit.target);
      orbit.update();
      if (progress < 1) state.invalidate();
      else goal.current = null;
    } else if (auto) {
      const offset = new Spherical().setFromVector3(camera.position.clone().sub(orbit.target));
      offset.theta += Math.min(delta, .045) * .31;
      camera.position.setFromSpherical(offset).add(orbit.target);
      orbit.update();
      state.invalidate();
    }
  });

  return <OrbitControls ref={controls} domElement={canvas} target={initial} enabled={gestures} enablePan={false}
    enableDamping={!reduced} enableZoom={wheel} minDistance={minZoom} maxDistance={maxZoom}
    minPolarAngle={.055} maxPolarAngle={1.72} onStart={() => { goal.current = null; onEngaged(true); }}
    onEnd={() => onEngaged(false)} />;
}

export function StudioLighting() {
  return <>
    <color attach="background" args={["#111318"]} />
    <hemisphereLight color="#f0f3fa" groundColor="#7b736c" intensity={1.05} />
    <directionalLight position={[.45, .76, .53]} intensity={2.8} color="#fff6eb" castShadow
      shadow-mapSize={[1024, 1024]} shadow-camera-left={-.32} shadow-camera-right={.32}
      shadow-camera-top={.32} shadow-camera-bottom={-.32} shadow-camera-near={.1}
      shadow-camera-far={2} shadow-normalBias={.0025} shadow-bias={-.0004} />
    <directionalLight position={[-.6, .22, .42]} intensity={.95} color="#e7eeff" />
    <directionalLight position={[.15, .45, -.55]} intensity={3.1} color="#e7f3ff" />
    <mesh position={[0, -.067, .025]} receiveShadow>
      <cylinderGeometry args={[.204, .211, .028, 80]} />
      <meshStandardMaterial color="#303643" metalness={.46} roughness={.57} />
    </mesh>
    <mesh position={[0, -.0527, .025]} rotation={[-Math.PI / 2, 0, 0]}>
      <ringGeometry args={[.191, .1925, 100]} />
      <meshBasicMaterial color={new Color("#9cae74")} />
    </mesh>
  </>;
}
