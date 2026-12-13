import Link from "next/link";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

/**
 * Cartão de personagem público — uma "placa de arquivo": retrato 3:4
 * no topo (ou monograma quando não há foto), nome e linhagem embaixo.
 * Usado na galeria e no perfil público.
 */
export function DossierCard({
  href,
  name,
  lineage,
  concept,
  portraitUrl,
  footer,
  className,
}: {
  href: string;
  name: string;
  lineage?: string | null;
  concept?: string | null;
  portraitUrl?: string | null;
  footer?: ReactNode;
  className?: string;
}) {
  return (
    <Link
      href={href}
      className={cn(
        "group relative flex h-full flex-col overflow-hidden rounded-sm border border-border/70 bg-surface-ebony transition-[border-color,box-shadow,transform] duration-300 ease-out motion-safe:hover:-translate-y-0.5 hover:border-ornament-gold/60 hover:shadow-[0_24px_48px_-24px_color-mix(in_oklab,var(--accent-crimson-deep)_70%,transparent)]",
        className
      )}
    >
      <div aria-hidden="true" className="dossier-portrait relative aspect-[4/5] overflow-hidden border-b border-border/60">
        {portraitUrl ? (
          // eslint-disable-next-line @next/next/no-img-element -- URL assinada e efêmera, não compensa next/image
          <img
            src={portraitUrl}
            alt=""
            className="size-full object-cover transition-transform duration-700 ease-out motion-safe:group-hover:scale-[1.03]"
          />
        ) : (
          <div
            className="dossier-monogram flex size-full items-center justify-center"
            style={{
              background:
                "var(--monogram-background, radial-gradient(ellipse 70% 60% at 50% 40%, color-mix(in oklab, var(--accent-crimson-deep) 28%, transparent), transparent 70%), var(--surface-wine))",
            }}
          >
            <span className="font-display text-8xl text-accent-crimson-bright/45 transition-colors duration-300 group-hover:text-accent-crimson-bright/80">
              {name.charAt(0)}
            </span>
          </div>
        )}
        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-1/3 bg-gradient-to-t from-surface-ebony/90 to-transparent" />
      </div>
      <div className="dossier-info flex flex-1 flex-col gap-2 p-5">
        {lineage ? <span className="marginalia text-[0.625rem]">{lineage}</span> : null}
        <h3 className="font-display text-2xl leading-tight text-foreground">{name}</h3>
        {concept ? <p className="line-clamp-2 text-sm text-ink-muted">{concept}</p> : null}
        {footer ? <div className="mt-auto pt-3 text-xs text-ink-muted">{footer}</div> : null}
      </div>
    </Link>
  );
}
