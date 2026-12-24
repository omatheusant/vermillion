import { published } from "@/lib/codex-images-server";
import { illustrated } from "@/lib/codex-images";
import type { Metadata } from "next";
import { Suspense } from "react";
import "./portraits.css";
import { NpcBrowser } from "@/components/vermillion/npc-browser";
import { getPublishedNpcs } from "@/lib/npcs";

export const metadata: Metadata = {
  title: "NPCs",
  description: "Os vampiros e mortais que movem a noite de Vermillion.",
};

/** Só NPCs publicados, e só as colunas públicas (src/lib/npcs.ts). */
export default function NpcsPage() {
  return (
    <section className="codex-npcs" aria-labelledby="npcs-titulo">
      <div className="npc-intro">
        <h2 id="npcs-titulo">
          NPCs
        </h2>
        <p>
          A Corte, os senhores dos domínios, os representantes dos clãs e os mortais que os jogadores podem encontrar
          pela cidade.
        </p>
      </div>

      <Suspense fallback={<p role="status" className="min-h-[70svh] text-center text-ink-muted">Carregando NPCs…</p>}>
        <PublishedNpcs />
      </Suspense>
    </section>
  );
}

async function PublishedNpcs() {
  const [records, resolve] = await Promise.all([getPublishedNpcs(), published("npcs")]);
  const npcs = records.map(record => illustrated(record, resolve));
  if (npcs.length) return <NpcBrowser npcs={npcs} hrefBase="/codice/npcs" />;

  return (
    <div className="rounded-sm border border-dashed border-border/70 px-6 py-20 text-center">
      <p className="font-display text-2xl text-foreground">Nenhum registro aberto ainda</p>
      <p className="mx-auto mt-3 max-w-md text-pretty text-sm text-ink-muted">
        O Conselho ainda não liberou nenhum NPC para consulta.
      </p>
    </div>
  );
}
