"use client";

import { useId, useMemo, useState } from "react";
import { UserRound, X } from "lucide-react";
import { DarkgramAvatar } from "@/components/darkgram/darkgram-avatar";
import { fieldInputClassName } from "@/components/vermillion/form-field";
import { MAX_PHOTO_TAGS, type DarkgramProfile } from "@/lib/darkgram-types";
import { cn } from "@/lib/utils";

/**
 * "Marcar pessoas" ao postar. Só aparecem perfis que o autor segue — o
 * banco confere de novo ao publicar.
 */
export function PhotoTagPicker({
  following,
  selected,
  onChange,
  disabled,
}: {
  following: DarkgramProfile[];
  selected: string[];
  onChange: (ids: string[]) => void;
  disabled?: boolean;
}) {
  const inputId = useId();
  const listId = useId();
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const byId = useMemo(() => new Map(following.map((p) => [p.id, p])), [following]);
  const full = selected.length >= MAX_PHOTO_TAGS;

  const matches = useMemo(() => {
    const term = query.trim().replace(/^@/, "").toLowerCase();
    return following
      .filter((p) => !selected.includes(p.id))
      .filter((p) => !term || p.handle.includes(term) || p.displayName.toLowerCase().includes(term))
      .slice(0, 6);
  }, [following, selected, query]);

  return (
    <div>
      <label htmlFor={inputId} className="font-badge text-[0.65rem] uppercase tracking-[0.1em] text-ink-muted">
        Marcar pessoas
      </label>

      {selected.length > 0 ? (
        <ul className="mt-1.5 flex flex-wrap gap-1.5" aria-label="Pessoas marcadas">
          {selected.map((id) => {
            const p = byId.get(id);
            if (!p) return null;
            return (
              <li key={id} className="flex items-center gap-1.5 rounded-full border border-border bg-surface-wine/60 py-0.5 pr-1 pl-0.5 text-xs">
                <DarkgramAvatar profile={p} size="xs" />
                <span className="text-foreground">@{p.handle}</span>
                <button
                  type="button"
                  disabled={disabled}
                  aria-label={`Desmarcar @${p.handle}`}
                  onClick={() => onChange(selected.filter((s) => s !== id))}
                  className="inline-flex size-5 items-center justify-center rounded-full text-ink-muted hover:text-foreground"
                >
                  <X className="size-3" />
                </button>
              </li>
            );
          })}
        </ul>
      ) : null}

      {following.length === 0 ? (
        <p className="mt-1.5 text-xs text-ink-muted">Siga alguém para poder marcar na foto.</p>
      ) : (
        <div className="relative mt-1.5">
          <UserRound className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-ink-muted" aria-hidden="true" />
          <input
            id={inputId}
            role="combobox"
            aria-expanded={open && matches.length > 0}
            aria-controls={listId}
            aria-autocomplete="list"
            disabled={disabled || full}
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setOpen(true);
            }}
            onFocus={() => setOpen(true)}
            onBlur={() => window.setTimeout(() => setOpen(false), 120)}
            placeholder={full ? `Limite de ${MAX_PHOTO_TAGS} pessoas` : "Buscar quem você segue"}
            className={cn(fieldInputClassName, "pl-9")}
          />
          {open && matches.length > 0 ? (
            <ul
              id={listId}
              role="listbox"
              className="absolute inset-x-0 z-30 mt-1 max-h-64 overflow-y-auto rounded-sm border border-border bg-surface-ebony/95 p-1 shadow-[0_20px_40px_-20px_rgba(0,0,0,0.9)] backdrop-blur-md"
            >
              {matches.map((p) => (
                <li key={p.id}>
                  <button
                    type="button"
                    role="option"
                    aria-selected={false}
                    onMouseDown={(e) => e.preventDefault()}
                    onClick={() => {
                      onChange([...selected, p.id]);
                      setQuery("");
                    }}
                    className="flex w-full items-center gap-3 rounded-sm px-3 py-2 text-left hover:bg-surface-wine"
                  >
                    <DarkgramAvatar profile={p} size="sm" />
                    <span className="min-w-0">
                      <span className="block truncate text-sm text-foreground">{p.displayName}</span>
                      <span className="block truncate text-xs text-ink-muted">@{p.handle}</span>
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          ) : null}
        </div>
      )}
    </div>
  );
}
