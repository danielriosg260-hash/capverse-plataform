import type { DesignFinish } from "@/types/design";

export const finishes: DesignFinish[] = [
  { id: "noir", name: "Noir", hex: "#050505", tintOpacity: 0 },
  { id: "carbon", name: "Carbón", hex: "#1A1A1A", tintOpacity: 0.42 },
  { id: "grafito", name: "Grafito", hex: "#343A33", tintOpacity: 0.38 },
  { id: "oliva", name: "Oliva", hex: "#68743F", tintOpacity: 0.4 },
  { id: "lima", name: "Lima", hex: "#DBF88A", tintOpacity: 0.5 },
  { id: "plata", name: "Plata", hex: "#A8AEA4", tintOpacity: 0.36 },
];

export const embroideryColors = [
  { name: "Lima", hex: "#DBF88A" },
  { name: "Blanco", hex: "#F5F6FA" },
  { name: "Plata", hex: "#B7BBC4" },
  { name: "Oro", hex: "#C5A35B" },
];

export const finishById = (id: string) => finishes.find((finish) => finish.id === id) ?? finishes[0]!;
