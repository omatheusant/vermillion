import Link from "next/link";
import { EyeOff } from "lucide-react";
import { FeatureImage } from "@/components/vermillion/feature-image";
import type { NpcCard as NpcCardData } from "@/lib/npcs";

/**
 * Cartão de NPC: retrato 3:4, nome, cargo e clã. No Conselho mostra um
 * selo quando o NPC ainda é rascunho (invisível no Códice).
 */
export function NpcCard({ npc, href, showStatus = false }: { npc: NpcCardData; href: string; showStatus?: boolean }) {
  return (
    <Link
      href={href}
      className="group flex h-full flex-col overflow-hidden rounded-sm border border-border/70 bg-background/70 backdrop-blur-md transition-[border-color,transform] duration-300 [transition-timing-function:var(--ease-out)] hover:-translate-y-0.5 hover:border-ornament-gold/50"
    >
      <div className="relative">
        <FeatureImage
          src={npc.portraitUrl ?? ""}
          ratio="3 / 4"
          monogram={npc.name.replace(/^(Dr|Dra|Dame|Father|Lady|Lord)\.?\s+/i, "").charAt(0)}
          frame={false}
          className="rounded-none border-0 shadow-none"
          imageClassName="group-hover:scale-[1.03]"
          position="center 18%"
        />
        {showStatus && npc.status === "draft" ? (
          <span className="absolute top-3 left-3 inline-flex items-center gap-1.5 rounded-sm border border-accent-crimson-bright/50 bg-background/85 px-2 py-1 font-badge text-[0.6rem] uppercase tracking-[0.1em] text-accent-crimson-bright backdrop-blur-sm">
            <EyeOff className="size-3" aria-hidden="true" />
            Rascunho
          </span>
        ) : null}
      </div>
      {/* Altura fixa do bloco de texto (nome e cargo limitados a duas linhas
          cada, clã ancorado embaixo): todos os cards da grade ficam iguais,
          com o espaço livre no rodapé e não entre o nome e o cargo. */}
      <div className="flex h-[9.75rem] flex-col border-t border-border/60 p-4">
        <p title={npc.name} className="line-clamp-2 font-display text-xl leading-tight text-foreground">
          {npc.name}
        </p>
        {npc.role ? (
          <p title={npc.role} className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-ink-muted">
            {npc.role}
          </p>
        ) : null}
        {npc.clanName ? <p className="marginalia mt-auto truncate pt-3 text-ornament-gold/80">{npc.clanName}</p> : null}
      </div>
    </Link>
  );
}
