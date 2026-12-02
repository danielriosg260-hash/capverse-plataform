"use client";

import { Suspense, useEffect, useRef, type RefObject } from "react";
import { Canvas, useLoader, useThree } from "@react-three/fiber";
import { PerspectiveCamera } from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { useProgress } from "@react-three/drei";
import type { CapStudio, CapStudioDesign } from "@/types/cap";
import { CameraRig, CapModel, StudioLighting } from "./StudioScene";
import type { LabDesign, LabPart } from "../customizer/design";
import type { CameraCommand } from "./studio-types";

export function clearStudioModel(src: string) {
  useLoader.clear(GLTFLoader, src);
}

export function StudioLoading() {
  const { active, progress } = useProgress();
  const measured = active && progress > 0 && progress < 100;
  return <p role="status" className="studio-loading">
    Cargando modelo 3D{measured ? ` · ${Math.round(progress)} %` : "…"}
    <span className="studio-loading-track" aria-hidden="true" />
  </p>;
}

export type Capture = (type?: "image/png" | "image/webp") => Promise<Blob>;

function CanvasLifecycle({ onLoss, captureRef, studio, finishMaterialMotionRef }: {
  onLoss: () => void; captureRef?: RefObject<Capture | null>; studio: CapStudio;
  finishMaterialMotionRef: RefObject<(() => void) | null>;
}) {
  const gl = useThree((state) => state.gl);
  const scene = useThree((state) => state.scene);
  const camera = useThree((state) => state.camera);
  useEffect(() => {
    const canvas = gl.domElement;
    canvas.setAttribute("aria-label", "Modelo tridimensional conceptual");
    canvas.setAttribute("role", "img");

    const lost = (event: Event) => {
      event.preventDefault();
      onLoss();
    };
    canvas.addEventListener("webglcontextlost", lost);
    if (captureRef) captureRef.current = (type = "image/png") => new Promise((resolve, reject) => {
      if (gl.getContext().isContextLost()) { reject(Error("El visor no está disponible.")); return; }
      finishMaterialMotionRef.current?.();
      if (type === "image/png") {
        gl.render(scene, camera);
        canvas.toBlob((blob) => blob ? resolve(blob) : reject(Error("No se pudo capturar la vista.")), type);
        return;
      }

      const aspect = canvas.width / canvas.height;
      const thumbnail = document.createElement("canvas");
      const ratio = 1.4;
      thumbnail.width = 360;
      thumbnail.height = Math.round(thumbnail.width / ratio);
      const context = thumbnail.getContext("2d");
      if (!context || !Number.isFinite(aspect) || aspect <= 0) {
        reject(Error("No se pudo preparar la miniatura."));
        return;
      }

      // Frame the whole cap, even if the editor is zoomed in on a seam.
      const cropWidth = Math.min(canvas.width, canvas.height * ratio);
      const cropHeight = cropWidth / ratio;
      const halfFov = 39 * Math.PI / 360;
      const fov = 360 / Math.PI * Math.atan(Math.tan(halfFov) * canvas.height / cropHeight);
      const thumbnailCamera = new PerspectiveCamera(fov, aspect, .025, 14);
      thumbnailCamera.position.set(...studio.camaras.general.posicion);
      thumbnailCamera.lookAt(...studio.camaras.general.objetivo);

      try {
        gl.render(scene, thumbnailCamera);
        context.drawImage(canvas, (canvas.width - cropWidth) / 2, (canvas.height - cropHeight) / 2,
          cropWidth, cropHeight, 0, 0, thumbnail.width, thumbnail.height);
      } finally {
        gl.render(scene, camera);
      }
      thumbnail.toBlob((blob) => blob ? resolve(blob) : reject(Error("No se pudo preparar la miniatura.")), type, .78);
    });
    return () => {
      if (captureRef) captureRef.current = null;
      canvas.removeEventListener("webglcontextlost", lost);
    };
  }, [gl, scene, camera, captureRef, onLoss, studio, finishMaterialMotionRef]);
  return null;
}

export function StudioCanvas({ studio, design, command, visible, reduced, auto, wheel, gestures, onReady, onLoss, onEngaged, highlight, captureRef }: {
  studio: CapStudio; design: CapStudioDesign & Partial<LabDesign>; command: CameraCommand | null;
  visible: boolean; reduced: boolean; auto: boolean; wheel: boolean; gestures: boolean;
  highlight?: LabPart; captureRef?: RefObject<Capture | null>;
  onReady: () => void; onLoss: () => void; onEngaged: (value: boolean) => void;
}) {
  const finishMaterialMotionRef = useRef<(() => void) | null>(null);
  return (
    <Canvas dpr={[1, 1.5]} frameloop={visible ? "demand" : "never"} shadows
      camera={{ position: studio.camaras.general.posicion, fov: 39, near: .025, far: 14 }}
      gl={{ alpha: false, antialias: true, powerPreference: "high-performance" }}
      fallback={<p role="status" className="studio-loading">WebGL no disponible.</p>}>
      <CanvasLifecycle studio={studio} onLoss={onLoss} captureRef={captureRef} finishMaterialMotionRef={finishMaterialMotionRef} />
      <StudioLighting />
      <CameraRig studio={studio} command={command} reduced={reduced} auto={auto} wheel={wheel} gestures={gestures} onEngaged={onEngaged} />
      <Suspense fallback={null}>
        <CapModel studio={studio} design={design} ready={onReady} animate={auto} engaged={!visible} reduced={reduced} highlight={highlight}
          finishMaterialMotionRef={captureRef ? finishMaterialMotionRef : undefined} />
      </Suspense>
    </Canvas>
  );
}
