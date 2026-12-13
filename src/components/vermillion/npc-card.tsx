import Image from "next/image";
import Link from "next/link";
import { EyeOff } from "lucide-react";
import { FeatureImage } from "@/components/vermillion/feature-image";
import type { NpcCard as NpcCardData } from "@/lib/npcs";

/**
 * No Conselho: retrato 3:4 (a arte vampírica surge no hover), clã como
 * selo sobre a arte, nome e cargo numa linha cada — todos os cartões da
 * grade têm exatamente a mesma altura, sem vão entre os textos. O texto
 * completo do cargo fica no `title` e na página do NPC.
 */
export function NpcCard({ npc, href, showStatus = false }: { npc: NpcCardData; href: string; showStatus?: boolean }) {
  if (!showStatus) {
    const portrait = npc.portraitUrl ?? npc.vampirePortraitUrl;
    return (
      <Link href={href} className="npc-art">
        <span className="npc-photo">
          {portrait ? (
            <Image src={portrait} alt="" fill unoptimized />
          ) : (
            <span className="npc-initial" aria-hidden="true">{npc.name.charAt(0)}</span>
          )}
        </span>
        <span className="npc-caption">
          <span title={npc.name}>{npc.name}</span>
          {npc.role && <span className="npc-role" title={npc.role}>{npc.role}</span>}
          {npc.clanName && <span className="sr-only">{npc.clanName}</span>}
        </span>
      </Link>
    );
  }

  return (
    <Link
      href={href}
      className="group flex h-full flex-col overflow-hidden rounded-sm border border-border/70 bg-background/70 backdrop-blur-md transition-[border-color,transform] duration-300 [transition-timing-function:var(--ease-out)] hover:-translate-y-0.5 hover:border-ornament-gold/50"
    >
      <div className="relative">
        <FeatureImage
          src={npc.portraitUrl ?? ""}
          hoverSrc={npc.vampirePortraitUrl}
          ratio="3 / 4"
          monogram={npc.name.replace(/^(Dr|Dra|Dame|Father|Lady|Lord)\.?\s+/i, "").charAt(0)}
          frame={false}
          className="rounded-none border-0 shadow-none"
          position="center 18%"
        />
        {showStatus && npc.status === "draft" ? (
          <span className="absolute top-3 left-3 inline-flex items-center gap-1.5 rounded-sm border border-accent-crimson-bright/50 bg-background/85 px-2 py-1 font-badge text-[0.6rem] uppercase tracking-[0.1em] text-accent-crimson-bright backdrop-blur-sm">
            <EyeOff className="size-3" aria-hidden="true" />
            Rascunho
          </span>
        ) : null}
        {npc.clanName ? (
          <span className="absolute bottom-3 left-3 max-w-[calc(100%-1.5rem)] truncate rounded-sm border border-ornament-gold/40 bg-background/80 px-2 py-1 font-badge text-[0.6rem] uppercase tracking-[0.12em] text-ornament-gold backdrop-blur-sm">
            {npc.clanName}
          </span>
        ) : null}
      </div>
      <div className="border-t border-border/60 px-4 py-3">
        <p title={npc.name} className="truncate font-display text-lg leading-snug text-foreground">
          {npc.name}
        </p>
        <p title={npc.role ?? undefined} className="mt-0.5 min-h-[1lh] truncate text-xs leading-relaxed text-ink-muted">
          {npc.role}
        </p>
      </div>
    </Link>
  );
}
