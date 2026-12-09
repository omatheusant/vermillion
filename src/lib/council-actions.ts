"use server";

import { revalidatePath } from "next/cache";
import { requireUser } from "@/lib/characters";
import type { Json } from "@/lib/supabase/database.types";

export interface CouncilActionState {
  error?: string;
  success?: boolean;
}

function mapError(error: { message: string }): string {
  return error.message || "Não foi possível completar a ação.";
}

export async function approveCharacterAction(characterId: string, comment: string): Promise<CouncilActionState> {
  const { supabase } = await requireUser();
  const { error } = await supabase.rpc("approve_character", {
    p_character_id: characterId,
    p_comment: comment || undefined,
  });
  if (error) return { error: mapError(error) };

  revalidatePath("/app/conselho");
  revalidatePath(`/app/personagens/${characterId}`);
  return { success: true };
}

export async function requestChangesAction(characterId: string, comment: string): Promise<CouncilActionState> {
  if (comment.trim().length === 0) {
    return { error: "Comentário é obrigatório para solicitar ajustes." };
  }

  const { supabase } = await requireUser();
  const { error } = await supabase.rpc("request_character_changes", {
    p_character_id: characterId,
    p_comment: comment,
  });
  if (error) return { error: mapError(error) };

  revalidatePath("/app/conselho");
  revalidatePath(`/app/personagens/${characterId}`);
  return { success: true };
}

export async function grantNarratorPowerAction(
  characterId: string,
  input: { disciplineId: string; customName: string; customLevel: number; customSummary: string; sourceReference: string },
): Promise<CouncilActionState> {
  const { supabase } = await requireUser();
  const { error } = await supabase.rpc("grant_narrator_power", {
    p_character_id: characterId,
    p_discipline_id: input.disciplineId,
    p_custom_name: input.customName,
    p_custom_level: input.customLevel,
    p_custom_summary: input.customSummary,
    p_source_reference: input.sourceReference,
  });
  if (error) return { error: mapError(error) };

  revalidatePath("/app/conselho");
  return { success: true };
}

export async function staffArchiveCharacterAction(characterId: string, justification: string): Promise<CouncilActionState> {
  if (justification.trim().length === 0) {
    return { error: "Justificativa é obrigatória para arquivar como staff." };
  }

  const { supabase } = await requireUser();
  const { error } = await supabase.rpc("staff_archive_character", {
    p_character_id: characterId,
    p_justification: justification,
  });
  if (error) return { error: mapError(error) };

  revalidatePath("/app/conselho");
  revalidatePath(`/app/personagens/${characterId}`);
  return { success: true };
}

export async function setMemberRoleAction(
  chronicleId: string,
  userId: string,
  role: "player" | "storyteller" | "admin",
): Promise<CouncilActionState> {
  const { supabase } = await requireUser();
  const { error } = await supabase.rpc("set_member_role", {
    p_chronicle_id: chronicleId,
    p_user_id: userId,
    p_role: role,
  });
  if (error) return { error: mapError(error) };

  revalidatePath("/app/conselho");
  return { success: true };
}

export async function addPlayerNoteAction(
  chronicleId: string,
  subjectUserId: string,
  input: { category: "praise" | "warning" | "observation"; title: string; body: string },
): Promise<CouncilActionState> {
  if (input.body.trim().length === 0) {
    return { error: "A nota não pode ficar vazia." };
  }

  const { supabase, user } = await requireUser();
  const { error } = await supabase.from("player_notes").insert({
    chronicle_id: chronicleId,
    subject_user_id: subjectUserId,
    author_id: user.id,
    category: input.category,
    title: input.title.trim() || null,
    body: input.body,
  });
  if (error) return { error: mapError(error) };

  revalidatePath(`/app/conselho/jogadores/${subjectUserId}`);
  return { success: true };
}

export async function addPlayerNoteEntryAction(
  chronicleId: string,
  subjectUserId: string,
  noteId: string,
  body: string,
): Promise<CouncilActionState> {
  if (body.trim().length === 0) {
    return { error: "A atualização não pode ficar vazia." };
  }

  const { supabase, user } = await requireUser();
  const { error } = await supabase
    .from("player_note_entries")
    .insert({ chronicle_id: chronicleId, note_id: noteId, author_id: user.id, body });
  if (error) return { error: mapError(error) };

  revalidatePath(`/app/conselho/jogadores/${subjectUserId}`);
  return { success: true };
}

export async function deletePlayerNoteAction(noteId: string, subjectUserId: string): Promise<CouncilActionState> {
  const { supabase } = await requireUser();
  const { error } = await supabase.from("player_notes").delete().eq("id", noteId);
  if (error) return { error: mapError(error) };

  revalidatePath(`/app/conselho/jogadores/${subjectUserId}`);
  return { success: true };
}

export async function addCharacterNoteAction(
  chronicleId: string,
  characterId: string,
  input: { category: "alliance" | "threat" | "investigation" | "general"; title: string; body: string },
): Promise<CouncilActionState> {
  if (input.body.trim().length === 0) {
    return { error: "A nota não pode ficar vazia." };
  }

  const { supabase, user } = await requireUser();
  const { error } = await supabase.from("character_notes").insert({
    chronicle_id: chronicleId,
    character_id: characterId,
    author_id: user.id,
    category: input.category,
    title: input.title.trim() || null,
    body: input.body,
  });
  if (error) return { error: mapError(error) };

  revalidatePath(`/app/conselho/${characterId}`);
  return { success: true };
}

export async function addCharacterNoteEntryAction(
  chronicleId: string,
  characterId: string,
  noteId: string,
  body: string,
): Promise<CouncilActionState> {
  if (body.trim().length === 0) {
    return { error: "A atualização não pode ficar vazia." };
  }

  const { supabase, user } = await requireUser();
  const { error } = await supabase
    .from("character_note_entries")
    .insert({ chronicle_id: chronicleId, note_id: noteId, author_id: user.id, body });
  if (error) return { error: mapError(error) };

  revalidatePath(`/app/conselho/${characterId}`);
  return { success: true };
}

export async function deleteCharacterNoteAction(noteId: string, characterId: string): Promise<CouncilActionState> {
  const { supabase } = await requireUser();
  const { error } = await supabase.from("character_notes").delete().eq("id", noteId);
  if (error) return { error: mapError(error) };

  revalidatePath(`/app/conselho/${characterId}`);
  return { success: true };
}

export async function updateChronicleSettingsAction(
  chronicleId: string,
  settings: Record<string, unknown>,
): Promise<CouncilActionState> {
  const { supabase } = await requireUser();
  const { error } = await supabase
    .from("chronicles")
    .update({ settings: settings as NonNullable<Json> })
    .eq("id", chronicleId);
  if (error) return { error: mapError(error) };

  revalidatePath("/app/conselho");
  return { success: true };
}
