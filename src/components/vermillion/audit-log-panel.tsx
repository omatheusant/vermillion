import { VelvetCard } from "@/components/vermillion/velvet-card";

export interface AuditEventRow {
  id: string;
  actorUsername: string;
  character_id: string | null;
  action: string;
  justification: string | null;
  payload: unknown;
  created_at: string;
}

const ACTION_LABELS: Record<string, string> = {
  character_archived: "arquivou um personagem",
  character_archived_by_staff: "arquivou um personagem como staff",
  member_role_changed: "mudou o papel de um membro",
};

/** Trilha de auditoria da crônica — só o que já passa por RLS para staff (ver audit_events_select). */
export function AuditLogPanel({ events }: { events: AuditEventRow[] }) {
  if (events.length === 0) {
    return (
      <VelvetCard>
        <p className="text-sm text-ink-muted">Nenhuma atividade de moderação registrada ainda.</p>
      </VelvetCard>
    );
  }

  return (
    <div className="council-audit space-y-2">
      {events.map((event) => (
        <VelvetCard key={event.id} className="text-sm">
          <p className="text-foreground">
            <span className="font-badge text-xs uppercase tracking-[0.08em] text-ornament-gold">
              {event.actorUsername}
            </span>{" "}
            {ACTION_LABELS[event.action] ?? event.action}
          </p>
          {event.justification ? <p className="mt-1 text-xs text-ink-muted">{event.justification}</p> : null}
          <p className="mt-1 text-[0.7rem] text-ink-muted/70">
            {new Date(event.created_at).toLocaleString("pt-BR")}
          </p>
        </VelvetCard>
      ))}
    </div>
  );
}
