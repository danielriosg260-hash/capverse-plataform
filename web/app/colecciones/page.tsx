import { permanentRedirect } from "next/navigation";

export default function LegacyCollectionsPage() {
  permanentRedirect("/catalogo#colecciones-catalogo");
}
