"use client";

import { useId, useMemo, useState } from "react";
import { MapPin, X } from "lucide-react";
import { fieldInputClassName } from "@/components/vermillion/form-field";
import { MAX_LOCATION_NAME, type TaggableLocation } from "@/lib/darkgram-types";
import { isLocationCategory, LOCATION_CATEGORIES, LOCATION_CATEGORY_ORDER } from "@/lib/location-categories";
import { cn } from "@/lib/utils";

export type PickedLocation = { id: string; name: string } | { name: string } | null;

/**
 * "Adicionar local" ao postar, como no Instagram: escolhe um local do
 * Códice (vira link) ou usa o que foi digitado como nome livre.
 */
export function LocationPicker({
  locations,
  value,
  onChange,
  disabled,
}: {
  locations: TaggableLocation[];
  value: PickedLocation;
  onChange: (value: PickedLocation) => void;
  disabled?: boolean;
}) {
  const inputId = useId();
  const listId = useId();
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);

  const term = query.trim();
  // Todos os locais do Códice, agrupados pela sub-aba; a busca ignora acentos.
  const matches = useMemo(() => {
    const t = normalize(term);
    const found = t ? locations.filter((l) => normalize(l.name).includes(t) || normalize(l.hint ?? "").includes(t)) : locations;
    const rank = (c: string) => (isLocationCategory(c) ? LOCATION_CATEGORY_ORDER.indexOf(c) : 99);
    return [...found].sort((a, b) => rank(a.category) - rank(b.category) || a.name.localeCompare(b.name, "pt-BR"));
  }, [locations, term]);
  const exact = matches.some((l) => normalize(l.name) === normalize(term));

  function pick(next: PickedLocation) {
    onChange(next);
    setQuery("");
    setOpen(false);
  }

  return (
    <div>
      <label htmlFor={inputId} className="font-badge text-[0.65rem] uppercase tracking-[0.1em] text-ink-muted">
        Local
      </label>
      {value ? (
        <div className="mt-1.5 flex items-center gap-2 rounded-sm border border-border bg-surface-wine/40 px-3 py-2 text-sm">
          <MapPin className="size-4 shrink-0 text-ornament-gold" aria-hidden="true" />
          <span className="min-w-0 flex-1 truncate text-foreground">{value.name}</span>
          {"id" in value ? <span className="shrink-0 text-xs text-ink-muted">do Códice</span> : null}
          <button
            type="button"
            disabled={disabled}
            aria-label="Remover local"
            onClick={() => onChange(null)}
            className="inline-flex size-6 items-center justify-center rounded-full text-ink-muted hover:text-foreground"
          >
            <X className="size-3.5" />
          </button>
        </div>
      ) : (
        <div className="relative mt-1.5">
          <MapPin className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-ink-muted" aria-hidden="true" />
          <input
            id={inputId}
            role="combobox"
            aria-expanded={open}
            aria-controls={listId}
            aria-autocomplete="list"
            disabled={disabled}
            value={query}
            maxLength={MAX_LOCATION_NAME}
            onChange={(e) => {
              setQuery(e.target.value);
              setOpen(true);
            }}
            onFocus={() => setOpen(true)}
            onBlur={() => window.setTimeout(() => setOpen(false), 120)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && term) {
                e.preventDefault();
                const first = matches[0];
                const hit = matches.find((l) => normalize(l.name) === normalize(term)) ?? (matches.length === 1 ? first : undefined);
                pick(hit ? { id: hit.id, name: hit.name } : { name: term });
              }
            }}
            placeholder="Opcional. Um local do Códice ou qualquer lugar"
            className={cn(fieldInputClassName, "pl-9")}
          />
          {open && (matches.length > 0 || term) ? (
            <ul
              id={listId}
              role="listbox"
              className="absolute inset-x-0 z-30 mt-1 max-h-80 overflow-y-auto rounded-sm border border-border bg-surface-ebony/95 p-1 shadow-[0_20px_40px_-20px_rgba(0,0,0,0.9)] backdrop-blur-md"
            >
              {matches.map((l, i) => (
                <li key={l.id}>
                  {i === 0 || matches[i - 1].category !== l.category ? (
                    <p role="presentation" className="px-3 pt-2.5 pb-1 font-badge text-[0.6rem] uppercase tracking-[0.12em] text-ink-muted">
                      {isLocationCategory(l.category) ? LOCATION_CATEGORIES[l.category].label : "Outros"}
                    </p>
                  ) : null}
                  <button
                    type="button"
                    role="option"
                    aria-selected={false}
                    onMouseDown={(e) => e.preventDefault()}
                    onClick={() => pick({ id: l.id, name: l.name })}
                    className="flex w-full items-center gap-3 rounded-sm px-3 py-2 text-left hover:bg-surface-wine"
                  >
                    <MapPin className="size-4 shrink-0 text-ornament-gold" aria-hidden="true" />
                    <span className="min-w-0">
                      <span className="block truncate text-sm text-foreground">{l.name}</span>
                      {l.hint ? <span className="block truncate text-xs text-ink-muted">{l.hint}</span> : null}
                    </span>
                  </button>
                </li>
              ))}
              {term && !exact ? (
                <li>
                  <button
                    type="button"
                    role="option"
                    aria-selected={false}
                    onMouseDown={(e) => e.preventDefault()}
                    onClick={() => pick({ name: term })}
                    className="flex w-full items-center gap-3 rounded-sm px-3 py-2 text-left text-sm text-ink-muted hover:bg-surface-wine hover:text-foreground"
                  >
                    <MapPin className="size-4 shrink-0" aria-hidden="true" />
                    Usar “{term}”
                  </button>
                </li>
              ) : null}
            </ul>
          ) : null}
        </div>
      )}
    </div>
  );
}

function normalize(text: string) {
  return text
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .trim();
}
