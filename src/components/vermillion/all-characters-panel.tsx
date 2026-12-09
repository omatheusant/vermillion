"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { StatusBadge } from "@/components/vermillion/status-badge";
import { StaffTable, StaffTableHead, StaffTableRow, StaffTableCell, StaffEmptyState } from "@/components/vermillion/staff-table";
import type { CharacterStatus } from "@/types/character";

export interface StaffCharacterRow {
  id: string;
  name: string;
  clan_id: string | null;
  lineage: string;
  status: CharacterStatus;
  ownerUsername: string;
  updated_at: string;
}

const STATUS_FILTERS: { value: CharacterStatus | "all"; label: string }[] = [
  { value: "all", label: "Todos" },
  { value: "draft", label: "Rascunho" },
  { value: "submitted", label: "Em avaliação" },
  { value: "changes_requested", label: "Ajustes pedidos" },
  { value: "approved", label: "Aprovado" },
  { value: "published", label: "Publicado" },
  { value: "archived", label: "Arquivado" },
];

/**
 * Navegador completo de fichas da crônica (não só a fila de avaliação)
 * — staff precisa conseguir achar/consultar qualquer personagem, em
 * qualquer status, não só os pendentes de revisão.
 */
export function AllCharactersPanel({ characters }: { characters: StaffCharacterRow[] }) {
  const [statusFilter, setStatusFilter] = useState<CharacterStatus | "all">("all");
  const [search, setSearch] = useState("");

  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase();
    return characters.filter((c) => {
      if (statusFilter !== "all" && c.status !== statusFilter) return false;
      if (term && !c.name.toLowerCase().includes(term) && !c.ownerUsername.toLowerCase().includes(term)) return false;
      return true;
    });
  }, [characters, statusFilter, search]);

  return (
    <div>
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap gap-2">
          {STATUS_FILTERS.map((f) => (
            <button
              key={f.value}
              type="button"
              onClick={() => setStatusFilter(f.value)}
              className={`rounded-full border px-2.5 py-1 font-badge text-[0.65rem] uppercase tracking-[0.08em] ${
                statusFilter === f.value
                  ? "border-ornament-gold/60 bg-surface-wine text-ornament-gold"
                  : "border-border text-ink-muted hover:border-ornament-gold/40"
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>
        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Buscar por nome ou jogador..."
          className="w-full max-w-xs rounded-sm border border-border bg-background px-3 py-1.5 text-sm text-foreground"
        />
      </div>

      <div className="mt-4">
        {filtered.length === 0 ? (
          <StaffEmptyState>Nenhum personagem encontrado com esse filtro.</StaffEmptyState>
        ) : (
          <StaffTable>
            <StaffTableHead columns={["Nome", "Jogador", "Linhagem", "Status", "Atualizado"]} />
            <tbody>
              {filtered.map((character) => (
                <StaffTableRow key={character.id}>
                  <StaffTableCell>
                    <Link
                      href={`/app/conselho/${character.id}`}
                      className="font-display text-base text-foreground transition-colors hover:text-ornament-gold"
                    >
                      {character.name}
                    </Link>
                  </StaffTableCell>
                  <StaffTableCell className="text-ink-muted">{character.ownerUsername}</StaffTableCell>
                  <StaffTableCell className="text-ink-muted">{character.clan_id ?? character.lineage}</StaffTableCell>
                  <StaffTableCell>
                    <StatusBadge status={character.status} />
                  </StaffTableCell>
                  <StaffTableCell className="tabular-nums text-ink-muted">
                    {new Date(character.updated_at).toLocaleDateString("pt-BR")}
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
