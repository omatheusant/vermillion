import Link from "next/link";
import { GothicShell } from "@/components/vermillion/gothic-shell";
import { OrnateFrame } from "@/components/vermillion/ornate-frame";

export default function NotFound() {
  return (
    <GothicShell>
      <div className="mx-auto flex min-h-[calc(100svh-4rem)] max-w-3xl items-center px-4 py-24 sm:px-6">
        <div className="relative w-full px-6 py-16 text-center md:px-16">
          <OrnateFrame size="lg" />
          <p aria-hidden="true" className="font-display text-[7rem] leading-none text-ornament-gold/30 tabular md:text-[10rem]">
            404
          </p>
          <h1 className="mt-4 font-display text-4xl font-medium text-foreground md:text-5xl">
            Este registro não consta no arquivo.
          </h1>
          <p className="mx-auto mt-4 max-w-md text-pretty text-ink-muted">
            A página pode ter sido arquivada, renomeada ou nunca ter existido. Confira o endereço ou volte por um
            caminho conhecido.
          </p>
          <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
            <Link
              href="/"
              className="hover-glow-cta inline-flex h-11 items-center justify-center rounded-sm bg-primary px-6 font-badge text-xs uppercase tracking-[0.16em] text-primary-foreground"
            >
              Voltar ao início
            </Link>
            <Link
              href="/personagens"
              className="inline-flex h-11 items-center justify-center rounded-sm border border-border px-6 font-badge text-xs uppercase tracking-[0.16em] text-ink-muted transition-colors hover:border-ornament-gold/60 hover:text-foreground"
            >
              Ver Os Condenados
            </Link>
          </div>
        </div>
      </div>
    </GothicShell>
  );
}
