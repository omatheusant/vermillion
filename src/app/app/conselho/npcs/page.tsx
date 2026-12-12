import Link from "next/link";
import { Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { NpcBrowser } from "@/components/vermillion/npc-browser";
import { requireCouncilStaff } from "@/lib/council";
import { getCouncilNpcs } from "@/lib/npcs";

export default async function ConselhoNpcsPage() {
  const { supabase } = await requireCouncilStaff();
  const npcs = await getCouncilNpcs(supabase);
  const published = npcs.filter((n) => n.status === "published").length;

  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-4xl font-medium text-foreground md:text-5xl">NPCs</h1>
          <p className="mt-2 text-sm text-ink-muted">
            {published} no Códice, {npcs.length - published} em rascunho. As notas e as seções dos narradores nunca
            saem do Conselho.
          </p>
        </div>
        <Button asChild size="sm">
          <Link href="/app/conselho/npcs/novo">
            <Plus className="size-3.5" /> Novo NPC
          </Link>
        </Button>
      </div>
      <div className="mt-8">
        <NpcBrowser npcs={npcs} hrefBase="/app/conselho/npcs" council />
      </div>
    </div>
  );
}
