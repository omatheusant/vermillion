"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { Search } from "lucide-react";
import { Input } from "@/components/ui/input";
import { CodexCarousel } from "./codex-carousel";
import { LocationCard, LocationSlide } from "@/components/vermillion/location-card";
import { LOCATION_CATEGORIES, LOCATION_CATEGORY_ORDER, type LocationCategory } from "@/lib/location-categories";
import type { LocationCard as LocationCardData } from "@/lib/locations";
import { cn } from "@/lib/utils";

/**
 * Locais em sub-abas (as categorias do "Guia de Locais" do Discord). Em
 * Residenciais, cada região vira um bloco com a apresentação dela e as
 * residências logo abaixo. A busca procura em todas as sub-abas.
 * Mesma peça no Códice (só publicados) e no Conselho (com rascunhos).
 */
export function LocationBrowser({
  locations,
  hrefBase,
  initialCategory,
  council = false,
}: {
  locations: LocationCardData[];
  hrefBase: string;
  initialCategory?: LocationCategory;
  council?: boolean;
}) {
  const present = useMemo(() => LOCATION_CATEGORY_ORDER.filter((c) => locations.some((l) => l.category === c)), [locations]);
  const [category, setCategory] = useState<LocationCategory>(
    initialCategory && present.includes(initialCategory) ? initialCategory : (present[0] ?? "ruas"),
  );
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState<"all" | "published" | "draft">("all");
  const href = (l: LocationCardData) => `${hrefBase}/${council ? l.id : l.slug}`;

  const q = query.trim().toLowerCase();
  const visible = locations.filter((l) => status === "all" || l.status === status);
  const searching = q !== "";
  const matches = searching
    ? visible.filter((l) => [l.name, l.typeLabel, l.area, ...l.facts.map((f) => f.value)].some((v) => (v ?? "").toLowerCase().includes(q)))
    : [];

  function selectCategory(c: LocationCategory) {
    setCategory(c);
    setQuery("");
    // Link compartilhável sem recarregar a página.
    const url = new URL(window.location.href);
    url.searchParams.set("aba", c);
    window.history.replaceState(null, "", url);
  }

  return (
    <div>
      <div className={council ? "flex flex-col gap-3 lg:flex-row lg:items-center" : "npc-filters"}>
        <label className="relative flex-1 lg:max-w-sm">
          <span className="sr-only">Buscar local, bairro ou responsável</span>
          <Search aria-hidden="true" className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-ink-muted" />
          <Input type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Buscar local, bairro ou responsável" className="pl-9" />
        </label>
        {council ? (
          <div role="group" aria-label="Filtrar por situação" className="flex gap-1.5 lg:ml-auto">
            {(
              [
                ["all", "Todos"],
                ["published", "Publicados"],
                ["draft", "Rascunhos"],
              ] as const
            ).map(([value, label]) => (
              <button
                key={value}
                type="button"
                aria-pressed={status === value}
                onClick={() => setStatus(value)}
                className={cn(
                  "rounded-full border px-3 py-1.5 text-xs transition-colors",
                  status === value ? "border-ornament-gold/60 bg-ornament-gold/10 text-foreground" : "border-border text-ink-muted hover:text-foreground",
                )}
              >
                {label}
              </button>
            ))}
          </div>
        ) : null}
      </div>

      <div className="-mx-4 mt-6 overflow-x-auto px-4 sm:mx-0 sm:px-0">
        <div role="tablist" aria-label="Categorias de locais" className="flex w-max min-w-full gap-1 border-b border-border/60">
          {present.map((c) => {
            const active = !searching && c === category;
            const count = visible.filter((l) => l.category === c && !l.isAreaOverview).length;
            return (
              <button
                key={c}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => selectCategory(c)}
                className={cn(
                  "relative inline-flex items-center gap-2 px-3.5 py-2.5 text-sm whitespace-nowrap transition-colors",
                  "after:absolute after:inset-x-0 after:-bottom-px after:h-0.5 after:bg-ornament-gold after:transition-opacity",
                  active ? "text-foreground after:opacity-100" : "text-ink-muted after:opacity-0 hover:text-foreground",
                )}
              >
                {LOCATION_CATEGORIES[c].label}
                <span className="text-xs text-ink-muted tabular">{count}</span>
              </button>
            );
          })}
        </div>
      </div>

      {searching ? (
        <SearchResults key={q} matches={matches} href={href} council={council} />
      ) : (
        <CategoryPanel key={category} category={category} locations={visible.filter((l) => l.category === category)} href={href} council={council} />
      )}
    </div>
  );
}

/** "Outros locais" vai para o fim da sub-aba. */
function byOrder(a: LocationCardData, b: LocationCardData) {
  const ao = a.name === "Outros locais" ? 1 : 0;
  const bo = b.name === "Outros locais" ? 1 : 0;
  return ao - bo || a.sortOrder - b.sortOrder || a.name.localeCompare(b.name, "pt-BR");
}

function CategoryPanel({
  category,
  locations,
  href,
  council,
}: {
  category: LocationCategory;
  locations: LocationCardData[];
  href: (l: LocationCardData) => string;
  council: boolean;
}) {
  if (locations.length === 0) {
    return <p className="mt-8 rounded-sm border border-dashed border-border/70 px-6 py-14 text-center text-sm text-ink-muted">Nenhum local nesta categoria.</p>;
  }

  const sorted = [...locations].sort(byOrder);
  const grouped = category === "residenciais" || sorted.some((l) => l.isAreaOverview);

  return (
    <div role="tabpanel" className="mt-8">
      <p className="max-w-2xl text-sm text-ink-muted">{LOCATION_CATEGORIES[category].description}</p>
      {!council && grouped && (
        <CardGrid locations={sorted.filter((l) => !l.isAreaOverview)} href={href} council={false} />
      )}
      {grouped ? (
        <div className="mt-8 space-y-16">
          {[...new Set(sorted.map((l) => l.area ?? "Outros"))].map((area) => {
            const inArea = sorted.filter((l) => (l.area ?? "Outros") === area);
            const overview = inArea.find((l) => l.isAreaOverview);
            const places = inArea.filter((l) => !l.isAreaOverview);
            const authority = overview?.facts.find((f) => f.label === "Autoridade territorial")?.value;
            return (
              <section key={area} aria-labelledby={`regiao-${slug(area)}`}>
                <div className="border-b border-border/50 pb-4">
                  <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1">
                    <h3 id={`regiao-${slug(area)}`} className="font-display text-2xl text-foreground">
                      {overview ? (
                        <Link href={href(overview)} className="hover:text-ornament-gold">
                          {area}
                        </Link>
                      ) : (
                        area
                      )}
                    </h3>
                    {authority ? (
                      <p className="text-sm text-ink-muted">
                        Autoridade territorial: <span className="text-foreground">{authority.replace(/\.$/, "")}</span>
                      </p>
                    ) : null}
                  </div>
                  {overview?.summary ? <p className="mt-2 line-clamp-3 max-w-3xl text-sm text-pretty text-ink-ivory/80">{overview.summary}</p> : null}
                  {council && overview?.status === "draft" ? <p className="mt-1 text-xs text-accent-crimson-bright">Apresentação da região em rascunho.</p> : null}
                </div>
                {council && <CardGrid locations={places} href={href} council />}
              </section>
            );
          })}
        </div>
      ) : (
        <CardGrid locations={sorted} href={href} council={council} />
      )}
    </div>
  );
}

function SearchResults({ matches, href, council }: { matches: LocationCardData[]; href: (l: LocationCardData) => string; council: boolean }) {
  return (
    <div className="mt-8">
      <p aria-live="polite" className="text-xs text-ink-muted tabular">
        {matches.length} {matches.length === 1 ? "local encontrado" : "locais encontrados"} em todas as categorias
      </p>
      {matches.length === 0 ? (
        <p className="mt-6 rounded-sm border border-dashed border-border/70 px-6 py-14 text-center text-sm text-ink-muted">Nenhum local com essa busca.</p>
      ) : (
        <div className="mt-6 space-y-12">
          {LOCATION_CATEGORY_ORDER.filter((c) => matches.some((l) => l.category === c)).map((c) => (
            <section key={c}>
              <h3 className="border-b border-border/50 pb-3 font-display text-xl text-foreground">{LOCATION_CATEGORIES[c].label}</h3>
              <CardGrid locations={matches.filter((l) => l.category === c).sort(byOrder)} href={href} council={council} />
            </section>
          ))}
        </div>
      )}
    </div>
  );
}

function CardGrid({ locations, href, council }: { locations: LocationCardData[]; href: (l: LocationCardData) => string; council: boolean }) {
  if (!council) {
    if (!locations.length) return null;
    return (
      <CodexCarousel compact label={LOCATION_CATEGORIES[locations[0].category].label}>
        {locations.map((location) => (
          <LocationSlide key={location.id} location={location} href={href(location)} />
        ))}
      </CodexCarousel>
    );
  }

  return (
    <ul className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
      {locations.map((l) => (
        <li key={l.id} className="h-full">
          <LocationCard location={l} href={href(l)} showStatus={council} />
        </li>
      ))}
    </ul>
  );
}

function slug(text: string) {
  return text
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-");
}
