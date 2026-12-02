import Link from "next/link";
import { CollectionPreview } from "@/components/CollectionPreview";
import { Coverflow } from "@/components/Coverflow";
import { EditorialIntro } from "@/components/EditorialIntro";
import { IdentityCampaign } from "@/components/IdentityCampaign";
import { WelcomeIntro } from "@/components/welcome/WelcomeIntro";
import { caps } from "@/data/caps";

export default function Home() {
  return (
    <>
    <WelcomeIntro images={caps.map((cap) => cap.imagenEditorial ?? cap.imagenes[0])} />
    <div id="inicio">
      <main id="contenido" tabIndex={-1}>
        <EditorialIntro />
        <CollectionPreview />
        <section className="collection shell" id="coleccion" aria-labelledby="collection-title">
          <div className="section-heading">
            <h2 id="collection-title">La selección</h2>
            <p>{caps.length} siluetas</p>
          </div>
          <Coverflow caps={caps} />
          <div className="selection-more">
            <Link href="/lookbook" className="action action--secondary">Ver lookbook <span aria-hidden="true">↗</span></Link>
          </div>
        </section>
        <IdentityCampaign />
      </main>
      <footer className="site-footer shell">
        <a className="wordmark" href="#inicio">CAPVERSE<span>.</span></a>
        <a href="#inicio">Volver arriba <span aria-hidden="true">↑</span></a>
      </footer>
    </div>
    </>
  );
}
