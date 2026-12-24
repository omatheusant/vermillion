import { published } from "@/lib/codex-images-server";
import "./gallery.css";
import type { Metadata } from "next";
import { PublicGalleryGrid } from "@/components/vermillion/public-gallery-grid";
import { getPublicGallery } from "@/lib/public-gallery";

export const metadata: Metadata = {
  title: "Os Condenados",
  description: "Personagens publicados da crônica Vermillion.",
};

export default async function CondenadosPage() {
  const [records, resolve] = await Promise.all([getPublicGallery(), published("condenados")]);
  const characters = records.map(c => ({ ...c, portraitUrl: resolve(c.id, "portrait", c.portraitUrl) }));

  return (
    <section className="codex-condemned" aria-labelledby="condenados-titulo">
      <div className="mb-6 max-w-2xl">
        <h2 id="condenados-titulo" className="text-3xl font-normal md:text-4xl">
          Os Condenados
        </h2>
        <p className="mt-2 text-pretty text-[#c0c0c0]">
          Personagens aprovados pelo Conselho. Aqui aparece só o que cada jogador decidiu revelar.
        </p>
      </div>
      <PublicGalleryGrid characters={characters} />
    </section>
  );
}
