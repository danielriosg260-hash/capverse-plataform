import { Account } from "@/components/commerce/Account";
import "@/components/commerce/Account.css";

export const metadata = { title: "Mi cuenta · CAPVERSE Member Hub" };
export default function Page() {
  return <main id="contenido" tabIndex={-1} className="memberPage">
    <Account />
  </main>;
}
