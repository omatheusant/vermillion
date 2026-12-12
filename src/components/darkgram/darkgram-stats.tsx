import Link from "next/link";
import type { DarkgramStats } from "@/lib/darkgram-types";

const fmtDay = (iso: string) => new Date(`${iso}T12:00:00`).toLocaleDateString("pt-BR", { day: "numeric", month: "short" });

/**
 * Painel de números do Darkgram para a staff. Gráfico de série única (posts
 * por dia): uma cor, sem legenda (o título nomeia), barras finas com topo
 * arredondado, tooltip por barra e tabela equivalente para leitor de tela.
 */
export function DarkgramStatsPanel({ stats }: { stats: DarkgramStats }) {
  const tiles: [string, number, string?][] = [
    ["Perfis", stats.profiles, `${stats.npc_profiles} de NPC`],
    ["Posts", stats.posts, `${stats.posts_7d} nos últimos 7 dias`],
    ["Comentários", stats.comments],
    ["Curtidas", stats.likes],
    ["Seguidores", stats.follows, "ligações entre perfis"],
    ["Stories no ar", stats.stories_active],
  ];
  const max = Math.max(1, ...stats.daily.map((d) => d.posts));

  return (
    <div className="space-y-8">
      {stats.reports_open > 0 || stats.discord_failed > 0 ? (
        <div className="flex flex-wrap gap-3 text-sm">
          {stats.reports_open > 0 ? (
            <Link href="/app/conselho/darkgram" className="rounded-sm border border-accent-crimson-bright/50 px-3 py-2 text-accent-crimson-bright hover:bg-accent-crimson-deep/20">
              {stats.reports_open} {stats.reports_open === 1 ? "denúncia aberta" : "denúncias abertas"}
            </Link>
          ) : null}
          {stats.discord_failed > 0 ? (
            <Link href="/app/conselho/bots?aba=darkgram" className="rounded-sm border border-border px-3 py-2 text-ink-muted hover:text-foreground">
              {stats.discord_failed} {stats.discord_failed === 1 ? "post não chegou" : "posts não chegaram"} ao Discord
            </Link>
          ) : null}
        </div>
      ) : null}

      <dl className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
        {tiles.map(([label, value, hint]) => (
          <div key={label} className="rounded-sm border border-border/70 bg-card/85 px-4 py-3 backdrop-blur-sm">
            <dt className="font-badge text-[0.62rem] uppercase tracking-[0.12em] text-ink-muted">{label}</dt>
            <dd className="mt-1 font-display text-3xl text-foreground tabular">{value}</dd>
            {hint ? <dd className="text-xs text-ink-muted">{hint}</dd> : null}
          </div>
        ))}
      </dl>

      <section aria-labelledby="atividade" className="rounded-sm border border-border/70 bg-card/85 p-5 backdrop-blur-sm">
        <h2 id="atividade" className="font-display text-xl text-foreground">
          Posts por dia
        </h2>
        <p className="text-xs text-ink-muted">Últimos 14 dias. Passe o mouse numa barra para ver posts e comentários.</p>
        <div className="mt-6 flex h-40 items-end gap-[2px] border-b border-border/70" aria-hidden="true">
          {stats.daily.map((d) => (
            <div key={d.day} className="group relative flex h-full flex-1 items-end">
              <div
                className="w-full rounded-t-[4px] bg-accent-crimson-bright/85 transition-colors group-hover:bg-accent-crimson-bright"
                style={{ height: d.posts === 0 ? "2px" : `${(d.posts / max) * 100}%`, opacity: d.posts === 0 ? 0.25 : 1 }}
              />
              <div className="pointer-events-none absolute bottom-full left-1/2 z-10 mb-2 hidden -translate-x-1/2 whitespace-nowrap rounded-sm border border-border bg-surface-ebony px-2.5 py-1.5 text-xs text-foreground shadow-lg group-hover:block">
                <span className="block text-ink-muted">{fmtDay(d.day)}</span>
                <span className="tabular">
                  {d.posts} {d.posts === 1 ? "post" : "posts"} · {d.comments} {d.comments === 1 ? "comentário" : "comentários"}
                </span>
              </div>
            </div>
          ))}
        </div>
        <div className="mt-2 flex justify-between text-[0.65rem] text-ink-muted" aria-hidden="true">
          <span>{stats.daily[0] ? fmtDay(stats.daily[0].day) : ""}</span>
          <span>hoje</span>
        </div>
        <table className="sr-only">
          <caption>Posts e comentários por dia, últimos 14 dias</caption>
          <thead>
            <tr>
              <th>Dia</th>
              <th>Posts</th>
              <th>Comentários</th>
            </tr>
          </thead>
          <tbody>
            {stats.daily.map((d) => (
              <tr key={d.day}>
                <td>{fmtDay(d.day)}</td>
                <td>{d.posts}</td>
                <td>{d.comments}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      <div className="grid gap-6 lg:grid-cols-2">
        <section aria-labelledby="perfis-ativos" className="rounded-sm border border-border/70 bg-card/85 p-5 backdrop-blur-sm">
          <h2 id="perfis-ativos" className="font-display text-xl text-foreground">
            Perfis mais ativos
          </h2>
          <p className="text-xs text-ink-muted">Últimos 30 dias.</p>
          {stats.top_profiles.length === 0 ? (
            <p className="mt-4 text-sm text-ink-muted">Ninguém postou nos últimos 30 dias.</p>
          ) : (
            <table className="mt-4 w-full text-sm">
              <thead>
                <tr className="text-left text-xs text-ink-muted">
                  <th className="pb-2 font-normal">Perfil</th>
                  <th className="pb-2 text-right font-normal">Posts</th>
                  <th className="pb-2 text-right font-normal">Curtidas</th>
                  <th className="pb-2 text-right font-normal">Seguidores</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/40">
                {stats.top_profiles.map((p) => (
                  <tr key={p.handle}>
                    <td className="py-2">
                      <Link href={`/app/darkgram/u/${p.handle}`} className="text-foreground hover:text-ornament-gold">
                        @{p.handle}
                      </Link>
                    </td>
                    <td className="py-2 text-right text-foreground tabular">{p.posts}</td>
                    <td className="py-2 text-right text-foreground tabular">{p.likes_received}</td>
                    <td className="py-2 text-right text-foreground tabular">{p.followers}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </section>

        <section aria-labelledby="tags-top" className="rounded-sm border border-border/70 bg-card/85 p-5 backdrop-blur-sm">
          <h2 id="tags-top" className="font-display text-xl text-foreground">
            Tags mais usadas
          </h2>
          <p className="text-xs text-ink-muted">Últimos 30 dias.</p>
          {stats.top_tags.length === 0 ? (
            <p className="mt-4 text-sm text-ink-muted">Nenhuma #tag usada ainda.</p>
          ) : (
            <ul className="mt-4 flex flex-wrap gap-2">
              {stats.top_tags.map((t) => (
                <li key={t.tag}>
                  <Link
                    href={`/app/darkgram/tag/${encodeURIComponent(t.tag)}`}
                    className="inline-flex items-center gap-1.5 rounded-full border border-border px-3 py-1 text-sm text-foreground hover:border-ornament-gold/50"
                  >
                    <span className="text-ornament-gold">#</span>
                    {t.tag}
                    <span className="text-xs text-ink-muted tabular">{t.posts}</span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}
