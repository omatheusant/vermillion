import { GothicShell } from "@/components/vermillion/gothic-shell";
import { PageHeader } from "@/components/vermillion/page-header";
import { PublicGalleryGrid } from "@/components/vermillion/public-gallery-grid";
import { getPublicGallery } from "@/lib/public-gallery";

export const metadata = {
  title: "Os Condenados",
  description: "Galeria pública de personagens publicados da crônica Vermillion.",
};

export default async function GaleriaPage() {
  const characters = await getPublicGallery();

  return (
    <GothicShell>
      <div className="mx-auto max-w-6xl px-4 pt-16 pb-24 sm:px-6 md:pt-24">
        <PageHeader
          eyebrow="Galeria pública"
          title="Os Condenados"
          description="Personagens publicados pelos próprios jogadores, aprovados pelo Conselho — só o que cada um decidiu revelar."
        />
        <PublicGalleryGrid characters={characters} />
      </div>
    </GothicShell>
  );
}
