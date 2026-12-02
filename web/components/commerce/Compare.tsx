"use client";

import Image from "next/image";
import Link from "next/link";
import { caps } from "@/data/caps";
import { productImage, referenceValue } from "@/data/catalogo";
import { comparison } from "./store";

export function Compare() {
  const ids = comparison.use();
  const products = ids.flatMap((id) => caps.filter((cap) => cap.id === id));
  if (!products.length) return <div className="catalog-empty glass"><h2>Agrega gorras desde sus fichas.</h2><Link href="/catalogo">Explorar catálogo ↗</Link></div>;
  return <div className="comparison-table" tabIndex={0} role="region" aria-label="Comparación de productos">
    <table>
      <thead><tr><th scope="col">Característica</th>{products.map((cap) => <th scope="col" key={cap.id}>
        <Image src={productImage(cap)} width={140} height={118} alt="" /><Link href={`/producto/${cap.slug}`}>{cap.nombre}</Link>
      </th>)}</tr></thead>
      <tbody>
        <tr><th scope="row">Precio de referencia</th>{products.map((cap) => <td key={cap.id}>{referenceValue(cap)}</td>)}</tr>
        <tr><th scope="row">Silueta</th>{products.map((cap) => <td key={cap.id}>{cap.silueta}</td>)}</tr>
        <tr><th scope="row">Edición</th>{products.map((cap) => <td key={cap.id}>{cap.edicion}</td>)}</tr>
        <tr><th scope="row">Variantes</th>{products.map((cap) => <td key={cap.id}>{cap.variantes?.map((variant) => variant.nombre).join(", ")}</td>)}</tr>
        <tr><th scope="row">Personalización 3D</th>{products.map((cap) => <td key={cap.id}>{cap.studio?.customLab ? "Disponible" : "—"}</td>)}</tr>
        <tr><th scope="row">Selección</th>{products.map((cap) => <td key={cap.id}><button onClick={() => comparison.update((items) => items.filter((id) => id !== cap.id))}
          aria-label={`Quitar ${cap.nombre}`}>Quitar</button></td>)}</tr>
      </tbody>
    </table>
  </div>;
}
