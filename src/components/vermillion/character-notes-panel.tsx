"use client";

import { NoteBoard, type NoteRow } from "@/components/vermillion/note-board";
import { CHARACTER_NOTE_CATEGORIES, type CharacterNoteCategory } from "@/lib/note-categories";
import { addCharacterNoteAction, addCharacterNoteEntryAction, deleteCharacterNoteAction } from "@/lib/council-actions";

/**
 * Notas de ficha — eventos de RP (pactos, investigações, conflitos)
 * organizados como cards por categoria, com thread de atualizações.
 * Nunca visíveis ao dono do personagem (RLS restringe a staff).
 */
export function CharacterNotesPanel({
  chronicleId,
  characterId,
  notes,
}: {
  chronicleId: string;
  characterId: string;
  notes: NoteRow<CharacterNoteCategory>[];
}) {
  return (
    <NoteBoard
      notes={notes}
      categories={CHARACTER_NOTE_CATEGORIES}
      defaultCategory="general"
      heading="Notas da ficha"
      privacyLabel="Privadas — nunca visíveis ao dono do personagem."
      bodyPlaceholder="O que aconteceu? Ex.: fez um pacto com Fulano, está sob investigação de Beltrano..."
      onAddNote={(input) => addCharacterNoteAction(chronicleId, characterId, input)}
      onAddEntry={(noteId, body) => addCharacterNoteEntryAction(chronicleId, characterId, noteId, body)}
      onDeleteNote={(noteId) => deleteCharacterNoteAction(noteId, characterId)}
    />
  );
}
