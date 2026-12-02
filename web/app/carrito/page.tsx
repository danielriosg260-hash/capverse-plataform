import { Cart } from "@/components/commerce/Cart";

export const metadata = { title: "Carrito | CAPVERSE" };
export default function Page() {
  return <main id="contenido" tabIndex={-1} className="editorial-page shell">
    <header className="editorial-header"><h1>Carrito.</h1></header>
    <Cart />
  </main>;
}
