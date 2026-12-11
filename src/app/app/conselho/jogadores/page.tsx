import { PlayersTable } from "@/components/vermillion/players-table";
import { requireCouncilStaff, getPlayersWithCharacterCounts } from "@/lib/council";

export default async function ConselhoJogadoresPage() {
  const { supabase, user, chronicle, role } = await requireCouncilStaff();
  const players = await getPlayersWithCharacterCounts(supabase, chronicle.id);

  return (
    <div>
      <h1 className="font-display text-4xl font-medium text-foreground md:text-5xl">Jogadores</h1>
      <p className="mt-2 text-sm text-ink-muted">
        Todo mundo com acesso à crônica — jogadores, narradores e admins. Clique em um nome para ver o perfil completo
        e as anotações de staff.
      </p>
      <div className="mt-6">
        <PlayersTable chronicleId={chronicle.id} players={players} isAdmin={role === "admin"} currentUserId={user.id} />
      </div>
    </div>
  );
}
