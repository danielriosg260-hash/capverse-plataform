"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { useState } from "react";
import type { Cap } from "@/types/cap";
import { ProductGallery } from "@/components/catalogo/ProductGallery";
import { useProductSelection } from "@/components/catalogo/ProductSelection";
import { useCommercialProduct } from "@/components/commerce/Catalogue";

const ProductStudio = dynamic(() => import("./ProductStudio"), {
  ssr: false,
  loading: () => <p role="status" className="studio-chunk-loading">Cargando el estudio 3D…</p>,
});

export function ProductExperience({ product }: { product: Cap }) {
  const [open, setOpen] = useState(false);
  const { sku } = useProductSelection();
  const current = useCommercialProduct(product);
  const studioVariantColor = current.variantes?.find(variant => variant.id === sku)?.studioColor;
  const studio = product.studio;
  if (!studio) return <ProductGallery product={product} />;
  return (
    <div className="product-visual">
      <div className="studio-toggle lab-actions">
        <button type="button" className={`action action--${open ? "secondary" : "primary"}`}
          aria-expanded={open} aria-controls="product-studio-content" onClick={() => setOpen((value) => !value)}>
          {open ? "← Galería editorial" : "Explorar en 3D ↗"}
        </button>
        {!open && studio.customLab && <Link className="action action--secondary" href={"/personalizar/" + product.slug + (studioVariantColor?.corona ? "?color=" + encodeURIComponent(studioVariantColor.corona) : "")}>Personalizar mi gorra</Link>}
      </div>
      <div hidden={open}><ProductGallery product={product} /></div>
      <div id="product-studio-content" hidden={!open}>
        {open && <ProductStudio key={studioVariantColor?.corona ?? "default"} studio={studio} name={product.nombre} initialStudioColor={studioVariantColor} customizeHref={studio.customLab ? "/personalizar/" + product.slug + (studioVariantColor?.corona ? "?color=" + encodeURIComponent(studioVariantColor.corona) : "") : undefined} />}
      </div>
    </div>
  );
}
