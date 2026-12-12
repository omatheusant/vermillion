import Link from "next/link";
import { notFound } from "next/navigation";
import { LocationForm } from "@/components/vermillion/location-form";
import { requireCouncilStaff } from "@/lib/council";
import { getCouncilLocation, getLocationAreas } from "@/lib/locations";

export default async function EditarLocalPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const { supabase } = await requireCouncilStaff();
  const [location, areas] = await Promise.all([getCouncilLocation(supabase, id), getLocationAreas(supabase)]);
  if (!location) notFound();

  return (
    <div>
      <Link href={`/app/conselho/locais/${location.id}`} className="link-gilded text-sm text-ink-muted">
        Voltar para {location.name}
      </Link>
      <h1 className="mt-4 font-display text-4xl font-medium text-foreground md:text-5xl">Editar {location.name}</h1>
      <div className="mt-8">
        <LocationForm
          areas={areas}
          initial={{
            id: location.id,
            name: location.name,
            typeLabel: location.typeLabel ?? "",
            category: location.category,
            area: location.area ?? "",
            summary: location.summary ?? "",
            quote: location.quote ?? "",
            facts: location.facts,
            status: location.status,
            sortOrder: location.sortOrder,
            cover: location.coverPath && location.coverUrl ? { path: location.coverPath, url: location.coverUrl } : null,
            gallery: location.galleryPaths.map((path, i) => ({ path, url: location.galleryUrls[i] ?? "" })),
          }}
        />
      </div>
    </div>
  );
}
