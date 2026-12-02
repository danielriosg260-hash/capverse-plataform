import { Avatar } from "@/components/avatar/Avatar";
import { urbanStudio } from "@/data/studio-pilot";

export const metadata = { title: "Probador virtual | CAPVERSE" };
export default function Page() {
  return <main id="contenido" tabIndex={-1} className="editorial-page shell">
    <header className="editorial-header"><h1>Probador virtual.</h1><p>Visualiza Urban Cap Classic y tus diseños en un maniquí 3D de tamaño fijo.</p></header>
    <Avatar studio={urbanStudio} productId="urban-001" />
  </main>;
}
