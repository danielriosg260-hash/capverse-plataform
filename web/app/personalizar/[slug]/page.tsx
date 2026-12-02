import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { caps } from "@/data/caps";
import { CustomLab } from "@/components/customizer/CustomLab";

export async function generateMetadata({ params }: PageProps<"/personalizar/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const product = caps.find((cap) => cap.slug === slug && cap.studio?.customLab);
  if (!product) notFound();
  return { title: "Custom Lab | CAPVERSE", description: "Personaliza en 3D tu " + product.nombre + "." };
}
export const dynamicParams = false;

export function generateStaticParams() {
  return caps.filter(({ studio }) => studio?.customLab).map(({ slug }) => ({ slug }));
}

async function Personalization({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const product = caps.find((cap) => cap.slug === slug);
  if (!product?.studio?.customLab) notFound();
  return <CustomLab studio={product.studio} productId={product.id} productName={product.nombre} slug={slug} />;
}

export default function Page({ params }: PageProps<"/personalizar/[slug]">) {
  return <Suspense fallback={<main id="contenido" className="shell editorial-page"><p role="status">Cargando Custom Lab…</p></main>}>
    <Personalization params={params} />
  </Suspense>;
}
