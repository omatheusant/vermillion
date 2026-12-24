export interface XpLedgerEntry {
  id: string;
  delta: number;
  reason: string;
  category: string;
  applied_at: string | null;
  created_at: string;
}

/** Reservas de criação são efetivadas quando a narração aprova a ficha. */
export function XpLedger({ entries, showUnit = false }: { entries: XpLedgerEntry[]; showUnit?: boolean }) {
  const applied = entries.filter(entry => entry.applied_at);
  const total = applied.reduce((sum, entry) => sum + Math.max(0, entry.delta), 0);
  const spent = applied.reduce((sum, entry) => sum - Math.min(0, entry.delta), 0);
  return (
    <>
    <p className="mb-3 text-sm">XP total {total} · Gasto {spent} · Saldo {total - spent}</p>
    <ul className="space-y-2">
      {entries.map((entry) => (
        <li key={entry.id} className="flex items-center justify-between rounded-sm border border-border/60 px-3 py-2 text-sm">
          <div>
            <p className="text-foreground">{entry.reason}</p>
            <p className="text-xs text-ink-muted">
              {entry.category === "creation_specialty" ? (entry.applied_at ? "Especialização aprovada" : "Reserva para aprovação") : entry.category} · {new Date(entry.created_at).toLocaleDateString("pt-BR")}
            </p>
          </div>
          <span className={entry.delta >= 0 ? "text-foreground" : "text-accent-crimson-bright"}>
            {entry.delta >= 0 ? "+" : ""}
            {entry.delta}{showUnit && <small> XP</small>}
          </span>
        </li>
      ))}
    </ul>
    </>
  );
}
