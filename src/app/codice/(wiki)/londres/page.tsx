import type { Metadata } from "next";
import { FeatureImage } from "@/components/vermillion/feature-image";
import { OrnateFrame } from "@/components/vermillion/ornate-frame";
import { FACTIONS, MASQUERADE_TEXT } from "@/lib/chronicle-setting";

export const metadata: Metadata = {
  title: "Londres 2027",
  description: "O cenário de Vermillion: as facções que disputam a noite de Londres em 2027.",
};

export default function LondresPage() {
  return (
    <section aria-labelledby="londres-titulo">
      <div className="max-w-2xl">
        <h2 id="londres-titulo" className="title-display text-3xl md:text-4xl">
          Londres, 2027
        </h2>
        <p className="mt-3 text-pretty text-ink-muted">
          Uma cidade que aprendeu a temer a própria sombra, e a viver dentro dela mesmo assim.
        </p>
      </div>

      <div className="mt-10 grid gap-6 md:grid-cols-2">
        {FACTIONS.map((faction) => (
          <article
            key={faction.title}
            className="group overflow-hidden rounded-sm border border-border/70 bg-background/75 backdrop-blur-md transition-[border-color] duration-300 hover:border-ornament-gold/50"
          >
            <FeatureImage
              src={faction.image}
              ratio="16 / 9"
              monogram={faction.title.replace(/^(A|O|Os|As) /, "").charAt(0)}
              frame={false}
              className="rounded-none border-0 border-b border-border/60 shadow-none"
              imageClassName="group-hover:scale-[1.03]"
            />
            <div className="p-6 md:p-8">
              <h3 className="font-display text-3xl text-foreground">{faction.title}</h3>
              <p className="mt-3 text-pretty text-[0.95rem] leading-relaxed text-ink-ivory/75">{faction.body}</p>
            </div>
          </article>
        ))}
      </div>

      <figure className="relative mx-auto mt-20 max-w-4xl px-6 py-14 md:px-16 md:py-16">
        <OrnateFrame size="lg" />
        <figcaption className="text-center">
          <span className="title-display text-3xl md:text-4xl">A Máscara</span>
        </figcaption>
        <blockquote className="mt-8 text-center font-display text-xl leading-[1.55] text-ink-ivory italic md:text-2xl">
          {MASQUERADE_TEXT}
        </blockquote>
      </figure>
    </section>
  );
}
