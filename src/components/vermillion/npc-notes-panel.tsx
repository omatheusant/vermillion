"use client";

import { NoteBoard, type NoteRow } from "@/components/vermillion/note-board";
import { NPC_NOTE_CATEGORIES, type NpcNoteCategory } from "@/lib/note-categories";
import { addNpcNoteAction, addNpcNoteEntryAction, deleteNpcNoteAction } from "@/lib/npc-actions";

/** Notas dos narradores sobre o NPC — npc_notes é staff-only na RLS. */
export function NpcNotesPanel({ npcId, notes }: { npcId: string; notes: NoteRow<NpcNoteCategory>[] }) {
  return (
    <NoteBoard
      notes={notes}
      categories={NPC_NOTE_CATEGORIES}
      defaultCategory="general"
      heading="Notas dos narradores"
      privacyLabel="Só o Conselho vê. Nunca aparecem no Códice."
      bodyPlaceholder="Ex.: deve um favor a Fulano, sabe onde fica o refúgio de Beltrano, ficha: Dominação 3..."
      onAddNote={(input) => addNpcNoteAction(npcId, input)}
      onAddEntry={(noteId, body) => addNpcNoteEntryAction(npcId, noteId, body)}
      onDeleteNote={(noteId) => deleteNpcNoteAction(npcId, noteId)}
    />
  );
}
