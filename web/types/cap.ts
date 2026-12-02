export interface Cap {
  id: string;
  slug: string;
  nombre: string;
  edicion: string;
  coleccion?: string;
  precio: number;
  colores: string[];
  silueta: string;
  descripcion: string;
  fraseEditorial: string;
  imagenes: string[];
  imagenEditorial?: string;
  imagenesPorColor?: Partial<Record<string, string>>;
  moneda?: string;
  variantes?: ProductVariant[];
  studio?: CapStudio;
}

export interface ProductVariant {
  unitPriceCop?: number;
  stock?: number;
  id: string;
  nombre: string;
  hex: string;
  imagen: string;
  disponible: boolean;
  estado?: "definitiva" | "provisional";
  vistas?: Partial<Record<"frontal" | "lateral" | "posterior" | "detalle", string>>;
  studioColor?: Partial<Record<CapPart, string>>;
}

export type CapPart = "corona" | "visera" | "boton" | "cierre" | "bordado" | "parche" | "costuras";
export type StudioView = "general" | "frontal" | "lateral" | "posterior" | "superior" | "corona" | "visera" | "bordado" | "cierre";
export type StudioVector = [number, number, number];

export interface StudioCamera {
  posicion: StudioVector;
  objetivo: StudioVector;
}

export interface StudioMaterial {
  nombre: string;
  inicial: string;
  colores: string[];
}

export interface CapStudio {
  modelo: { src: string; formato: "glb" | "gltf"; version: string };
  materiales: Partial<Record<CapPart, StudioMaterial>>;
  camaras: Record<StudioView, StudioCamera>;
  posicion: StudioVector;
  escala: number;
  imagenAlternativa: string;
  anclajeAvatar: string;
  customLab?: "uv-corona-v1";
}

export interface CapStudioDesign {
  versionModelo: string;
  colores: Partial<Record<CapPart, string>>;
}
