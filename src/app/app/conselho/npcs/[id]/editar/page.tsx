import Link from "next/link";
import { notFound } from "next/navigation";
import { NpcForm } from "@/components/vermillion/npc-form";
import { requireCouncilStaff } from "@/lib/council";
import { getClanOptions, getCouncilNpc } from "@/lib/npcs";

export const metadata = { title: "Editar NPC" };

export default async function EditarNpcPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const { supabase } = await requireCouncilStaff();
  const [npc, clans] = await Promise.all([getCouncilNpc(supabase, id), getClanOptions(supabase)]);
  if (!npc) notFound();

  return (
    <div>
      <Link href={`/app/conselho/npcs/${npc.id}`} className="link-gilded text-sm text-ink-muted">
        Voltar para {npc.name}
      </Link>
      <h1 className="mt-4 font-display text-4xl font-medium text-foreground md:text-5xl">Editar {npc.name}</h1>
      <div className="mt-8">
        <NpcForm
          clans={clans}
          initial={{
            id: npc.id,
            name: npc.name,
            role: npc.role ?? "",
            group: npc.group,
            clanId: npc.clanId ?? "",
            domain: npc.domain ?? "",
            quote: npc.quote ?? "",
            status: npc.status,
            sortOrder: npc.sortOrder,
            publicSections: npc.sections,
            privateSections: npc.privateSections,
            portrait: npc.portraitPath && npc.portraitUrl ? { path: npc.portraitPath, url: npc.portraitUrl } : null,
            vampirePortrait:
              npc.vampirePortraitPath && npc.vampirePortraitUrl
                ? { path: npc.vampirePortraitPath, url: npc.vampirePortraitUrl }
                : null,
            gallery: npc.galleryPaths.map((path, i) => ({ path, url: npc.galleryUrls[i] ?? "" })),
          }}
        />
      </div>
    </div>
  );
}
