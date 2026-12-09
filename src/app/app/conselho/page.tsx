import Link from "next/link";
import { ArrowRight, Hourglass } from "lucide-react";
import { VelvetCard } from "@/components/vermillion/velvet-card";
import { Button } from "@/components/ui/button";
import { ReviewQueueList } from "@/components/vermillion/review-queue-list";
import { AuditLogPanel } from "@/components/vermillion/audit-log-panel";
import { requireCouncilStaff, getReviewQueue, getRecentAuditEvents, getDashboardOverview } from "@/lib/council";

export default async function ConselhoVisaoGeralPage() {
  const { supabase, chronicle } = await requireCouncilStaff();
  const [queue, auditEvents, overview] = await Promise.all([
    getReviewQueue(supabase, chronicle.id),
    getRecentAuditEvents(supabase, chronicle.id, 5),
    getDashboardOverview(supabase, chronicle.id),
  ]);

  return (
    <div>
      <h1 className="font-display text-3xl text-foreground md:text-4xl">Visão Geral</h1>
      <p className="mt-2 text-sm text-ink-muted">{chronicle.name} — o que precisa da sua atenção esta noite.</p>

      <div className="mt-8 grid grid-cols-1 gap-4 md:grid-cols-[1.6fr_1fr_1fr]">
        <VelvetCard ornate={overview.pendingReview > 0} elevated={overview.pendingReview === 0} className="flex flex-col justify-between">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="font-display text-5xl tabular-nums text-foreground">{overview.pendingReview}</p>
              <p className="mt-1 text-sm text-ink-muted">
                {overview.pendingReview === 1 ? "ficha aguardando avaliação" : "fichas aguardando avaliação"}
              </p>
            </div>
            <Hourglass className="size-5 shrink-0 text-ornament-gold" aria-hidden="true" />
          </div>
          {overview.pendingReview > 0 ? (
            <Button asChild className="mt-4 w-fit">
              <Link href="/app/conselho/fila">
                Revisar agora <ArrowRight className="size-3.5" aria-hidden="true" />
              </Link>
            </Button>
          ) : (
            <p className="mt-4 text-xs text-ink-muted">Tudo revisado por enquanto.</p>
          )}
        </VelvetCard>

        <VelvetCard>
          <p className="font-display text-3xl tabular-nums text-foreground">{overview.activeCharacters}</p>
          <p className="mt-1 text-xs text-ink-muted">personagens ativos</p>
        </VelvetCard>

        <VelvetCard>
          <p className="font-display text-3xl tabular-nums text-foreground">{overview.published}</p>
          <p className="mt-1 text-xs text-ink-muted">publicados na galeria</p>
        </VelvetCard>
      </div>

      <div className="mt-10 grid grid-cols-1 gap-8 lg:grid-cols-[1fr_380px]">
        <section>
          <div className="flex items-center justify-between">
            <h2 className="font-display text-xl text-foreground">Fila de avaliação</h2>
            {queue.length > 3 ? (
              <Link href="/app/conselho/fila" className="text-xs text-ink-muted hover:text-foreground">
                Ver todas ({queue.length}) →
              </Link>
            ) : null}
          </div>
          <div className="mt-4">
            <ReviewQueueList items={queue.slice(0, 3)} emptyLabel="Nenhum personagem aguardando avaliação no momento." />
          </div>
        </section>

        <section>
          <div className="flex items-center justify-between">
            <h2 className="font-display text-xl text-foreground">Atividade recente</h2>
            <Link href="/app/conselho/atividade" className="text-xs text-ink-muted hover:text-foreground">
              Ver tudo →
            </Link>
          </div>
          <div className="mt-4">
            <AuditLogPanel events={auditEvents} />
          </div>
        </section>
      </div>
    </div>
  );
}
