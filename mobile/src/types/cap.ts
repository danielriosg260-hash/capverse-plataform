import type { ImageSource } from "expo-image";

export type CapPart =
  | "corona"
  | "visera"
  | "boton"
  | "cierre"
  | "bordado"
  | "parche"
  | "costuras";

export interface ProductVariant {
  id: string;
  nombre: string;
  hex: string;
  imagen: string;
  localImage: ImageSource | number;
  disponible: boolean;
  estado?: "definitiva" | "provisional";
  unitPriceCop?: number;
  stock?: number;
  studioColor?: Partial<Record<CapPart, string>>;
}

export interface Cap {
  id: string;
  slug: string;
  nombre: string;
  edicion: string;
  coleccion?: string;
  precio: number;
  moneda: "COP";
  colores: string[];
  silueta: string;
  descripcion: string;
  fraseEditorial: string;
  imagenes: string[];
  imagenEditorial: string;
  localImage: ImageSource | number;
  variantes: ProductVariant[];
}

export type CatalogueSource = "remote" | "local" | "fallback";
