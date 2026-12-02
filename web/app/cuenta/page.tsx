import { Account } from "@/components/commerce/Account";

export const metadata = { title: "Mi cuenta | CAPVERSE" };
export default function Page() {
  return <main id="contenido" tabIndex={-1} className="editorial-page shell">
    <header className="editorial-header"><h1>Mi cuenta.</h1></header>
    <Account />
  </main>;
}
