"use client";

import { NoteBoard, type NoteRow } from "@/components/vermillion/note-board";
import { PLAYER_NOTE_CATEGORIES, type PlayerNoteCategory } from "@/lib/note-categories";
import { addPlayerNoteAction, addPlayerNoteEntryAction, deletePlayerNoteAction } from "@/lib/council-actions";

/**
 * Notas de jogador — comportamento e moderação (não eventos de RP, ver
 * character-notes-panel.tsx), organizadas como cards por categoria,
 * com thread de atualizações. Nunca visíveis ao próprio jogador.
 */
export function PlayerNotesPanel({
  chronicleId,
  subjectUserId,
  notes,
}: {
  chronicleId: string;
  subjectUserId: string;
  notes: NoteRow<PlayerNoteCategory>[];
}) {
  return (
    <NoteBoard
      notes={notes}
      categories={PLAYER_NOTE_CATEGORIES}
      defaultCategory="observation"
      heading="Notas de staff"
      privacyLabel="Privadas — nunca visíveis para este jogador."
      bodyPlaceholder="Combinados, histórico de comportamento, avisos para a próxima sessão..."
      onAddNote={(input) => addPlayerNoteAction(chronicleId, subjectUserId, input)}
      onAddEntry={(noteId, body) => addPlayerNoteEntryAction(chronicleId, subjectUserId, noteId, body)}
      onDeleteNote={(noteId) => deletePlayerNoteAction(noteId, subjectUserId)}
    />
  );
}
