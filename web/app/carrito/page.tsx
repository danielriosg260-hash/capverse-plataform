import { Cart } from "@/components/commerce/Cart";
import { CollectionHeading } from "@/components/catalogo/CollectionStates";

export const metadata = { title: "Carrito | CAPVERSE" };
export default function Page() {
  return <main id="contenido" tabIndex={-1} className="editorial-page polish-page shell">
    <CollectionHeading><header className="editorial-header polish-masthead"><div><h1>Carrito.</h1></div></header></CollectionHeading>
    <Cart />
  </main>;
}
