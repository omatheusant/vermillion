import Link from "next/link";
import { Lock, Plus } from "lucide-react";
import { CharacterCard } from "@/components/vermillion/character-card";
import { VelvetCard } from "@/components/vermillion/velvet-card";
import type { CharacterSummary } from "@/types/character";

const MAX_USABLE_SLOTS = 1;
const TOTAL_SLOTS = 2;

/**
 * Grade de 2 slots: até MAX_USABLE_SLOTS personagens ativos + o
 * restante sempre bloqueado com cadeado (2º slot ainda não liberado).
 * O teto real é reforçado atomicamente no banco (ADR 0002) — este
 * componente só reflete o estado, nunca decide o limite.
 */
export function CharacterRoster({ characters }: { characters: CharacterSummary[] }) {
  const openSlots = Math.max(0, MAX_USABLE_SLOTS - characters.length);
  const lockedSlots = Math.max(0, TOTAL_SLOTS - characters.length - openSlots);

  if (characters.length === 0) {
    return (
      <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
        <VelvetCard className="flex flex-col items-center gap-4 py-16 text-center">
          <p className="font-display text-2xl text-foreground">
            Nenhum personagem ainda.
          </p>
          <p className="max-w-sm text-sm text-ink-muted">
            Toda eternidade começa com um nome. Comece o Abraço do seu primeiro
            personagem e dê os primeiros passos na crônica.
          </p>
          <Link
            href="/app/personagens/novo"
            className="inline-flex items-center gap-2 rounded-sm bg-primary px-4 py-2 font-badge text-xs uppercase tracking-[0.12em] text-primary-foreground hover:bg-primary/80"
          >
            <Plus className="size-4" aria-hidden="true" />
            Começar meu Abraço
          </Link>
        </VelvetCard>
        <LockedSlotCard />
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
      {Array.from({ length: lockedSlots }).map((_, index) => (
        <LockedSlotCard key={`locked-${index}`} />
      ))}
    </div>
  );
}

function LockedSlotCard() {
  return (
    <div className="flex min-h-56 flex-col items-center justify-center gap-3 rounded-sm border border-dashed border-border/50 text-ink-muted/50">
      <Lock className="size-6" aria-hidden="true" />
      <span className="font-badge text-xs uppercase tracking-[0.12em]">
        Slot bloqueado
      </span>
      <span className="text-xs">Em breve</span>
    </div>
  );
}
