import type { Metadata } from "next";
import { LoreDivider } from "@/components/vermillion/lore-divider";
import { NpcBrowser } from "@/components/vermillion/npc-browser";
import { getPublishedNpcs } from "@/lib/npcs";

export const metadata: Metadata = {
  title: "NPCs",
  description: "Os vampiros e mortais que movem a noite de Vermillion.",
};

/** Só NPCs publicados, e só as colunas públicas (src/lib/npcs.ts). */
export default async function NpcsPage() {
  const npcs = await getPublishedNpcs();

  return (
    <section aria-labelledby="npcs-titulo">
      <div className="mb-8 max-w-2xl">
        <h2 id="npcs-titulo" className="title-display text-3xl md:text-4xl">
          NPCs
        </h2>
        <p className="mt-3 text-pretty text-ink-muted">
          A Corte, os senhores dos domínios, os representantes dos clãs e os mortais que os jogadores podem encontrar
          pela cidade.
        </p>
      </div>

      {npcs.length === 0 ? (
        <div className="rounded-sm border border-dashed border-border/70 px-6 py-20 text-center">
          <LoreDivider className="mx-auto mb-8 max-w-xs" />
          <p className="font-display text-2xl text-foreground">Nenhum registro aberto ainda</p>
          <p className="mx-auto mt-3 max-w-md text-pretty text-sm text-ink-muted">
            O Conselho ainda não liberou nenhum NPC para consulta.
          </p>
        </div>
      ) : (
        <NpcBrowser npcs={npcs} hrefBase="/codice/npcs" />
      )}
    </section>
  );
}
