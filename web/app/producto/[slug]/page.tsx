import { loadCatalogue } from "@/data/remote-catalogue";
import { CommercialPrice } from "@/components/commerce/Catalogue";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { caps } from "@/data/caps";
import { relatedProducts } from "@/data/catalogo";
import { FavoriteButton } from "@/components/catalogo/favorites";
import { ProductActions } from "@/components/commerce/ProductActions";
import { ProductCards } from "@/components/catalogo/ProductCards";
import { ProductExperience } from "@/components/studio/ProductExperience";

type Props = PageProps<"/producto/[slug]">;

export const dynamicParams = false;

export function generateStaticParams() {
  return caps.map(({ slug }) => ({ slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const product = caps.find((cap) => cap.slug === slug);
  return product ? {
    title: `${product.nombre} | CAPVERSE`,
    description: product.descripcion,
  } : { title: "Producto no encontrado | CAPVERSE" };
}

async function ProductContent({ params }: { params: Props["params"] }) {
  const { slug } = await params;
  const product = (await loadCatalogue()).products.find((cap) => cap.slug === slug);
  if (!product) notFound();

  return (
    <main id="contenido" tabIndex={-1} className="editorial-page product-page shell">
      <Link className="catalog-back" href="/catalogo">← Catálogo</Link>
      <div className="product-layout">
        <div className="product-heading">
          <p className="eyebrow">{product.edicion}</p>
          <h1>{product.nombre}</h1>
        </div>
        <ProductExperience product={product} />
        <section className="product-description glass" aria-labelledby="product-design">
          <p className="product-quote">«{product.fraseEditorial}»</p>
          <p>{product.descripcion}</p>
          <h2 id="product-design">Diseño</h2>
          <dl>
            <div><dt>Silueta</dt><dd>{product.silueta}</dd></div>
            {product.coleccion && <div><dt>Colección</dt><dd>{product.coleccion}</dd></div>}
            <div><dt>Valor de referencia</dt><dd>{<CommercialPrice product={product} />}</dd></div>
          </dl>
          <FavoriteButton id={product.id} name={product.nombre} labeled />
          <ProductActions product={product} />
        </section>
      </div>
      <section className="related-products" aria-labelledby="related-title">
        <h2 id="related-title">Siluetas relacionadas</h2>
        <ProductCards products={relatedProducts(product)} nested />
      </section>
    </main>
  );
}

export default function ProductPage({ params }: Props) {
  return <Suspense fallback={<main id="contenido" tabIndex={-1} className="editorial-page product-page shell"><p role="status">Cargando producto…</p></main>}>
    <ProductContent params={params} />
  </Suspense>;
}
