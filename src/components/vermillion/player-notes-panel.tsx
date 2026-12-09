"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { X } from "lucide-react";
import { VelvetCard } from "@/components/vermillion/velvet-card";
import { Button } from "@/components/ui/button";
import { addPlayerNoteAction, deletePlayerNoteAction } from "@/lib/council-actions";

export interface PlayerNoteRow {
  id: string;
  body: string;
  authorUsername: string;
  created_at: string;
}

/**
 * Notas privadas de staff sobre um jogador (player_notes) — nunca
 * visíveis ao próprio jogador (RLS restringe a staff da crônica).
 * Pensado para histórico de jogo, acordos e avisos entre narradores.
 */
export function PlayerNotesPanel({
  chronicleId,
  subjectUserId,
  notes,
}: {
  chronicleId: string;
  subjectUserId: string;
  notes: PlayerNoteRow[];
}) {
  const router = useRouter();
  const [body, setBody] = useState("");
  const [error, setError] = useState<string>();
  const [isPending, startTransition] = useTransition();

  function handleAdd() {
    startTransition(async () => {
      const result = await addPlayerNoteAction(chronicleId, subjectUserId, body);
      if (result.error) {
        setError(result.error);
        return;
      }
      setBody("");
      setError(undefined);
      router.refresh();
    });
  }

  function handleDelete(noteId: string) {
    startTransition(async () => {
      const result = await deletePlayerNoteAction(noteId, subjectUserId);
      if (result.error) {
        setError(result.error);
        return;
      }
      router.refresh();
    });
  }

  return (
    <div>
      <label className="block">
        <span className="font-badge text-[0.65rem] uppercase tracking-[0.1em] text-ink-muted">Nova nota</span>
        <textarea
          value={body}
          onChange={(e) => setBody(e.target.value)}
          rows={3}
          placeholder="Combinados, histórico de jogo, avisos para a próxima sessão..."
          className="mt-1 w-full resize-none rounded-sm border border-border bg-background px-3 py-2 text-sm text-foreground"
        />
      </label>

      {error ? <p className="mt-2 text-sm text-accent-crimson-bright">{error}</p> : null}

      <Button type="button" size="sm" className="mt-2" disabled={isPending || body.trim().length === 0} onClick={handleAdd}>
        Adicionar nota
      </Button>

      <div className="mt-6 space-y-3">
        {notes.length === 0 ? (
          <p className="text-sm text-ink-muted">Nenhuma nota registrada ainda.</p>
        ) : (
          notes.map((note) => (
            <VelvetCard key={note.id} className="text-sm">
              <div className="flex items-start justify-between gap-3">
                <p className="whitespace-pre-wrap text-foreground">{note.body}</p>
                <button
                  type="button"
                  onClick={() => handleDelete(note.id)}
                  disabled={isPending}
                  className="shrink-0 text-ink-muted hover:text-accent-crimson-bright disabled:opacity-50"
                  aria-label="Remover nota"
                >
                  <X className="size-4" />
                </button>
              </div>
              <p className="mt-2 text-[0.7rem] text-ink-muted/70">
                {note.authorUsername} · {new Date(note.created_at).toLocaleString("pt-BR")}
              </p>
            </VelvetCard>
          ))
        )}
      </div>
    </div>
  );
}
