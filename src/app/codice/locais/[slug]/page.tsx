import { published } from "@/lib/codex-images-server";
import { illustrated } from "@/lib/codex-images";
import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { GothicShell } from "@/components/vermillion/gothic-shell";
import { LocationCard } from "@/components/vermillion/location-card";
import { Cinzel } from "next/font/google";
import { ChevronLeft } from "lucide-react";
import { AltarAtmosphere } from "@/components/vermillion/altar-atmosphere";
import { PlaceGallery } from "./place-gallery";
import { LOCATION_CATEGORIES } from "@/lib/location-categories";
import { getPublishedLocationBySlug, getPublishedLocationsInArea } from "@/lib/locations";

import "../../condenados/[slug]/profile.css";
import "./place.css";

const cinzel = Cinzel({ subsets: ["latin"], variable: "--portrait-initial" });

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const location = await getPublishedLocationBySlug(slug);
  if (!location) return { title: "Local não encontrado" };
  return { title: location.name, description: location.typeLabel ?? `Um local da Londres de Vermillion.` };
}

/** Página pública de um local. Regiões listam as residências; residências mostram as vizinhas. */
export default async function LocationPublicPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const [record, resolve] = await Promise.all([getPublishedLocationBySlug(slug), published("locais")]);
  if (!record) notFound();
  const location = illustrated(record, resolve);

  const inArea = location.area ? await getPublishedLocationsInArea(location.area) : [];
  const neighbors = inArea.filter((l) => l.id !== location.id && !l.isAreaOverview);
  const overview = location.isAreaOverview ? null : inArea.find((l) => l.isAreaOverview);
  const category = LOCATION_CATEGORIES[location.category];

  const photos = Array.from(new Set([location.coverUrl, ...location.galleryUrls].filter((url): url is string => !!url)));
  const facts = [...location.facts];
  if (location.area && !location.isAreaOverview && !facts.some((fact) => fact.label === "Localização" || fact.value === location.area)) {
    facts.unshift({ label: "Localização", value: location.area });
  }

  return (
    <GothicShell>
      <AltarAtmosphere />
      <article className={`public-dossier place-dossier ${cinzel.variable}`}>
        <nav aria-label="Trilha" className="flex flex-wrap items-center gap-x-4 gap-y-2">
          <Link href={`/codice/locais?aba=${location.category}`} title={category.label}>
            <ChevronLeft size={17} aria-hidden /> Voltar para Locais
          </Link>
          {overview && <Link href={`/codice/locais/${overview.slug}`}>{overview.name}</Link>}
        </nav>

        <div className="public-dossier-grid">
          <PlaceGallery key={location.id} photos={photos} name={location.name} />
          <div className="public-details">
            <p className="public-label">Local</p>
            <h1>{location.name}</h1>
            {location.typeLabel && <p className="place-type">{location.typeLabel}</p>}
            {facts.length > 0 && (
              <dl className="public-clan">
                {facts.map(({ label, value }, index) => (
                  <div key={index} className={value.length > 80 ? "col-span-full" : undefined}>
                    <dt>{label}</dt>
                    <dd>{value}</dd>
                  </div>
                ))}
              </dl>
            )}
            {(location.quote || location.summary) && (
              <div className="place-story">
                <div className="place-rule" aria-hidden><span /></div>
                {location.quote && <blockquote>“{location.quote}”</blockquote>}
                {location.summary && <p>{location.summary}</p>}
              </div>
            )}
          </div>
        </div>

        {neighbors.length > 0 ? (
          <section aria-labelledby="na-regiao" className="mt-20">
            <h2 id="na-regiao" className="border-b border-border/50 pb-3 font-display text-2xl text-foreground">
              {location.isAreaOverview ? `Residências em ${location.name}` : `Também em ${location.area}`}
            </h2>
            <ul className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
              {neighbors.map((l) => (
                <li key={l.id} className="h-full">
                  <LocationCard location={illustrated(l, resolve)} href={`/codice/locais/${l.slug}`} />
                </li>
              ))}
            </ul>
          </section>
        ) : null}
      </article>
    </GothicShell>
  );
}
