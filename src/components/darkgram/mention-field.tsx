"use client";

import { useEffect, useId, useRef, useState } from "react";
import { DarkgramAvatar } from "@/components/darkgram/darkgram-avatar";
import { suggestMentionsAction } from "@/lib/darkgram-actions";
import { cn } from "@/lib/utils";

type Suggestion = Awaited<ReturnType<typeof suggestMentionsAction>>[number];

/** @ em digitação logo antes do cursor (mesma regra das menções no banco). */
const PARTIAL = /(^|[^\p{L}\p{N}_.@#])@([\p{L}\p{N}_.]{0,30})$/u;

/**
 * Campo de texto (input ou textarea) que sugere perfis ao digitar "@".
 * Setas escolhem, Enter/Tab completam, Esc fecha.
 */
export function MentionField({
  value,
  onChange,
  multiline = false,
  className,
  ...rest
}: {
  value: string;
  onChange: (value: string) => void;
  multiline?: boolean;
  className?: string;
} & Omit<React.InputHTMLAttributes<HTMLInputElement> & React.TextareaHTMLAttributes<HTMLTextAreaElement>, "value" | "onChange">) {
  const listId = useId();
  const ref = useRef<HTMLInputElement & HTMLTextAreaElement>(null);
  const [query, setQuery] = useState<string | null>(null);
  const [items, setItems] = useState<Suggestion[]>([]);
  const [index, setIndex] = useState(0);

  useEffect(() => {
    if (query === null) return;
    let cancelled = false;
    const timer = window.setTimeout(async () => {
      const found = await suggestMentionsAction(query);
      if (!cancelled) {
        setItems(found);
        setIndex(0);
      }
    }, 140);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [query]);

  function detect(text: string, caret: number) {
    const match = text.slice(0, caret).match(PARTIAL);
    setQuery(match ? match[2] : null);
    if (!match) setItems([]);
  }

  function complete(s: Suggestion) {
    const el = ref.current;
    const caret = el?.selectionStart ?? value.length;
    const before = value.slice(0, caret).replace(PARTIAL, (_m, lead) => `${lead}@${s.handle} `);
    const next = before + value.slice(caret);
    onChange(next);
    setQuery(null);
    setItems([]);
    requestAnimationFrame(() => {
      el?.focus();
      el?.setSelectionRange(before.length, before.length);
    });
  }

  const open = query !== null && items.length > 0;
  const shared = {
    ref,
    value,
    role: "combobox" as const,
    "aria-expanded": open,
    "aria-controls": listId,
    "aria-autocomplete": "list" as const,
    onChange: (e: React.ChangeEvent<HTMLInputElement & HTMLTextAreaElement>) => {
      onChange(e.target.value);
      detect(e.target.value, e.target.selectionStart ?? e.target.value.length);
    },
    onKeyDown: (e: React.KeyboardEvent) => {
      if (!open) return;
      if (e.key === "ArrowDown") {
        e.preventDefault();
        setIndex((i) => (i + 1) % items.length);
      } else if (e.key === "ArrowUp") {
        e.preventDefault();
        setIndex((i) => (i - 1 + items.length) % items.length);
      } else if (e.key === "Enter" || e.key === "Tab") {
        e.preventDefault();
        complete(items[index]);
      } else if (e.key === "Escape") {
        setQuery(null);
        setItems([]);
      }
    },
    onBlur: () => window.setTimeout(() => setQuery(null), 150),
    className,
  };

  return (
    <div className="relative min-w-0 flex-1">
      {multiline ? <textarea {...rest} {...shared} /> : <input {...rest} {...shared} />}
      {open ? (
        <ul
          id={listId}
          role="listbox"
          className="absolute left-0 z-50 mt-1 max-h-64 w-full min-w-56 overflow-y-auto rounded-sm border border-border bg-surface-ebony/97 p-1 shadow-[0_20px_40px_-20px_rgba(0,0,0,0.9)] backdrop-blur-md"
        >
          {items.map((s, i) => (
            <li key={s.id} role="option" aria-selected={i === index}>
              <button
                type="button"
                onMouseDown={(e) => {
                  e.preventDefault();
                  complete(s);
                }}
                className={cn("flex w-full items-center gap-2.5 rounded-sm px-2.5 py-1.5 text-left", i === index ? "bg-surface-wine" : "hover:bg-surface-wine/60")}
              >
                <DarkgramAvatar profile={s} size="xs" />
                <span className="min-w-0">
                  <span className="block truncate text-sm text-foreground">@{s.handle}</span>
                  <span className="block truncate text-xs text-ink-muted">{s.displayName}</span>
                </span>
              </button>
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}
