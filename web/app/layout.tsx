import type { Metadata } from "next";
import { SiteNavigation } from "@/components/SiteNavigation";
import { RouteArrival } from "@/components/RouteArrival";
import { CatalogueProvider } from "@/components/commerce/Catalogue";
import "./globals.css";
import "./motion.css";
import "./polish.css";

export const metadata: Metadata = {
  title: "CAPVERSE — Beyond the Cap",
  description: "Explora la selección editorial de gorras CAPVERSE.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="es-CO" data-scroll-behavior="smooth">
      <body><CatalogueProvider><SiteNavigation /><RouteArrival />{children}</CatalogueProvider></body>
    </html>
  );
}
