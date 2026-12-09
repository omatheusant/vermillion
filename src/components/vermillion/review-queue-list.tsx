import Link from "next/link";
import { VelvetCard } from "@/components/vermillion/velvet-card";
import { StatusBadge } from "@/components/vermillion/status-badge";
import { StaffEmptyState } from "@/components/vermillion/staff-table";
import type { CharacterStatus } from "@/types/character";

export interface ReviewQueueItem {
  id: string;
  name: string;
  clan_id: string | null;
  lineage: string;
  status: CharacterStatus;
  ownerUsername: string;
  created_at: string;
}

/** Lista de fichas aguardando avaliação — reaproveitada na Visão Geral (recorte) e na Fila completa. */
export function ReviewQueueList({ items, emptyLabel }: { items: ReviewQueueItem[]; emptyLabel: string }) {
  if (items.length === 0) {
    return <StaffEmptyState>{emptyLabel}</StaffEmptyState>;
  }

  return (
    <div className="space-y-3">
      {items.map((character) => (
        <Link key={character.id} href={`/app/conselho/${character.id}`} className="block">
          <VelvetCard className="hover-lift-glow flex items-center justify-between gap-3">
            <div className="min-w-0">
              <p className="truncate font-display text-lg text-foreground">{character.name}</p>
              <p className="truncate text-xs text-ink-muted">
                por {character.ownerUsername} · {character.clan_id ?? character.lineage} · enviado em{" "}
                {new Date(character.created_at).toLocaleDateString("pt-BR")}
              </p>
            </div>
            <StatusBadge status={character.status} />
          </VelvetCard>
        </Link>
      ))}
    </div>
  );
}
