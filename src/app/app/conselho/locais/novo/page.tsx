import Link from "next/link";
import { LocationForm } from "@/components/vermillion/location-form";
import { requireCouncilStaff } from "@/lib/council";
import { getLocationAreas } from "@/lib/locations";

export const metadata = { title: "Novo local" };

export default async function NovoLocalPage() {
  const { supabase } = await requireCouncilStaff();
  const areas = await getLocationAreas(supabase);

  return (
    <div>
      <Link href="/app/conselho/locais" className="link-gilded text-sm text-ink-muted">
        Voltar aos locais
      </Link>
      <h1 className="mt-4 font-display text-4xl font-medium text-foreground md:text-5xl">Novo local</h1>
      <p className="mt-2 max-w-2xl text-sm text-ink-muted">
        O cadastro aparece no Códice para os jogadores: ficha, imagens e uma descrição do ambiente, sem spoilers.
      </p>
      <div className="mt-8">
        <LocationForm
          areas={areas}
          initial={{
            id: null,
            name: "",
            typeLabel: "",
            category: "estabelecimentos",
            area: "",
            summary: "",
            quote: "",
            facts: [
              { label: "Localização", value: "" },
              { label: "Autoridade territorial", value: "" },
              { label: "Horário", value: "" },
              { label: "Acesso", value: "" },
            ],
            status: "draft",
            sortOrder: 0,
            cover: null,
            gallery: [],
          }}
        />
      </div>
    </div>
  );
}
