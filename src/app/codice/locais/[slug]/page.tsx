import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { GothicShell } from "@/components/vermillion/gothic-shell";
import { LocationCard } from "@/components/vermillion/location-card";
import { LocationSheet } from "@/components/vermillion/location-sheet";
import { LOCATION_CATEGORIES } from "@/lib/location-categories";
import { getPublishedLocationBySlug, getPublishedLocationsInArea } from "@/lib/locations";

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const location = await getPublishedLocationBySlug(slug);
  if (!location) return { title: "Local não encontrado" };
  return { title: location.name, description: location.typeLabel ?? `Um local da Londres de Vermillion.` };
}

/** Página pública de um local. Regiões listam as residências; residências mostram as vizinhas. */
export default async function LocationPublicPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const location = await getPublishedLocationBySlug(slug);
  if (!location) notFound();

  const inArea = location.area ? await getPublishedLocationsInArea(location.area) : [];
  const neighbors = inArea.filter((l) => l.id !== location.id && !l.isAreaOverview);
  const overview = location.isAreaOverview ? null : inArea.find((l) => l.isAreaOverview);
  const category = LOCATION_CATEGORIES[location.category];

  return (
    <GothicShell>
      <div className="mx-auto max-w-6xl px-4 pt-12 pb-24 sm:px-6 md:pt-20">
        <nav aria-label="Trilha" className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-ink-muted">
          <Link href="/codice/locais" className="link-gilded">
            Locais
          </Link>
          <span aria-hidden="true">/</span>
          <Link href={`/codice/locais?aba=${location.category}`} className="link-gilded">
            {category.label}
          </Link>
          {overview ? (
            <>
              <span aria-hidden="true">/</span>
              <Link href={`/codice/locais/${overview.slug}`} className="link-gilded">
                {overview.name}
              </Link>
            </>
          ) : null}
        </nav>

        <div className="mt-10">
          <LocationSheet location={location}>
            <h1 className="title-display text-5xl md:text-6xl">{location.name}</h1>
            {location.typeLabel ? <p className="mt-4 max-w-2xl text-pretty text-lg text-ink-muted">{location.typeLabel}</p> : null}
          </LocationSheet>
        </div>

        {neighbors.length > 0 ? (
          <section aria-labelledby="na-regiao" className="mt-20">
            <h2 id="na-regiao" className="border-b border-border/50 pb-3 font-display text-2xl text-foreground">
              {location.isAreaOverview ? `Residências em ${location.name}` : `Também em ${location.area}`}
            </h2>
            <ul className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
              {neighbors.map((l) => (
                <li key={l.id} className="h-full">
                  <LocationCard location={l} href={`/codice/locais/${l.slug}`} />
                </li>
              ))}
            </ul>
          </section>
        ) : null}
      </div>
    </GothicShell>
  );
}
