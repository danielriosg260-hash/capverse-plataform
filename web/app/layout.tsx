import type { Metadata } from "next";
import { SiteNavigation } from "@/components/SiteNavigation";
import { RouteArrival } from "@/components/RouteArrival";
import "./globals.css";
import "./motion.css";

export const metadata: Metadata = {
  title: "CAPVERSE — Beyond the Cap",
  description: "Explora la selección editorial de gorras CAPVERSE.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="es-CO" data-scroll-behavior="smooth">
      <body><SiteNavigation /><RouteArrival />{children}</body>
    </html>
  );
}
