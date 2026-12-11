import { StaffTable, StaffTableHead, StaffTableRow, StaffTableCell, StaffEmptyState } from "@/components/vermillion/staff-table";
import { WaitlistCopyButton } from "@/components/vermillion/waitlist-copy-button";
import { requireCouncilStaff, getWaitlistEntries } from "@/lib/council";

export default async function ConselhoListaDeEsperaPage() {
  const { supabase } = await requireCouncilStaff();
  const entries = await getWaitlistEntries(supabase);

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-4xl font-medium text-foreground md:text-5xl">Lista de Espera</h1>
          <p className="mt-2 text-sm text-ink-muted">
            {entries.length} {entries.length === 1 ? "pessoa inscrita" : "pessoas inscritas"} aguardando a abertura
            em janeiro. Na data de abertura, envie o convite do Discord por email — o servidor segue fechado até lá.
          </p>
        </div>
        <WaitlistCopyButton emails={entries.map((e) => e.email)} />
      </div>

      <div className="mt-6">
        {entries.length === 0 ? (
          <StaffEmptyState>Ninguém se inscreveu na lista de espera ainda.</StaffEmptyState>
        ) : (
          <StaffTable>
            <StaffTableHead columns={["Email", "Discord", "Inscrito em"]} />
            <tbody>
              {entries.map((entry) => (
                <StaffTableRow key={entry.id}>
                  <StaffTableCell>{entry.email}</StaffTableCell>
                  <StaffTableCell className="text-ink-muted">{entry.discord_username}</StaffTableCell>
                  <StaffTableCell className="tabular-nums text-ink-muted">
                    {new Date(entry.created_at).toLocaleString("pt-BR")}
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
