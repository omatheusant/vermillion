import Link from "next/link";
import { Plus } from "lucide-react";
import { CharacterCard } from "@/components/vermillion/character-card";
import { OrnateFrame } from "@/components/vermillion/ornate-frame";
import type { CharacterSummary } from "@/types/character";

const MAX_USABLE_SLOTS = 1;

/**
 * Grade de personagens ativos (hoje, 1 por jogador). O teto real é
 * reforçado atomicamente no banco (ADR 0002) — este componente só
 * reflete o estado, nunca decide o limite. O 2º slot existe no banco
 * mas fica oculto da UI até ser liberado.
 */
export function CharacterRoster({ characters }: { characters: CharacterSummary[] }) {
  const openSlots = Math.max(0, MAX_USABLE_SLOTS - characters.length);

  if (characters.length === 0) {
    return (
      <div className="relative overflow-hidden rounded-sm border border-border/70 bg-surface-ebony/60 px-6 py-20 text-center">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              "radial-gradient(ellipse 50% 70% at 50% 100%, color-mix(in oklab, var(--accent-crimson-deep) 22%, transparent), transparent 70%)",
          }}
        />
        <OrnateFrame size="md" className="m-4" />
        <div className="relative mx-auto flex max-w-md flex-col items-center gap-5">
          <p className="font-display text-4xl leading-tight text-foreground">Nenhum personagem ainda.</p>
          <p className="text-pretty text-ink-muted">
            Toda eternidade começa com um nome. Comece o Abraço do seu primeiro personagem e dê os primeiros passos
            na crônica.
          </p>
          <Link
            href="/app/personagens/novo"
            className="hover-glow-cta mt-2 inline-flex h-12 items-center gap-2 rounded-sm bg-primary px-8 font-badge text-xs uppercase tracking-[0.16em] text-primary-foreground shadow-[inset_0_1px_0_0_rgba(230,221,209,0.14)]"
          >
            <Plus className="size-4" aria-hidden="true" />
            Começar meu Abraço
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
      {characters.map((character) => (
        <CharacterCard key={character.id} character={character} />
      ))}
      {Array.from({ length: openSlots }).map((_, index) => (
        <Link
          key={`empty-${index}`}
          href="/app/personagens/novo"
          className="flex min-h-56 flex-col items-center justify-center gap-3 rounded-sm border border-dashed border-border text-ink-muted transition-colors hover:border-ornament-gold/60 hover:text-ornament-gold"
        >
          <Plus className="size-6" aria-hidden="true" />
          <span className="font-badge text-xs uppercase tracking-[0.12em]">
            Novo personagem
          </span>
        </Link>
      ))}
    </div>
  );
}
