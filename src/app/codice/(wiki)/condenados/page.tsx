import type { Metadata } from "next";
import { PublicGalleryGrid } from "@/components/vermillion/public-gallery-grid";
import { getPublicGallery } from "@/lib/public-gallery";

export const metadata: Metadata = {
  title: "Os Condenados",
  description: "Personagens publicados da crônica Vermillion.",
};

export default async function CondenadosPage() {
  const characters = await getPublicGallery();

  return (
    <section aria-labelledby="condenados-titulo">
      <div className="mb-8 max-w-2xl">
        <h2 id="condenados-titulo" className="title-display text-3xl md:text-4xl">
          Os Condenados
        </h2>
        <p className="mt-3 text-pretty text-ink-muted">
          Personagens publicados pelos próprios jogadores e aprovados pelo Conselho. Aqui aparece só o que cada um
          decidiu revelar.
        </p>
      </div>
      <PublicGalleryGrid characters={characters} />
    </section>
  );
}
