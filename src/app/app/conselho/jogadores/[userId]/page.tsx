import Link from "next/link";
import { VelvetCard } from "@/components/vermillion/velvet-card";
import { StatusBadge } from "@/components/vermillion/status-badge";
import { StaffEmptyState } from "@/components/vermillion/staff-table";
import { PlayerRoleSelect } from "@/components/vermillion/player-role-select";
import { PlayerNotesPanel } from "@/components/vermillion/player-notes-panel";
import { requireCouncilStaff, getPlayerDetail } from "@/lib/council";

export default async function ConselhoJogadorDetalhePage({
  params,
}: {
  params: Promise<{ userId: string }>;
}) {
  const { userId } = await params;
  const { supabase, user, chronicle, role } = await requireCouncilStaff();
  const player = await getPlayerDetail(supabase, chronicle.id, userId);

  return (
    <div>
      <Link href="/app/conselho/jogadores" className="text-xs text-ink-muted hover:text-foreground">
        ← Jogadores
      </Link>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl text-foreground md:text-4xl">{player.profile.username}</h1>
          <p className="mt-1 text-sm text-ink-muted">
            Membro desde {new Date(player.memberSince).toLocaleDateString("pt-BR")}
            {player.profile.display_name ? ` · ${player.profile.display_name}` : ""}
          </p>
        </div>
        <PlayerRoleSelect
          chronicleId={chronicle.id}
          userId={player.profile.id}
          role={player.role as "player" | "storyteller" | "admin"}
          isAdmin={role === "admin" && player.profile.id !== user.id}
        />
      </div>

      {player.profile.bio ? <p className="mt-4 max-w-2xl text-sm text-ink-muted">{player.profile.bio}</p> : null}

      <div className="mt-10 grid grid-cols-1 gap-8 lg:grid-cols-[1fr_380px]">
        <section>
          <h2 className="font-display text-xl text-foreground">Personagens</h2>
          <div className="mt-4">
            {player.characters.length === 0 ? (
              <StaffEmptyState>Este jogador ainda não criou nenhum personagem.</StaffEmptyState>
            ) : (
              <div className="space-y-3">
                {player.characters.map((character) => (
                  <Link key={character.id} href={`/app/conselho/${character.id}`} className="block">
                    <VelvetCard className="hover-lift-glow flex items-center justify-between gap-3">
                      <div className="min-w-0">
                        <p className="truncate font-display text-lg text-foreground">{character.name}</p>
                        <p className="truncate text-xs text-ink-muted">{character.clan_id ?? character.lineage}</p>
                      </div>
                      <StatusBadge status={character.status} />
                    </VelvetCard>
                  </Link>
                ))}
              </div>
            )}
          </div>
        </section>

        <section>
          <h2 className="font-display text-xl text-foreground">Notas de staff</h2>
          <p className="mt-1 text-xs text-ink-muted">Privadas — nunca visíveis para {player.profile.username}.</p>
          <div className="mt-4">
            <PlayerNotesPanel chronicleId={chronicle.id} subjectUserId={player.profile.id} notes={player.notes} />
          </div>
        </section>
      </div>
    </div>
  );
}
