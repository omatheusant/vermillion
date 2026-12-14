"use client";

import { useRef, type CSSProperties, type ReactNode } from "react";
import { cn } from "@/lib/utils";
import { useScrollProgress } from "@/components/vermillion/parallax/use-scroll-progress";
import { publicAssetExists } from "@/lib/public-assets";

const OVERLAY = {
  /** Texto curto e grande por cima — deixa a imagem respirar. */
  soft: "color-mix(in oklab, var(--bg-obsidian) 55%, transparent)",
  /** Blocos de leitura longos — prioriza contraste AA do corpo de texto. */
  strong: "color-mix(in oklab, var(--bg-obsidian) 74%, transparent)",
  /** Banhado em sangue: a imagem é multiplicada por carmesim (ref. Vampyr). */
  crimson: "color-mix(in oklab, var(--bg-obsidian) 35%, transparent)",
} as const;

/**
 * Seção com imagem de fundo em parallax de "janela": a imagem tem o
 * tamanho da viewport e fica presa (sticky) enquanto o conteúdo da seção
 * rola por cima, com uma deriva vertical lenta e um leve zoom para dar
 * profundidade. Funciona igual em mobile (não depende de
 * `background-attachment: fixed`, que o iOS ignora).
 *
 * A imagem entra como `background-image`: se o arquivo ainda não existir
 * em `public/`, o degradê de reserva aparece no lugar — nada quebra.
 * Degradês de topo/base fundem cada seção na seguinte, sem costura.
 */
export function ParallaxSection({
  id,
  image,
  imageMobile,
  overlay = "strong",
  tone = "crimson",
  className,
  contentClassName,
  children,
}: {
  id?: string;
  /** Caminho em `public/` — ex.: "/sections/londres.webp" (2560×1440). */
  image?: string;
  /** Versão vertical opcional para telas estreitas (1080×1920). */
  imageMobile?: string;
  overlay?: keyof typeof OVERLAY;
  /** Cor do degradê de reserva/acento quando não há imagem. */
  tone?: "crimson" | "wine";
  className?: string;
  contentClassName?: string;
  children: ReactNode;
}) {
  const ref = useRef<HTMLElement>(null);
  useScrollProgress(ref);

  const accent = tone === "crimson" ? "var(--accent-crimson-deep)" : "var(--surface-wine)";
  const fallback = `radial-gradient(ellipse 60% 55% at 50% 40%, color-mix(in oklab, ${accent} 30%, transparent), transparent 72%), var(--bg-obsidian)`;
  const hasImage = publicAssetExists(image);
  const hasMobile = publicAssetExists(imageMobile);
  const style = {
    "--bg-desktop": hasImage ? `url("${image}"), ${fallback}` : fallback,
    "--bg-mobile": hasMobile ? `url("${imageMobile}"), ${fallback}` : hasImage ? `url("${image}"), ${fallback}` : fallback,
  } as CSSProperties;

  return (
    <section ref={ref} id={id} className={cn("relative isolate", className)} style={style}>
      {/* clip-path recorta sem criar um contêiner de rolagem (overflow:hidden quebraria o sticky). */}
      <div aria-hidden="true" className="absolute inset-0 -z-10" style={{ clipPath: "inset(0)" }}>
        <div className="sticky top-0 h-[100svh] w-full overflow-hidden">
          <div
            className="absolute inset-0 bg-cover bg-center bg-no-repeat will-change-transform [background-image:var(--bg-mobile)] md:[background-image:var(--bg-desktop)]"
            style={{
              transform: "translate3d(0, calc((var(--progress, 0.5) - 0.5) * -9%), 0) scale(1.14)",
            }}
          />
          {overlay === "crimson" ? (
            <>
              <div className="absolute inset-0 bg-accent-crimson-deep mix-blend-multiply" />
              <div
                className="absolute inset-0 mix-blend-screen"
                style={{
                  background:
                    "radial-gradient(ellipse 55% 50% at 50% 45%, color-mix(in oklab, var(--accent-crimson-bright) 35%, transparent), transparent 70%)",
                }}
              />
            </>
          ) : null}
          <div
            className="absolute inset-0"
            style={{
              background: `radial-gradient(ellipse 90% 80% at 50% 50%, transparent 40%, color-mix(in oklab, var(--bg-obsidian) 70%, transparent) 100%), ${OVERLAY[overlay]}`,
            }}
          />
        </div>
        {/* Fusão com as seções vizinhas — presa às bordas da seção, não da tela. */}
        {overlay !== "crimson" ? (
          <>
            <div className="absolute inset-x-0 top-0 h-40 bg-gradient-to-b from-background to-transparent" />
            <div className="absolute inset-x-0 bottom-0 h-40 bg-gradient-to-t from-background to-transparent" />
          </>
        ) : null}
      </div>

      <div className={cn("relative", contentClassName)}>{children}</div>
    </section>
  );
}
