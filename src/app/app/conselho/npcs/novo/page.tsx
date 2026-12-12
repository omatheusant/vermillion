import Link from "next/link";
import { NpcForm } from "@/components/vermillion/npc-form";
import { requireCouncilStaff } from "@/lib/council";
import { getClanOptions } from "@/lib/npcs";

export const metadata = { title: "Novo NPC" };

export default async function NovoNpcPage() {
  const { supabase } = await requireCouncilStaff();
  const clans = await getClanOptions(supabase);

  return (
    <div>
      <Link href="/app/conselho/npcs" className="link-gilded text-sm text-ink-muted">
        Voltar aos NPCs
      </Link>
      <h1 className="mt-4 font-display text-4xl font-medium text-foreground md:text-5xl">Novo NPC</h1>
      <p className="mt-2 max-w-2xl text-sm text-ink-muted">
        A identidade, as imagens e as seções marcadas como públicas aparecem no Códice. Seções dos narradores e notas
        ficam só aqui.
      </p>
      <div className="mt-8">
        <NpcForm
          clans={clans}
          initial={{
            id: null,
            name: "",
            role: "",
            group: "outros",
            clanId: "",
            domain: "",
            quote: "",
            status: "draft",
            sortOrder: 0,
            publicSections: [
              { title: "Personalidade", body: "" },
              { title: "Influência e Reputação", body: "" },
            ],
            privateSections: [{ title: "História", body: "" }],
            portrait: null,
            vampirePortrait: null,
            gallery: [],
          }}
        />
      </div>
    </div>
  );
}
