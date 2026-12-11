import { ReviewQueueList } from "@/components/vermillion/review-queue-list";
import { requireCouncilStaff, getReviewQueue } from "@/lib/council";

export default async function ConselhoFilaPage() {
  const { supabase, chronicle } = await requireCouncilStaff();
  const queue = await getReviewQueue(supabase, chronicle.id);

  return (
    <div>
      <h1 className="font-display text-4xl font-medium text-foreground md:text-5xl">Fila de Avaliação</h1>
      <p className="mt-2 text-sm text-ink-muted">
        {queue.length === 0
          ? "Nada pendente — tudo revisado."
          : `${queue.length} ${queue.length === 1 ? "ficha aguardando" : "fichas aguardando"} sua decisão, por ordem de envio.`}
      </p>
      <div className="mt-6">
        <ReviewQueueList items={queue} emptyLabel="Nenhum personagem aguardando avaliação no momento." />
      </div>
    </div>
  );
}
