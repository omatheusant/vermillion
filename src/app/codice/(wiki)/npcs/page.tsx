import type { Metadata } from "next";
import { LoreDivider } from "@/components/vermillion/lore-divider";

export const metadata: Metadata = {
  title: "NPCs",
  description: "Os personagens da narração de Vermillion.",
};

/**
 * Vazia por decisão do usuário (2026-12-11): o catálogo do bot de
 * narração (`narration_npcs`) é só da staff e não vira conteúdo público.
 * A aba ganha registros quando o Conselho tiver um cadastro próprio de
 * NPCs para a wiki.
 */
export default function NpcsPage() {
  return (
    <section aria-labelledby="npcs-titulo">
      <div className="max-w-2xl">
        <h2 id="npcs-titulo" className="title-display text-3xl md:text-4xl">
          NPCs
        </h2>
        <p className="mt-3 text-pretty text-ink-muted">
          Os vampiros, mortais e criaturas que os narradores colocam no caminho dos jogadores.
        </p>
      </div>
      <div className="mt-10 rounded-sm border border-dashed border-border/70 px-6 py-20 text-center">
        <LoreDivider className="mx-auto mb-8 max-w-xs" />
        <p className="font-display text-2xl text-foreground">Nenhum registro aberto ainda</p>
        <p className="mx-auto mt-3 max-w-md text-pretty text-sm text-ink-muted">
          O Conselho ainda não liberou nenhum NPC para consulta. Quem você encontrar nas narrações aparece aqui
          quando for revelado.
        </p>
      </div>
    </section>
  );
}
