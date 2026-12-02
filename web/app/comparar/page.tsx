import { Compare } from "@/components/commerce/Compare";

export const metadata = { title: "Comparador | CAPVERSE" };
export default function Page() {
  return <main id="contenido" tabIndex={-1} className="editorial-page shell">
    <header className="editorial-header"><h1>Comparador.</h1></header>
    <Compare />
  </main>;
}
