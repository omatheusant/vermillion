import Link from "next/link";
import { notFound } from "next/navigation";
import { ReportQueue } from "@/components/darkgram/report-queue";
import { requireCouncilStaff } from "@/lib/council";
import { getDarkgramContext, getDarkgramStats, getReports } from "@/lib/darkgram";
import { DarkgramStatsPanel } from "@/components/darkgram/darkgram-stats";
import { cn } from "@/lib/utils";

export const metadata = { title: "Darkgram — moderação" };

/** Fila de denúncias do Darkgram (Conselho). */
export default async function ConselhoDarkgramPage({ searchParams }: { searchParams: Promise<{ aba?: string }> }) {
  await requireCouncilStaff();
  const ctx = await getDarkgramContext();
  if (!ctx) notFound();
  const { aba } = await searchParams;
  const tab = aba === "fechadas" ? "closed" : aba === "estatisticas" ? "stats" : "open";
  const [reports, stats] = await Promise.all([
    tab === "stats" ? Promise.resolve([]) : getReports(ctx, tab),
    tab === "stats" ? getDarkgramStats(ctx) : Promise.resolve(null),
  ]);

  return (
    <div>
      <h1 className="font-display text-3xl text-foreground md:text-4xl">Darkgram</h1>
      <p className="mt-1 text-sm text-ink-muted">
        Moderação e números da rede social dos personagens. Quem foi denunciado não sabe quem denunciou.
      </p>
      <nav aria-label="Denúncias" className="mt-6 flex gap-1 border-b border-border">
        {[
          ["open", "Denúncias abertas", "/app/conselho/darkgram"],
          ["closed", "Fechadas", "/app/conselho/darkgram?aba=fechadas"],
          ["stats", "Estatísticas", "/app/conselho/darkgram?aba=estatisticas"],
        ].map(([key, label, href]) => (
          <Link
            key={key}
            href={href}
            aria-current={tab === key ? "page" : undefined}
            className={cn(
              "-mb-px border-b-2 px-4 py-2 font-badge text-[0.7rem] uppercase tracking-[0.1em] transition-colors",
              tab === key ? "border-ornament-gold text-foreground" : "border-transparent text-ink-muted hover:text-foreground",
            )}
          >
            {label}
          </Link>
        ))}
      </nav>
      <div className="mt-6">
        {tab === "stats" ? (
          stats ? <DarkgramStatsPanel stats={stats} /> : <p className="text-sm text-ink-muted">Não foi possível carregar as estatísticas.</p>
        ) : (
          <ReportQueue reports={reports} closed={tab === "closed"} />
        )}
      </div>
    </div>
  );
}
