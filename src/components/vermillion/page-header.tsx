import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

/**
 * Cabeçalho padrão de página: rótulo de margem, título em Cormorant,
 * descrição curta e ações à direita, fechado por um filete de ouro.
 * Alinhado à esquerda — a leitura de arquivo começa pela margem, não
 * pelo centro.
 */
export function PageHeader({
  eyebrow,
  title,
  description,
  actions,
  className,
}: {
  eyebrow?: string;
  title: ReactNode;
  description?: ReactNode;
  actions?: ReactNode;
  className?: string;
}) {
  return (
    <header className={cn("pb-10", className)}>
      <div className="flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
        <div className="min-w-0">
          {eyebrow ? <span className="marginalia">{eyebrow}</span> : null}
          <h1 className="mt-3 font-display text-4xl leading-[1.05] font-medium text-foreground md:text-6xl">{title}</h1>
          {description ? (
            <div className="mt-4 max-w-2xl text-pretty text-ink-muted">{description}</div>
          ) : null}
        </div>
        {actions ? <div className="flex shrink-0 flex-wrap items-center gap-3">{actions}</div> : null}
      </div>
      <div className="gold-rule mt-10" />
    </header>
  );
}
