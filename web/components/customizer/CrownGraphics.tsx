"use client";

import { useEffect, useRef } from "react";
import { useThree } from "@react-three/fiber";
import { CanvasTexture, Mesh, MeshStandardMaterial, SRGBColorSpace, type Object3D } from "three";
import { fonts, type Graphics, type Placement } from "./design";

const atlasSize = 1024;

function transform(ctx: CanvasRenderingContext2D, item: Placement, y: number, draw: () => void) {
  ctx.save();
  ctx.translate(512 + item.x * 22, y + item.y * 12);
  ctx.rotate(item.angle * Math.PI / 180);
  ctx.scale(item.size, item.size);
  draw();
  ctx.restore();
}

function compose(ctx: CanvasRenderingContext2D, graphics: Graphics, image?: HTMLImageElement) {
  ctx.clearRect(0, 0, atlasSize, atlasSize);
  const { text, patch } = graphics;
  if (text?.value.trim()) transform(ctx, text, 490, () => {
    ctx.scale(.73, 1);
    const x = text.align === "left" ? -51 : text.align === "right" ? 51 : 0;
    ctx.font = `800 ${text.mode === "iniciales" ? 88 : 62}px ${fonts[text.font]}`;
    ctx.textAlign = text.align;
    ctx.textBaseline = "middle";
    ctx.lineWidth = 4;
    ctx.strokeStyle = "rgba(10,14,18,.88)";
    ctx.strokeText(text.value, x, 2, 110);
    ctx.fillStyle = text.color;
    ctx.fillText(text.value, x, 0, 110);
    ctx.globalAlpha = .27;
    ctx.fillStyle = "#fff";
    ctx.fillText(text.value, x, -2, 110);
  });
  if (patch) transform(ctx, patch, 658, () => {
    ctx.scale(.61, 1);
    const points = {
      estrella: [[0,-49],[9,-14],[31,-10],[15,9],[20,47],[0,25],[-20,47],[-15,9],[-31,-10],[-9,-14]],
      rayo: [[5,-50],[-28,8],[-4,8],[-10,50],[29,-11],[5,-11]],
      prisma: [[0,-48],[31,-3],[0,48],[-31,-3]],
      corona: [[-31,-30],[-16,-5],[0,-40],[16,-5],[31,-30],[24,35],[-24,35]],
    }[patch.shape];
    ctx.beginPath();
    points.forEach(([x, y], index) => index === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y));
    ctx.closePath();
    ctx.fillStyle = patch.color;
    ctx.fill();
    ctx.lineWidth = 4;
    ctx.strokeStyle = "#1b2230";
    ctx.stroke();
    ctx.save();
    ctx.clip();
    ctx.strokeStyle = "rgba(255,255,255,.27)";
    ctx.lineWidth = 1.4;
    for (let i = -90; i < 100; i += 7) {
      ctx.beginPath();
      ctx.moveTo(-45, i);
      ctx.lineTo(45, i + 37);
      ctx.stroke();
    }
    ctx.restore();
  });
  if (graphics.image && image) transform(ctx, graphics.image, 826, () => {
    ctx.scale(.6, 1);
    const scale = Math.min(76 / image.naturalWidth, 80 / image.naturalHeight);
    const w = image.naturalWidth * scale, h = image.naturalHeight * scale;
    ctx.drawImage(image, -w / 2, -h / 2, w, h);
  });
}

export function CrownGraphics({ object, graphics }: { object: Object3D; graphics: Graphics }) {
  const invalidate = useThree((state) => state.invalidate);
  const resource = useRef<{ context: CanvasRenderingContext2D; texture: CanvasTexture } | null>(null);

  useEffect(() => {
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = atlasSize;
    const context = canvas.getContext("2d");
    if (!context) return;
    const texture = new CanvasTexture(canvas);
    texture.flipY = false;
    texture.colorSpace = SRGBColorSpace;
    texture.anisotropy = 4;
    resource.current = { context, texture };
    const material = new MeshStandardMaterial({
      map: texture, roughness: .9, transparent: true, alphaTest: .035, depthWrite: false,
      polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3,
    });
    const overlays: Mesh[] = [];
    object.traverse((child) => {
      if (!(child instanceof Mesh) || !["crown_panel_03", "crown_panel_04"].includes(child.name)) return;
      const overlay = new Mesh(child.geometry, material);
      overlay.name = "lab_surface";
      overlay.renderOrder = 3;
      overlays.push(overlay);
    });
    overlays.forEach((mesh) => object.add(mesh));
    const logo = object.getObjectByName("front_logo");
    if (logo) logo.visible = false;
    return () => {
      if (logo) logo.visible = true;
      overlays.forEach((mesh) => mesh.removeFromParent());
      material.dispose();
      texture.dispose();
      resource.current = null;
      invalidate();
    };
  }, [object, invalidate]);

  const src = graphics.image?.src;
  const decoded = useRef<HTMLImageElement | undefined>(undefined);
  useEffect(() => {
    const target = resource.current;
    if (!target) return;
    const render = (image?: HTMLImageElement) => {
      compose(target.context, graphics, image);
      target.texture.needsUpdate = true;
      invalidate();
    };
    if (!src) { decoded.current = undefined; render(); return; }
    if (decoded.current?.src === src) { render(decoded.current); return; }
    const image = new Image();
    image.onload = () => { decoded.current = image; render(image); };
    image.src = src;
    render();
    return () => { image.onload = null; };
  }, [graphics, src, invalidate]);

  return null;
}
