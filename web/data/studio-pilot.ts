import type { CapStudio } from "@/types/cap";

const palette = ["#313946", "#aab5ba", "#764940", "#787c4d", "#c0ad85"];

export const urbanStudio: CapStudio = {
  modelo: { src: "/models/caps/pilot.glb", formato: "glb", version: "urban-pilot-v1" },
  posicion: [0, 0, 0],
  escala: 1,
  imagenAlternativa: "/editorial/coverflow/urban-001.webp",
  anclajeAvatar: "avatar_anchor",
  customLab: "uv-corona-v1",
  materiales: {
    corona: { nombre: "mat_crown", inicial: "#313946", colores: palette },
    visera: { nombre: "mat_brim", inicial: "#292f3a", colores: ["#292f3a", ...palette] },
    boton: { nombre: "mat_button", inicial: "#313946", colores: palette },
    cierre: { nombre: "mat_strap", inicial: "#313946", colores: palette },
    costuras: { nombre: "mat_stitching", inicial: "#606771", colores: ["#606771", ...palette] },
  },
  camaras: {
    general: { posicion: [.32, .24, .43], objetivo: [0, .028, .026] },
    frontal: { posicion: [0, .126, .46], objetivo: [0, .035, .035] },
    lateral: { posicion: [.455, .145, .05], objetivo: [0, .032, .032] },
    posterior: { posicion: [0, .135, -.42], objetivo: [0, .028, -.023] },
    superior: { posicion: [.03, .54, .07], objetivo: [0, .018, .03] },
    corona: { posicion: [.16, .23, .28], objetivo: [0, .078, .004] },
    visera: { posicion: [.14, .16, .34], objetivo: [0, -.006, .106] },
    bordado: { posicion: [.025, .135, .32], objetivo: [0, .071, .063] },
    cierre: { posicion: [.06, .116, -.31], objetivo: [0, .024, -.10] },
  },
};
