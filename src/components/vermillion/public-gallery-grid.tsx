"use client";

import { useMemo, useState } from "react";
import { Search } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { DossierCard } from "@/components/vermillion/dossier-card";
import { LINEAGE_LABELS } from "@/lib/v5-labels";
import type { PublicCharacterCard } from "@/lib/public-gallery";

export function PublicGalleryGrid({ characters }: { characters: PublicCharacterCard[] }) {
  const [search, setSearch] = useState("");
  const [clanFilter, setClanFilter] = useState<string>("all");

  const clanOptions = useMemo(() => {
    const seen = new Map<string, string>();
    for (const c of characters) {
      if (c.clanId && c.clanName) seen.set(c.clanId, c.clanName);
    }
    return [...seen.entries()].sort((a, b) => a[1].localeCompare(b[1], "pt-BR"));
  }, [characters]);

  const query = search.trim().toLowerCase();
  const filtered = characters.filter((c) => {
    const matchesClan = clanFilter === "all" || c.clanId === clanFilter || c.lineage === clanFilter;
    const matchesSearch =
      query.length === 0 || c.name.toLowerCase().includes(query) || (c.concept ?? "").toLowerCase().includes(query);
    return matchesClan && matchesSearch;
  });

  return (
    <div>
      <div className="gallery-filters">
        <label className="relative min-w-0">
          <span className="sr-only">Buscar por nome ou conceito</span>
          <Search aria-hidden="true" className="pointer-events-none absolute top-1/2 left-3 z-10 size-4 -translate-y-1/2 text-ink-muted" />
          <Input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Buscar por nome ou conceito"
            className="pl-9"
          />
        </label>
        <Select value={clanFilter} onValueChange={setClanFilter}>
          <SelectTrigger aria-label="Filtrar por clã" className="w-full">
            <SelectValue />
          </SelectTrigger>
          <SelectContent position="popper" className="gallery-options">
            <SelectItem value="all">Todos os clãs</SelectItem>
            {clanOptions.map(([id, name]) => (
              <SelectItem key={id} value={id}>
                {name}
              </SelectItem>
            ))}
            <SelectItem value="caitiff">Caitiff</SelectItem>
            <SelectItem value="thin_blood">Sangue-Ralo</SelectItem>
          </SelectContent>
        </Select>
        <p aria-live="polite" className="text-right text-sm text-[#ccc] tabular-nums">
          {filtered.length} {filtered.length === 1 ? "personagem" : "personagens"}
        </p>
      </div>

      {filtered.length === 0 ? (
        <div className="mt-10 rounded-sm border border-dashed border-border/70 px-6 py-16 text-center">
          <p className="font-display text-2xl text-foreground">Nenhum nome neste registro.</p>
          <p className="mt-2 text-sm text-ink-muted">
            {characters.length === 0
              ? "Ninguém publicou um personagem ainda. O primeiro nome pode ser o seu."
              : "Tente outro nome, outro conceito ou limpe o filtro de clã."}
          </p>
        </div>
      ) : (
        <div className="gallery-grid">
          {filtered.map((character) => (
            <DossierCard
              key={character.id}
              className="gallery-card"
              href={`/codice/condenados/${character.slug}`}
              name={character.name}
              portraitUrl={character.portraitUrl}
              concept={character.concept}
              lineage={[
                character.lineage === "clan" ? character.clanName : LINEAGE_LABELS[character.lineage],
                character.apparentAge ? `${character.apparentAge} anos aparentes` : null,
              ]
                .filter(Boolean)
                .join(", ")}
              footer={character.ownerUsername ? `por @${character.ownerUsername}` : null}
            />
          ))}
        </div>
      )}
    </div>
  );
}
