import Link from "next/link";
import { ArrowRight, Hourglass, Users, ImageIcon } from "lucide-react";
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
      <h1 className="font-display text-4xl font-medium text-foreground md:text-5xl">Visão Geral</h1>
      <p className="mt-2 text-sm text-ink-muted">{chronicle.name} — o que precisa da sua atenção esta noite.</p>

      <div className="council-stats">
        <VelvetCard>
          <Hourglass aria-hidden="true" />
          <p>{overview.pendingReview}</p>
          <span>{overview.pendingReview === 1 ? "ficha aguardando avaliação" : "fichas aguardando avaliação"}</span>
          {overview.pendingReview > 0 ? (
            <Button asChild className="mt-2 w-fit">
              <Link href="/app/conselho/fila">
                Revisar agora <ArrowRight className="size-3.5" aria-hidden="true" />
              </Link>
            </Button>
          ) : (
            <small>Tudo revisado por enquanto.</small>
          )}
        </VelvetCard>
        <VelvetCard>
          <Users aria-hidden="true" />
          <p>{overview.activeCharacters}</p>
          <span>personagens ativos</span>
        </VelvetCard>
        <VelvetCard>
          <ImageIcon aria-hidden="true" />
          <p>{overview.published}</p>
          <span>publicados na galeria</span>
        </VelvetCard>
      </div>

      <div className="council-columns">
        <section>
          <div className="flex items-center justify-between">
            <h2 className="font-display text-xl text-foreground">Fila de avaliação</h2>
            {queue.length > 3 ? (
              <Link href="/app/conselho/fila" className="link-gilded text-xs text-ink-muted">
                Ver todas ({queue.length})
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
            <Link href="/app/conselho/atividade" className="link-gilded text-xs text-ink-muted">
              Ver tudo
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
