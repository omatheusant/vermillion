"use client";

import Image from "next/image";
import { useRef, type ReactNode } from "react";
import { FilmGrainOverlay } from "@/components/vermillion/film-grain-overlay";
import { EmberField } from "@/components/vermillion/atmosphere/ember-field";
import { FogDrift } from "@/components/vermillion/atmosphere/fog-drift";
import { useScrollProgress } from "@/components/vermillion/parallax/use-scroll-progress";
import { publicAssetExists } from "@/lib/public-assets";

/**
 * Hero em camadas de profundidade, guiadas por `--scroll-y` (pixels
 * rolados além do topo do hero):
 *
 * 1. Fundo (`image`) — desce a 45% da rolagem e ganha zoom de até 10%:
 *    parece distante.
 * 2. Névoa/vinheta — fixa ao hero, garante o contraste do texto.
 * 3. Primeiro plano opcional (`foreground`, PNG/WebP com transparência)
 *    — quase acompanha a rolagem: parece perto. Se o arquivo não
 *    existir, a camada simplesmente fica vazia.
 * 4. Conteúdo — sobe um pouco mais devagar que a página e esmaece até
 *    sumir na metade do hero, entregando a cena à seção seguinte.
 *
 * Sob `prefers-reduced-motion` as variáveis não são publicadas e tudo
 * fica estático.
 */
export function HeroParallax({
  image,
  imageAlt = "",
  foreground,
  children,
}: {
  image: string;
  imageAlt?: string;
  foreground?: string;
  children: ReactNode;
}) {
  const ref = useRef<HTMLElement>(null);
  useScrollProgress(ref);

  return (
    <section ref={ref} className="relative -mt-16 flex min-h-[100svh] items-center overflow-hidden">
      {/* 1. Fundo distante */}
      <div
        className="absolute inset-0 will-change-transform"
        style={{
          transform:
            "translate3d(0, calc(var(--scroll-y, 0px) * 0.45), 0) scale(calc(1.04 + var(--exit, 0) * 0.1))",
          transformOrigin: "50% 40%",
        }}
      >
        <Image
          src={image}
          alt={imageAlt}
          fill
          priority
          sizes="100vw"
          className="object-cover object-[72%_center] md:object-contain md:object-center"
        />
      </div>

      {/* 2. Vinheta: mesmo tratamento do hero original */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            "radial-gradient(ellipse 65% 60% at 50% 48%, color-mix(in oklab, var(--bg-obsidian) 88%, black) 0%, transparent 65%)," +
            "linear-gradient(to bottom, color-mix(in oklab, var(--bg-obsidian) 70%, black) 0%, transparent 25%, transparent 65%, var(--bg-obsidian) 100%)," +
            "color-mix(in oklab, var(--bg-obsidian) 48%, transparent)",
        }}
      />

      {/* 3. Primeiro plano próximo (opcional) */}
      {publicAssetExists(foreground) ? (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 -bottom-[6%] h-full bg-cover bg-bottom bg-no-repeat will-change-transform"
          style={{
            backgroundImage: `url("${foreground}")`,
            transform: "translate3d(0, calc(var(--scroll-y, 0px) * -0.12), 0)",
          }}
        />
      ) : null}

      <FogDrift />
      <EmberField density={0.9} />
      <FilmGrainOverlay opacity={0.05} />

      {/* 4. Conteúdo */}
      <div
        className="relative w-full will-change-transform"
        style={{
          transform: "translate3d(0, calc(var(--scroll-y, 0px) * 0.22), 0)",
          opacity: "calc(1 - var(--exit, 0) * 1.9)",
        }}
      >
        {children}
      </div>

      {/* Indicação de rolagem */}
      <a
        href="#cronica"
        aria-label="Rolar para a próxima seção"
        className="absolute bottom-8 left-1/2 hidden -translate-x-1/2 flex-col items-center gap-2 text-ink-muted transition-colors hover:text-foreground md:flex"
        style={{ opacity: "calc(1 - var(--exit, 0) * 4)" }}
      >
        <span className="h-10 w-px bg-gradient-to-b from-transparent to-ornament-gold/70" />
        <span aria-hidden="true" className="size-1.5 rotate-45 border border-ornament-gold/70" />
      </a>
    </section>
  );
}
