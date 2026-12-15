import "./auth-scene.css";
import { Bodoni_Moda } from "next/font/google";
import { BloodMist } from "@/app/app/blood-mist";
import type { ReactNode } from "react";
import { getImageProps } from "next/image";
import { FilmGrainOverlay } from "@/components/vermillion/film-grain-overlay";
import { EmberField } from "@/components/vermillion/atmosphere/ember-field";
import { FogDrift } from "@/components/vermillion/atmosphere/fog-drift";
import { publicAssetExists } from "@/lib/public-assets";

const bodoni = Bodoni_Moda({ subsets: ["latin"], style: "normal", variable: "--auth-display" });

/**
 * Foto do hero pelo otimizador do Next (a mesma que a landing já usa):
 * o original tem 1,3MB; 1x/2x cobrem o painel sem perder nitidez.
 */
const HERO_LAYER = (() => {
  const { srcSet } = getImageProps({ src: "/hero.webp", alt: "", width: 1920, height: 1080, quality: 85 }).props;
  const candidates = (srcSet ?? "").split(", ").map((c) => {
    const [url, density] = c.split(" ");
    return `url("${url}") ${density}`;
  });
  return candidates.length ? `image-set(${candidates.join(", ")})` : `url("/hero.webp")`;
})();

/**
 * Cena das telas de entrada (login, cadastro, senha, lista de espera):
 * no desktop, a fotografia da landing ocupa a metade esquerda como uma
 * janela para a cidade; o formulário fica à direita, sem cartão
 * envolvendo — o campo de texto é o protagonista. No mobile, só o
 * formulário, com um eco da foto no topo.
 */
export function AuthScene({
  title,
  intro,
  children,
  account = false,
  caption = "Londres, 2027. A cidade dorme; o arquivo, não.",
  image = "entrada",
}: {
  /** Arte do painel em `public/backgrounds/` (sem extensão); cai na foto do hero se faltar. */
  image?: string;
  account?: boolean;
  title: string;
  intro?: ReactNode;
  children: ReactNode;
  caption?: string;
}) {
  if (account) {
    const split = title.lastIndexOf(" ");
    return (
      <div className={"auth-night " + bodoni.variable}>
        <div className="auth-mist" aria-hidden>
          <FogDrift />
          <BloodMist />
        </div>
        <div className="auth-photo">
          <div className="auth-embrace" aria-hidden />
          <p>
            Toda <em>eternidade</em> começa com um nome.
          </p>
          <span>A noite espera pelo seu.</span>
          <div className="auth-rule" aria-hidden>
            <i />
          </div>
        </div>
        <div className="auth-axis" aria-hidden>
          <i />
        </div>
        <div className="auth-frame">
          <div className="auth-glints" aria-hidden />
          <h1>
            {title.slice(0, split)} <span>{title.slice(split + 1)}</span>
          </h1>
          <div data-divider aria-hidden />
          {intro && <p className="auth-intro">{intro}</p>}
          {children}
        </div>
      </div>
    );
  }

  return (
    <div className="grid min-h-[calc(100svh-4rem)] lg:grid-cols-2">
      <div aria-hidden="true" className="relative hidden overflow-hidden border-r border-border/60 lg:block">
        <div
          className="absolute inset-0 bg-cover bg-[position:88%_center] bg-no-repeat"
          style={{
            backgroundImage: [
              ...(publicAssetExists(`/backgrounds/${image}.webp`) ? [`url("/backgrounds/${image}.webp")`] : []),
              HERO_LAYER,
            ].join(", "),
          }}
        />
        <div
          className="absolute inset-0"
          style={{
            background:
              "linear-gradient(to top, var(--bg-obsidian) 0%, color-mix(in oklab, var(--bg-obsidian) 40%, transparent) 40%, transparent 70%)," +
              "linear-gradient(to left, color-mix(in oklab, var(--bg-obsidian) 70%, transparent), transparent 40%)",
          }}
        />
        <div className="absolute inset-0 bg-accent-crimson-deep/40 mix-blend-multiply" />
        <FogDrift />
        <EmberField density={0.6} />
        <FilmGrainOverlay opacity={0.05} />
        <p className="absolute right-12 bottom-12 left-12 max-w-sm font-display text-3xl leading-snug text-ink-ivory italic">
          {caption}
        </p>
      </div>

      <div className="relative flex items-center justify-center px-4 py-16 sm:px-6">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 h-64 lg:hidden"
          style={{
            background:
              "radial-gradient(ellipse 80% 100% at 50% 0%, color-mix(in oklab, var(--accent-crimson-deep) 22%, transparent), transparent 70%)",
          }}
        />
        <FogDrift className="opacity-60 lg:hidden" />
        <div className="silver-frame relative w-full max-w-md p-6 sm:p-8">
          <h1 className="title-display text-4xl md:text-5xl">{title}</h1>
          {intro ? <div className="mt-4 text-pretty text-sm leading-relaxed text-ink-muted">{intro}</div> : null}
          <div data-divider aria-hidden className="my-5" />
          {children}
        </div>
      </div>
    </div>
  );
}
