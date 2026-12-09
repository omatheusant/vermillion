"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { ChevronDown, ChevronUp, Plus, X } from "lucide-react";
import { VelvetCard } from "@/components/vermillion/velvet-card";
import { Button } from "@/components/ui/button";
import { fieldInputClassName } from "@/components/vermillion/form-field";
import { cn } from "@/lib/utils";
import type { NoteCategoryDef } from "@/lib/note-categories";

export interface NoteEntryRow {
  id: string;
  body: string;
  authorUsername: string;
  created_at: string;
}

export interface NoteRow<TCategory extends string> {
  id: string;
  category: TCategory;
  title: string | null;
  body: string;
  authorUsername: string;
  created_at: string;
  entries: NoteEntryRow[];
}

interface ActionResult {
  error?: string;
}

/**
 * Quadro de notas em cards, com categoria colorida (ícone + label,
 * nunca só cor) e thread de atualizações por nota — cada card é um
 * "caso" (pacto, investigação, ocorrência de comportamento) que staff
 * abre e vai complementando com entradas novas, sem sobrescrever o que
 * já foi escrito. Reaproveitado nas notas de ficha e de jogador, só
 * trocando o mapa de categorias e as actions.
 */
export function NoteBoard<TCategory extends string>({
  notes,
  categories,
  defaultCategory,
  heading,
  privacyLabel,
  bodyPlaceholder,
  onAddNote,
  onAddEntry,
  onDeleteNote,
}: {
  notes: NoteRow<TCategory>[];
  categories: Record<TCategory, NoteCategoryDef>;
  defaultCategory: TCategory;
  heading: string;
  privacyLabel: string;
  bodyPlaceholder: string;
  onAddNote: (input: { category: TCategory; title: string; body: string }) => Promise<ActionResult>;
  onAddEntry: (noteId: string, body: string) => Promise<ActionResult>;
  onDeleteNote: (noteId: string) => Promise<ActionResult>;
}) {
  const router = useRouter();
  const [isAdding, setIsAdding] = useState(false);
  const [category, setCategory] = useState<TCategory>(defaultCategory);
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [expandedId, setExpandedId] = useState<string>();
  const [entryDraft, setEntryDraft] = useState("");
  const [error, setError] = useState<string>();
  const [isPending, startTransition] = useTransition();

  function handleAddNote() {
    startTransition(async () => {
      const result = await onAddNote({ category, title, body });
      if (result.error) {
        setError(result.error);
        return;
      }
      setTitle("");
      setBody("");
      setCategory(defaultCategory);
      setError(undefined);
      setIsAdding(false);
      router.refresh();
    });
  }

  function handleDeleteNote(noteId: string) {
    startTransition(async () => {
      const result = await onDeleteNote(noteId);
      if (result.error) {
        setError(result.error);
        return;
      }
      router.refresh();
    });
  }

  function handleAddEntry(noteId: string) {
    startTransition(async () => {
      const result = await onAddEntry(noteId, entryDraft);
      if (result.error) {
        setError(result.error);
        return;
      }
      setEntryDraft("");
      setError(undefined);
      router.refresh();
    });
  }

  return (
    <div>
      <div className="flex items-center justify-between">
        <div>
          <h2 className="font-display text-xl text-foreground">{heading}</h2>
          <p className="mt-1 text-xs text-ink-muted">{privacyLabel}</p>
        </div>
        {!isAdding ? (
          <Button type="button" variant="outline" size="sm" onClick={() => setIsAdding(true)}>
            <Plus className="size-3.5" /> Nova nota
          </Button>
        ) : null}
      </div>

      {isAdding ? (
        <VelvetCard className="mt-4 space-y-3">
          <div className="flex flex-wrap gap-2">
            {(Object.keys(categories) as TCategory[]).map((key) => {
              const def = categories[key];
              const Icon = def.icon;
              const selected = category === key;
              return (
                <button
                  key={key}
                  type="button"
                  onClick={() => setCategory(key)}
                  aria-pressed={selected}
                  className={cn(
                    "flex items-center gap-1.5 rounded-full border px-2.5 py-1 font-badge text-[0.65rem] uppercase tracking-[0.08em] transition-colors",
                    selected ? `${def.className} bg-surface-wine ring-1 ring-inset ring-current` : "border-border text-ink-muted hover:border-ornament-gold/40"
                  )}
                >
                  <Icon className="size-3.5" aria-hidden="true" />
                  {def.label}
                </button>
              );
            })}
          </div>
          <input
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Título (opcional)"
            className={fieldInputClassName}
          />
          <textarea
            value={body}
            onChange={(e) => setBody(e.target.value)}
            rows={3}
            placeholder={bodyPlaceholder}
            className={`${fieldInputClassName} resize-none`}
          />
          {error ? <p className="text-sm text-accent-crimson-bright">{error}</p> : null}
          <div className="flex gap-2">
            <Button type="button" size="sm" disabled={isPending || body.trim().length === 0} onClick={handleAddNote}>
              Salvar nota
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => {
                setIsAdding(false);
                setTitle("");
                setBody("");
                setCategory(defaultCategory);
                setError(undefined);
              }}
            >
              Cancelar
            </Button>
          </div>
        </VelvetCard>
      ) : null}

      {notes.length === 0 && !isAdding ? (
        <p className="mt-4 text-sm text-ink-muted">Nenhuma nota registrada ainda.</p>
      ) : (
        <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {notes.map((note) => {
            const def = categories[note.category];
            const Icon = def.icon;
            const isExpanded = expandedId === note.id;

            return (
              <VelvetCard
                key={note.id}
                className={cn("flex flex-col text-sm", isExpanded && "sm:col-span-2 lg:col-span-3")}
              >
                <div className="flex items-start justify-between gap-2">
                  <span
                    className={cn(
                      "inline-flex items-center gap-1.5 rounded-full border px-2 py-0.5 font-badge text-[0.6rem] uppercase tracking-[0.08em]",
                      def.className
                    )}
                  >
                    <Icon className="size-3" aria-hidden="true" />
                    {def.label}
                  </span>
                  <button
                    type="button"
                    onClick={() => handleDeleteNote(note.id)}
                    disabled={isPending}
                    className="shrink-0 text-ink-muted hover:text-accent-crimson-bright disabled:opacity-50"
                    aria-label="Remover nota"
                  >
                    <X className="size-4" />
                  </button>
                </div>

                {note.title ? <p className="mt-2 font-display text-base text-foreground">{note.title}</p> : null}

                <p className={cn("mt-1 whitespace-pre-wrap text-ink-muted", !isExpanded && "line-clamp-3")}>
                  {note.body}
                </p>

                <p className="mt-3 text-[0.7rem] text-ink-muted/70">
                  {note.authorUsername} · {new Date(note.created_at).toLocaleString("pt-BR")}
                </p>

                <button
                  type="button"
                  onClick={() => setExpandedId(isExpanded ? undefined : note.id)}
                  className="mt-3 inline-flex items-center gap-1 self-start text-xs text-ink-muted hover:text-foreground"
                >
                  {isExpanded ? <ChevronUp className="size-3.5" /> : <ChevronDown className="size-3.5" />}
                  {isExpanded ? "Recolher" : note.entries.length > 0 ? `Ver detalhes (${note.entries.length})` : "Ver detalhes"}
                </button>

                {isExpanded ? (
                  <div className="mt-3 space-y-2 border-t border-border/50 pt-3">
                    {note.entries.map((entry) => (
                      <div key={entry.id} className="rounded-sm bg-surface-ebony/60 p-2.5">
                        <p className="whitespace-pre-wrap text-foreground">{entry.body}</p>
                        <p className="mt-1 text-[0.7rem] text-ink-muted/70">
                          {entry.authorUsername} · {new Date(entry.created_at).toLocaleString("pt-BR")}
                        </p>
                      </div>
                    ))}

                    <textarea
                      value={entryDraft}
                      onChange={(e) => setEntryDraft(e.target.value)}
                      rows={2}
                      placeholder="Adicionar atualização..."
                      className={`${fieldInputClassName} resize-none`}
                    />
                    <Button
                      type="button"
                      size="sm"
                      disabled={isPending || entryDraft.trim().length === 0}
                      onClick={() => handleAddEntry(note.id)}
                    >
                      Adicionar
                    </Button>
                  </div>
                ) : null}
              </VelvetCard>
            );
          })}
        </div>
      )}
    </div>
  );
}
