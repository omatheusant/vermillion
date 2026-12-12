import Link from "next/link";
import { Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { LocationBrowser } from "@/components/vermillion/location-browser";
import { requireCouncilStaff } from "@/lib/council";
import { isLocationCategory } from "@/lib/location-categories";
import { getCouncilLocations } from "@/lib/locations";

export const metadata = { title: "Locais" };

export default async function ConselhoLocaisPage({ searchParams }: { searchParams: Promise<{ aba?: string }> }) {
  const { aba } = await searchParams;
  const { supabase } = await requireCouncilStaff();
  const locations = await getCouncilLocations(supabase);
  const published = locations.filter((l) => l.status === "published").length;

  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-4xl font-medium text-foreground md:text-5xl">Locais</h1>
          <p className="mt-2 text-sm text-ink-muted">
            {published} no Códice, {locations.length - published} em rascunho. Tudo aqui é público: só ficha e ambiente, sem spoilers.
          </p>
        </div>
        <Button asChild size="sm">
          <Link href="/app/conselho/locais/novo">
            <Plus className="size-3.5" /> Novo local
          </Link>
        </Button>
      </div>
      <div className="mt-8">
        <LocationBrowser locations={locations} hrefBase="/app/conselho/locais" initialCategory={aba && isLocationCategory(aba) ? aba : undefined} council />
      </div>
    </div>
  );
}
