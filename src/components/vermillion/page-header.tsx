import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

/**
 * Cabeçalho padrão de página: título em blackletter com brilho de sangue,
 * descrição curta e ações à direita, fechado por um filete de ouro. Sem
 * rótulo acima do título — o título carrega o próprio peso.
 */
export function PageHeader({
  title,
  description,
  actions,
  className,
}: {
  /** @deprecated rótulos acima do título foram abolidos; ignorado. */
  eyebrow?: string;
  title: ReactNode;
  description?: ReactNode;
  actions?: ReactNode;
  className?: string;
}) {
  return (
    <header className={cn("relative pb-10", className)}>
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -inset-x-24 -top-24 h-72"
        style={{
          background:
            "radial-gradient(ellipse 45% 60% at 20% 50%, color-mix(in oklab, var(--accent-crimson-deep) 30%, transparent), transparent 70%)",
        }}
      />
      <div className="relative flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
        <div className="min-w-0">
          <h1 className="title-gothic text-5xl md:text-7xl">{title}</h1>
          {description ? (
            <div className="mt-4 max-w-2xl text-pretty text-ink-muted">{description}</div>
          ) : null}
        </div>
        {actions ? <div className="flex shrink-0 flex-wrap items-center gap-3">{actions}</div> : null}
      </div>
      <div className="gold-rule relative mt-10" />
    </header>
  );
}
