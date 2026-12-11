import { AuditLogPanel } from "@/components/vermillion/audit-log-panel";
import { requireCouncilStaff, getRecentAuditEvents } from "@/lib/council";

export default async function ConselhoAtividadePage() {
  const { supabase, chronicle } = await requireCouncilStaff();
  const events = await getRecentAuditEvents(supabase, chronicle.id, 100);

  return (
    <div>
      <h1 className="font-display text-4xl font-medium text-foreground md:text-5xl">Atividade</h1>
      <p className="mt-2 text-sm text-ink-muted">
        Trilha de moderação — aprovações, arquivamentos feitos por staff e mudanças de papel.
      </p>
      <div className="mt-6">
        <AuditLogPanel events={events} />
      </div>
    </div>
  );
}
