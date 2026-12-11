"use client";

import { LoreDivider } from "@/components/vermillion/lore-divider";

/**
 * Boundary de erro temático — nunca o overlay genérico do Next.js, para
 * manter a identidade gótica mesmo quando algo falha (ex.: limite de
 * slots atingido numa corrida de criação concorrente).
 */
export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-background px-6 text-center">
      <p className="marginalia">Algo interrompeu o ritual</p>
      <h1 className="mt-4 max-w-2xl font-display text-4xl font-medium text-foreground md:text-5xl">
        {error.message || "Um erro inesperado aconteceu."}
      </h1>
      <LoreDivider className="my-8 max-w-xs" />
      <button
        type="button"
        onClick={reset}
        className="hover-glow-cta inline-flex h-11 items-center rounded-sm bg-primary px-6 font-badge text-xs uppercase tracking-[0.16em] text-primary-foreground"
      >
        Tentar de novo
      </button>
    </div>
  );
}
