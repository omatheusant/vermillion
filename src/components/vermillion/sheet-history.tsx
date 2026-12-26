import { StoryText, storyPrefix } from "./story-text";
import Link from "next/link";
import { requireCouncilStaff } from "@/lib/council";
import { VelvetCard } from "./velvet-card";

type Event = {
  id: number;
  window_id: string | null;
  username: string | null;
  actor: string | null;
  changed_at: string;
  reason: string | null;
  changes: Record<string, [unknown, unknown]>;
};

const labels: Record<string, string> = {
  edit_window: "Edição", status: "Estado", name: "Nome", real_name: "Nome real", social_name: "Nome social",
  birth_date: "Nascimento", embrace_date: "Abraço", embrace_age: "Idade ao ser Abraçado", apparent_age: "Idade aparente",
  sire_name: "Senhor", nationality: "Nacionalidade", occupation: "Ocupação", generation: "Geração",
  resonance: "Ressonância", distinguishing_features: "Traços distintivos", appearance: "Aparência",
  personality: "Personalidade", clan_id: "Clã", sect: "Seita", lineage: "Linhagem", ambition: "Ambição",
  concept: "Conceito", desire: "Desejo", human_history: "História humana", public_story: "História pública",
  embrace_account: "Relato do Abraço", after_embrace: "Após o Abraço", private_notes: "Notas privadas",
  haven_notes: "Refúgio", relationships: "Relações", possessions: "Pertences", portrait_media_id: "Retrato",
  skills: "Perícias", attributes: "Atributos", specializations: "Especializações", advantages: "Vantagens",
  flaws: "Defeitos", convictions: "Convicções", touchstones: "Pilares", powers: "Poderes", disciplines: "Disciplinas",
  creation_choices: "Escolhas de criação", xp: "XP", skill_preset: "Distribuição de perícias",
};

function show(field: string, value: unknown) {
  if (field === "edit_window") return value ? "Liberada" : "Bloqueada";
  if (value == null || value === "") return "—";
  if (typeof value === "string" && value.startsWith(storyPrefix)) return <StoryText value={value} />;
  return typeof value === "string" ? value : JSON.stringify(value, null, 2);
}

export async function SheetHistory({ id, before }: { id: string; before?: number }) {
  const { role, supabase } = await requireCouncilStaff();
  if (role !== "admin") return null;
  const { data, error } = await supabase.rpc("sheet_history_page", { p_id: id, p_before: before });
  const rows = (data ?? []) as unknown as Event[];
  const path = "/app/conselho/" + id;
  return (
    <section id="alteracoes" className="mt-10 min-w-0 space-y-4">
      <h2 className="font-display text-2xl">Histórico de alterações</h2>
      <p className="text-sm text-ink-muted">Exclusivo da administração · Horário de Brasília · Alterações salvas</p>
      {error ? <p role="alert">Falha ao carregar o histórico.</p> : !rows.length && <p>Nenhuma alteração registrada.</p>}
      {rows.slice(0, 20).map(row => (
        <VelvetCard key={row.id}>
          <p className="break-words text-sm" title={row.actor ?? undefined}>
            <strong>{row.username ?? row.actor ?? "Sistema"}</strong> ·{" "}
            <time dateTime={row.changed_at}>{new Date(row.changed_at).toLocaleString("pt-BR", {timeZone:"America/Sao_Paulo"})}</time>
            {row.window_id && " · Edição " + row.window_id.slice(0,8)}
          </p>
          {row.reason && <p className="mt-2 whitespace-pre-wrap break-words">Autorizado pelo administrador · {row.reason}</p>}
          <dl className="mt-3 divide-y divide-border">
            {Object.entries(row.changes).map(([k, pair]) => (
              <div key={k} className="grid gap-3 py-3 text-sm sm:grid-cols-[1fr_2fr_2fr]">
                <dt className="break-words font-medium">{k.split(".").map(part => labels[part] ?? part).join(" · ")}</dt>
                {pair.map((value, i) => <dd key={i} className="min-w-0 whitespace-pre-wrap break-words">
                  <span className="block text-xs text-ink-muted">{i ? "Depois" : "Antes"}</span>{show(k,value)}
                </dd>)}
              </div>
            ))}
          </dl>
        </VelvetCard>
      ))}
      <div className="flex gap-6 underline">
        {before && <Link href={path + "#alteracoes"}>Mais recentes</Link>}
        {rows.length > 20 && <Link href={path + "?antes=" + rows[19].id + "#alteracoes"}>Mais antigas</Link>}
      </div>
    </section>
  );
}
