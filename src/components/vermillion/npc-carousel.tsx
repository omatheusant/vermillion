import { CodexCarousel } from "./codex-carousel";
import { NPC_GROUPS, type NpcGroup } from "@/lib/npc-groups";
import type { NpcCard as Npc } from "@/lib/npcs";
import { NpcCard } from "./npc-card";

export function NpcCarousel({ group, npcs, hrefBase, resetKey }: { group: NpcGroup; npcs: Npc[]; hrefBase: string; resetKey: string }) {
  const { label, description } = NPC_GROUPS[group];
  return (
    <CodexCarousel label={label} resetKey={resetKey} heading={<><h3 id={`grupo-${group}`}>{label}</h3><p>{description}</p></>}>
      {npcs.map((npc) => (
        <NpcCard key={npc.id} npc={npc} href={`${hrefBase}/${npc.slug}`} />
      ))}
    </CodexCarousel>
  );
}
