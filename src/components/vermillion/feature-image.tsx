import type { CSSProperties, ReactNode } from "react";
import { cn } from "@/lib/utils";
import { OrnateFrame } from "@/components/vermillion/ornate-frame";

/**
 * Moldura de imagem em destaque. A arte entra como `background-image` por
 * cima de um placeholder (brilho carmesim + inicial em Cormorant): se o
 * arquivo ainda não existir, o placeholder aparece no lugar — nunca um
 * ícone de imagem quebrada nem um quadro vazio.
 */
export function FeatureImage({
  src,
  ratio = "4 / 5",
  monogram,
  frame = true,
  className,
  imageClassName,
  position = "center",
  children,
}: {
  src: string;
  /** CSS aspect-ratio, ex.: "4 / 5", "16 / 10", "3 / 4". */
  ratio?: string;
  /** Letra ou palavra curta do placeholder. */
  monogram?: string;
  frame?: boolean;
  className?: string;
  imageClassName?: string;
  /** CSS background-position da arte (retratos: "center 18%"). */
  position?: string;
  children?: ReactNode;
}) {
  return (
    <div
      className={cn(
        "relative isolate overflow-hidden rounded-sm border border-ornament-gold/30 bg-surface-wine shadow-[0_28px_60px_-30px_rgba(0,0,0,0.95)]",
        className
      )}
      style={{ aspectRatio: ratio } as CSSProperties}
    >
      <div
        aria-hidden="true"
        className="absolute inset-0 -z-10 flex items-center justify-center"
        style={{
          background:
            "radial-gradient(ellipse 70% 60% at 50% 42%, color-mix(in oklab, var(--accent-crimson-deep) 32%, transparent), transparent 72%), var(--surface-wine)",
        }}
      >
        {monogram ? (
          <span className="font-display text-[clamp(3rem,9vw,7rem)] leading-none text-ornament-gold/25">{monogram}</span>
        ) : (
          <svg width="40" height="40" viewBox="0 0 18 18" fill="none" className="text-ornament-gold/30">
            <path d="M9 1 L17 9 L9 17 L1 9 Z" stroke="currentColor" strokeWidth="0.8" />
            <circle cx="9" cy="9" r="1.6" fill="currentColor" />
          </svg>
        )}
      </div>
      <div
        aria-hidden="true"
        className={cn(
          "absolute inset-0 bg-cover bg-no-repeat transition-transform duration-700 [transition-timing-function:var(--ease-out)]",
          imageClassName
        )}
        style={{ backgroundImage: src ? `url("${src}")` : undefined, backgroundPosition: position }}
      />
      <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 bottom-0 h-1/3 bg-gradient-to-t from-background/70 to-transparent" />
      {frame ? <OrnateFrame size="sm" className="m-2.5 opacity-80" /> : null}
      {children ? <div className="relative h-full">{children}</div> : null}
    </div>
  );
}
