"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { StaffTable, StaffTableHead, StaffTableRow, StaffTableCell, StaffEmptyState } from "@/components/vermillion/staff-table";
import { PlayerRoleSelect, type MemberRole } from "@/components/vermillion/player-role-select";

export interface PlayerRow {
  user_id: string;
  username: string;
  role: MemberRole;
  created_at: string;
  characterCounts: { active: number; archived: number };
}

/** Tabela de jogadores/staff da crônica — busca, papel editável e atalho para o perfil com notas. */
export function PlayersTable({
  chronicleId,
  players,
  isAdmin,
  currentUserId,
}: {
  chronicleId: string;
  players: PlayerRow[];
  isAdmin: boolean;
  currentUserId: string;
}) {
  const [search, setSearch] = useState("");

  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase();
    if (!term) return players;
    return players.filter((p) => p.username.toLowerCase().includes(term));
  }, [players, search]);

  return (
    <div>
      <input
        value={search}
        onChange={(e) => setSearch(e.target.value)}
        placeholder="Buscar jogador..."
        className="w-full max-w-xs rounded-sm border border-border bg-background px-3 py-1.5 text-sm text-foreground"
      />

      <div className="mt-4">
        {filtered.length === 0 ? (
          <StaffEmptyState>Nenhum jogador encontrado.</StaffEmptyState>
        ) : (
          <StaffTable>
            <StaffTableHead columns={["Jogador", "Papel", "Personagens", "Membro desde", ""]} />
            <tbody>
              {filtered.map((player) => (
                <StaffTableRow key={player.user_id}>
                  <StaffTableCell>
                    <Link
                      href={`/app/conselho/jogadores/${player.user_id}`}
                      className="font-display text-base text-foreground transition-colors hover:text-ornament-gold"
                    >
                      {player.username}
                    </Link>
                    {player.user_id === currentUserId ? <span className="ml-1.5 text-xs text-ink-muted">(você)</span> : null}
                  </StaffTableCell>
                  <StaffTableCell>
                    <PlayerRoleSelect chronicleId={chronicleId} userId={player.user_id} role={player.role} isAdmin={isAdmin} />
                  </StaffTableCell>
                  <StaffTableCell className="tabular-nums text-ink-muted">
                    {player.characterCounts.active} ativo{player.characterCounts.active === 1 ? "" : "s"}
                    {player.characterCounts.archived > 0 ? `, ${player.characterCounts.archived} arquivado(s)` : ""}
                  </StaffTableCell>
                  <StaffTableCell className="tabular-nums text-ink-muted">
                    {new Date(player.created_at).toLocaleDateString("pt-BR")}
                  </StaffTableCell>
                  <StaffTableCell>
                    <Link href={`/app/conselho/jogadores/${player.user_id}`} className="text-xs text-ink-muted hover:text-foreground">
                      Ver perfil →
                    </Link>
                  </StaffTableCell>
                </StaffTableRow>
              ))}
            </tbody>
          </StaffTable>
        )}
      </div>
    </div>
  );
}
