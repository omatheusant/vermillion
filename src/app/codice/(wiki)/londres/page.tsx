import { published } from "@/lib/codex-images-server";
import { pictures, londonUrl, managed } from "@/lib/codex-images";
import type { Metadata } from "next";
import Image from "next/image";
import { OrnateFrame } from "@/components/vermillion/ornate-frame";
import { FACTIONS, MASQUERADE_TEXT } from "@/lib/chronicle-setting";
import "../npcs/portraits.css";
import "./london.css";

export const metadata: Metadata = {
  title: "Londres 2027",
  description: "O cenário de Vermillion: as facções que disputam a noite de Londres em 2027.",
};

export default async function LondresPage() {
  const resolve = await published("londres");
  const banner = (id: string) => resolve(id, "banner", londonUrl(id))!;
  return (
    <section className="codex-london" aria-labelledby="londres-titulo">
      <div className="npc-intro">
        <h2 id="londres-titulo">Londres, 2027</h2>
        <p>Uma cidade que aprendeu a temer a própria sombra, e a viver dentro dela mesmo assim.</p>
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        {FACTIONS.map(({ title, body }) => (
          <article key={title} className="npc-art silver-frame">
            <div className="npc-photo">
              <Image
                src={banner(pictures[title])}
                unoptimized={managed(banner(pictures[title]))}
                alt=""
                fill
                sizes="(max-width: 767px) 100vw, (max-width: 1250px) 47vw, 550px"
              />
            </div>
            <div className="london-copy">
              <h3>{title}</h3>
              <p>{body}</p>
            </div>
          </article>
        ))}
      </div>

      <figure className="relative mx-auto text-center">
        <OrnateFrame size="lg" />
        <figcaption>A Máscara</figcaption>
        <blockquote>{MASQUERADE_TEXT}</blockquote>
      </figure>
    </section>
  );
}
