import Link from "next/link";
import { notFound } from "next/navigation";
import { ExternalLink, Pencil } from "lucide-react";
import { Button } from "@/components/ui/button";
import { LocationDeleteButton } from "@/components/vermillion/location-delete-button";
import { LocationSheet } from "@/components/vermillion/location-sheet";
import { requireCouncilStaff } from "@/lib/council";
import { LOCATION_CATEGORIES } from "@/lib/location-categories";
import { getCouncilLocation } from "@/lib/locations";

export default async function ConselhoLocalPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const { supabase } = await requireCouncilStaff();
  const location = await getCouncilLocation(supabase, id);
  if (!location) notFound();
  const published = location.status === "published";

  return (
    <div>
      <Link href={`/app/conselho/locais?aba=${location.category}`} className="link-gilded text-sm text-ink-muted">
        Voltar aos locais
      </Link>

      <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2">
          <span
            className={
              published
                ? "inline-flex items-center rounded-full border border-ornament-gold/50 px-2.5 py-1 font-badge text-[0.6rem] uppercase tracking-[0.1em] text-ornament-gold"
                : "inline-flex items-center rounded-full border border-accent-crimson-bright/50 px-2.5 py-1 font-badge text-[0.6rem] uppercase tracking-[0.1em] text-accent-crimson-bright"
            }
          >
            {published ? "Publicado no Códice" : "Rascunho"}
          </span>
          <span className="inline-flex items-center rounded-full border border-border px-2.5 py-1 font-badge text-[0.6rem] uppercase tracking-[0.1em] text-ink-muted">
            {LOCATION_CATEGORIES[location.category].label}
            {location.area ? ` · ${location.area}` : ""}
          </span>
        </div>
        <div className="flex flex-wrap gap-2">
          {published ? (
            <Button asChild variant="outline" size="sm">
              <Link href={`/codice/locais/${location.slug}`} target="_blank">
                <ExternalLink className="size-3.5" /> Ver no Códice
              </Link>
            </Button>
          ) : null}
          <Button asChild size="sm">
            <Link href={`/app/conselho/locais/${location.id}/editar`}>
              <Pencil className="size-3.5" /> Editar
            </Link>
          </Button>
          <LocationDeleteButton locationId={location.id} name={location.name} />
        </div>
      </div>

      <div className="mt-8">
        <LocationSheet location={location}>
          <h1 className="font-display text-4xl font-medium text-foreground md:text-5xl">{location.name}</h1>
          {location.typeLabel ? <p className="mt-2 max-w-2xl text-sm text-ink-muted">{location.typeLabel}</p> : null}
        </LocationSheet>
      </div>
    </div>
  );
}
