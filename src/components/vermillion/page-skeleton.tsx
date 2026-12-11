import { Skeleton } from "@/components/ui/skeleton";

/**
 * Esqueleto de carregamento com a mesma geometria das páginas reais
 * (cabeçalho à esquerda + grade de dossiês), nunca um spinner genérico
 * (docs/DESIGN_SYSTEM.md §6).
 */
export function PageSkeleton({ cards = 4 }: { cards?: number }) {
  return (
    <div role="status" aria-label="Carregando" className="mx-auto max-w-6xl px-4 pt-16 pb-24 sm:px-6 md:pt-24">
      <Skeleton className="h-3 w-32" />
      <Skeleton className="mt-5 h-12 w-2/3 max-w-lg md:h-16" />
      <Skeleton className="mt-5 h-4 w-full max-w-xl" />
      <div className="gold-rule mt-10 mb-10 opacity-40" />
      <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        {Array.from({ length: cards }, (_, i) => (
          <div key={i} className="overflow-hidden rounded-sm border border-border/50">
            <Skeleton className="aspect-[4/5] rounded-none" />
            <div className="space-y-3 p-5">
              <Skeleton className="h-2.5 w-20" />
              <Skeleton className="h-6 w-3/4" />
              <Skeleton className="h-3 w-full" />
            </div>
          </div>
        ))}
      </div>
      <span className="sr-only">Carregando…</span>
    </div>
  );
}
