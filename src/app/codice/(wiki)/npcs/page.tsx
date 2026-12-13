import type { Metadata } from "next";
import { Cinzel } from "next/font/google";
import "./portraits.css";
import { NpcBrowser } from "@/components/vermillion/npc-browser";
import { getPublishedNpcs } from "@/lib/npcs";

const cinzel = Cinzel({ subsets: ["latin"] });

export const metadata: Metadata = {
  title: "NPCs",
  description: "Os vampiros e mortais que movem a noite de Vermillion.",
};

/** Só NPCs publicados, e só as colunas públicas (src/lib/npcs.ts). */
export default async function NpcsPage() {
  const npcs = await getPublishedNpcs();

  return (
    <section className="codex-npcs" aria-labelledby="npcs-titulo">
      <style>{`.codex-wiki:has(.codex-npcs) { --npc-title: ${cinzel.style.fontFamily}; }`}</style>
      <div className="npc-intro">
        <h2 id="npcs-titulo">
          NPCs
        </h2>
        <p>
          A Corte, os senhores dos domínios, os representantes dos clãs e os mortais que os jogadores podem encontrar
          pela cidade.
        </p>
      </div>

      {npcs.length === 0 ? (
        <div className="rounded-sm border border-dashed border-border/70 px-6 py-20 text-center">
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
