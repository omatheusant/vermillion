"use server";

import { revalidatePath } from "next/cache";
import { requireUser } from "@/lib/characters";
import { getSubmissionIssues, getOwnedCharacterOrNotFound, getCharacterDetails, getCharacterSkills, specialtyRows, creationSettings } from "@/lib/wizard";
import { commitCreation } from "@/lib/creation-commit";
import { z } from "zod";
import { clanDisciplines, getClanCatalog } from "@/lib/wizard";
import { SKILL_PRESETS, ATTRIBUTE_IDS, MAX_GENERATION } from "@/domain/v5/types";
import { specialties, skillsSchema, creationSchema, readCreation, picksSchema, calendar, type BasePick, type Creation, type Specialty } from "@/domain/v5/creation";
import { huntEffects, eligible, predators } from "@/domain/v5/predators";
import { mapRpcError } from "@/lib/rpc-error";
import {
  validateAdvantages,
  type AttributeDots,
  type SkillDots,
  type SkillPreset,
  type AdvantagePick,
  type CharacterLineage,
  type ValidationIssue,
} from "@/domain/v5";

export interface StepActionState {
  error?: string;
  version?: number;
}

export async function saveIdentityStepAction(
  characterId: string,
  expectedVersion: number,
  input: {
    name: string;
    socialName: string;
    realName: string;
    apparentAge: number | null;
    nationality: string;
    occupation: string;
    concept: string;
    ambition: string;
    desire: string;
  },
): Promise<StepActionState> {
  if (input.name.trim().length === 0) return { error: "Nome completo é obrigatório." };

  const { supabase } = await requireUser();
  if (typeof input.realName !== "string" || input.realName.trim().length > 160)
    return { error: "Informe um nome real de até 160 caracteres." };
  const { data, error } = await supabase.rpc("save_wizard_identity", {
    p_real_name: input.realName.trim(),
    p_character_id: characterId,
    p_expected_version: expectedVersion,
    p_name: input.name.trim(),
    p_social_name: input.socialName || undefined,
    p_apparent_age: input.apparentAge ?? undefined,
    p_nationality: input.nationality || undefined,
    p_occupation: input.occupation || undefined,
    p_concept: input.concept.trim(),
    p_ambition: input.ambition || undefined,
    p_desire: input.desire || undefined,
  });

  if (error) return { error: mapRpcError(error) };
  revalidatePath(`/app/personagens/${characterId}`);
  return { version: data?.version };
}

export type Sect = "camarilla" | "sabbat" | "independent";

export async function saveLineageStepAction(
  characterId: string,
  expectedVersion: number,
  input: {
    lineage: CharacterLineage;
    clanId: string | null;
    publicClanId: string | null;
    suspectSect: string | null;
    sireName: string;
    embraceDate: string | null;
    birthDate: string;
    declared: string;
    sect: Sect | null;
  },
): Promise<StepActionState> {
  const { supabase, character } = await getOwnedCharacterOrNotFound(characterId);
  const settings = await creationSettings(supabase, character.chronicle_id);
  const dates = calendar(input.birthDate, input.embraceDate ?? "", input.declared, settings.reference);
  if (dates.error) return { error: dates.error };
  const clans = new Set((await getClanCatalog(supabase)).map(c => c.id));
  if (input.clanId && !clans.has(input.clanId)) return { error: "Clã inválido." };
  if (input.publicClanId && (input.lineage === "clan" || !clans.has(input.publicClanId)))
    return { error: "Clã público inválido." };
  const { data, error } = await supabase.rpc("save_character_lineage", {
    p_character_id: characterId,
    p_expected_version: expectedVersion,
    p_lineage: input.lineage,
    p_clan_id: input.clanId ?? undefined,
    p_public_clan_id: input.publicClanId ?? undefined,
    p_suspect_sect: input.lineage === "caitiff" ? input.suspectSect?.trim() || undefined : undefined,
    p_sire_name: input.sireName || undefined,
    p_embrace_date: input.embraceDate ?? undefined,
    p_birth_date: input.birthDate || undefined,
    p_embrace_age: input.declared ? Number(input.declared) : undefined,
    p_sect: input.sect ?? undefined,
  });

  if (error) return { error: mapRpcError(error) };
  revalidatePath(`/app/personagens/${characterId}/editar/[etapa]`, "page");
  return { version: data?.version };
}

export async function saveAttributesStepAction(
  characterId: string,
  expectedVersion: number,
  attributes: AttributeDots[],
): Promise<StepActionState> {
  if (attributes.some(a => !ATTRIBUTE_IDS.includes(a.attributeId) || !Number.isInteger(a.value))) return { error: "Atributo inválido." };

  const { supabase } = await requireUser();
  const { data, error } = await supabase.rpc("save_character_attributes", {
    p_character_id: characterId,
    p_expected_version: expectedVersion,
    p_attributes: attributes.map((a) => ({ attribute_id: a.attributeId, value: a.value })),
  });

  if (error) return { error: mapRpcError(error) };
  revalidatePath(`/app/personagens/${characterId}/editar/[etapa]`, "page");
  return { version: data?.version };
}

export async function saveSkillsStepAction(
  characterId: string,
  expectedVersion: number,
  preset: SkillPreset,
  skills: SkillDots[],
  specializations: Specialty[],
): Promise<StepActionState> {
  const parsed = skillsSchema.safeParse({ skills, specs: specializations });
  if (!parsed.success || !SKILL_PRESETS.includes(preset)) return { error: "Revise as Habilidades e origens." };
  const { supabase, character, user } = await getOwnedCharacterOrNotFound(characterId);
  const [{ specializations: rows }, details] = await Promise.all([
    getCharacterSkills(supabase, characterId), getCharacterDetails(supabase, characterId),
  ]);
  const paid = specialtyRows(rows).filter(s => s.origin === "xp");
  const { specs } = parsed.data;
  if (specs.some(s => s.origin === "xp")) {
    const { specialty } = huntEffects(readCreation(details?.creation_choices).hunt, character.clan_id, 1, character.lineage === "thin_blood");
    const report = specialties(skills, [...paid,...specs], specialty);
    if (report.issues.length) return { error: report.issues[0] };
  }
  return commitCreation(characterId,user.id,expectedVersion,4,{ ...parsed.data, preset });
}

export async function saveDisciplinesStepAction(
  characterId: string,
  expectedVersion: number,
  picks: BasePick[],
  choices: Creation,
  alchemy: { level: number; note: string },
  reviewed: boolean,
): Promise<StepActionState> {
  const { character, user, supabase } = await getOwnedCharacterOrNotFound(characterId);
  if (character.lineage === "thin_blood") {
    if (!z.int().min(0).max(3).safeParse(alchemy.level).success || typeof alchemy.note !== "string")
      return { error: "Alquimia inválida." };
    return commitCreation(characterId,user.id,expectedVersion,5,{
      picks: [{ disciplineId: "thin_blood_alchemy", value: alchemy.level, notes: alchemy.note }],
      choices: { ...readCreation(null), saved: creationSchema.parse(choices).saved }, reviewed: reviewed === true,
    });
  }
  const parsed = creationSchema.safeParse(choices);
  const allowed = await clanDisciplines(supabase,character.clan_id);
  if (!parsed.success || !picksSchema.safeParse(picks).success ||
    picks.some(d => d.disciplineId === "thin_blood_alchemy" || (character.lineage === "clan" && !allowed.includes(d.disciplineId))) ||
    new Set(picks.map(d => d.value)).size !== picks.length ||
    new Set(picks.map(d => d.disciplineId)).size !== picks.length)
    return { error: "Escolhas de criação inválidas." };
  const { hunt } = parsed.data;
  const predator = predators.find(p => p.id === hunt.type);
  if (predator && hunt.discipline && !eligible(predator, character.clan_id).some(d => d === hunt.discipline))
    return { error: "Revise a Disciplina do predador." };
  return commitCreation(characterId,user.id,expectedVersion,5,{ picks, choices: parsed.data, reviewed: reviewed === true });
}

export async function saveAdvantagesStepAction(
  characterId: string,
  expectedVersion: number,
  merits: (AdvantagePick & { kind: "merit" | "background"; refId: string | null; customLabel: string | null })[],
  flaws: (AdvantagePick & { refId: string | null; customLabel: string | null })[],
): Promise<StepActionState> {
  const { supabase, character } = await getOwnedCharacterOrNotFound(characterId);
  const { budget } = await creationSettings(supabase, character.chronicle_id);
  const issues = validateAdvantages(merits, flaws, budget);
  if (issues.length > 0) return { error: issues[0].message };
  const { data, error } = await supabase.rpc("save_character_advantages", {
    p_character_id: characterId,
    p_expected_version: expectedVersion,
    p_merits: merits.map((m) => ({ kind: m.kind, ref_id: m.refId ?? "", custom_label: m.customLabel ?? "", dots: m.dots, source: m.source })),
    p_flaws: flaws.map((f) => ({ ref_id: f.refId ?? "", custom_label: f.customLabel ?? "", dots: f.dots, source: f.source })),
  });

  if (error) return { error: mapRpcError(error) };
  revalidatePath(`/app/personagens/${characterId}/editar/[etapa]`, "page");
  return { version: data?.version };
}

export async function saveHumanityStepAction(
  characterId: string,
  expectedVersion: number,
  convictions: { clientId: string; label: string; position: number }[],
  touchstones: { convictionClientId: string; name: string; bond: string; meaning: string; status: string; isPrivate: boolean }[],
): Promise<StepActionState> {

  const { supabase } = await requireUser();
  const { data, error } = await supabase.rpc("save_character_humanity", {
    p_character_id: characterId,
    p_expected_version: expectedVersion,
    p_convictions: convictions.map((c) => ({ client_id: c.clientId, label: c.label, position: c.position })),
    p_touchstones: touchstones.map((t) => ({
      conviction_client_id: t.convictionClientId,
      name: t.name,
      bond: t.bond,
      meaning: t.meaning,
      status: t.status,
      is_private: t.isPrivate,
    })),
  });

  if (error) return { error: mapRpcError(error) };
  revalidatePath(`/app/personagens/${characterId}/editar/[etapa]`, "page");
  return { version: data?.version };
}

export async function saveStoryStepAction(
  characterId: string,
  expectedVersion: number,
  input: {
    generation: string;
    resonance: string;
    features: string;
    appearance: string;
    personality: string;
    publicStory: string;
    humanHistory: string;
    embraceAccount: string;
    afterEmbrace: string;
    havenNotes: string;
    relationships: string;
    possessions: string;
    privateNotes: string;
  },
): Promise<StepActionState> {
  const { supabase } = await requireUser();
  const generation = input.generation ? Number(input.generation) : undefined;
  if (generation !== undefined && (!Number.isInteger(generation) || generation < 1 || generation > MAX_GENERATION))
    return { error: `Informe uma geração entre 1 e ${MAX_GENERATION}.` };
  const { data, error } = await supabase.rpc("save_sheet_story", {
    p_generation: generation,
    p_resonance: input.resonance,
    p_features: input.features,
    p_character_id: characterId,
    p_expected_version: expectedVersion,
    p_appearance: input.appearance || undefined,
    p_personality: input.personality || undefined,
    p_public_story: input.publicStory.trim() || undefined,
    p_human_history: input.humanHistory || undefined,
    p_embrace_account: input.embraceAccount || undefined,
    p_after_embrace: input.afterEmbrace || undefined,
    p_haven_notes: input.havenNotes || undefined,
    p_relationships: input.relationships || undefined,
    p_possessions: input.possessions || undefined,
    p_private_notes: input.privateNotes || undefined,
  });

  if (error) return { error: mapRpcError(error) };
  revalidatePath(`/app/personagens/${characterId}/editar/[etapa]`, "page");
  return { version: data?.version };
}

export interface SubmitForReviewState {
  issues: ValidationIssue[];
  error?: string;
  submitted?: boolean;
}

/**
 * Revalida tudo no servidor (defesa em profundidade, ADR 0007) antes de
 * chamar submit_character_for_review — o client já mostra a mesma
 * checklist, mas o servidor nunca confia só nisso.
 */
export async function submitForReviewAction(characterId: string, expectedVersion: number): Promise<SubmitForReviewState> {
  const { supabase, user } = await getOwnedCharacterOrNotFound(characterId);

  const result = await getSubmissionIssues(supabase, characterId);
  if (result.version !== expectedVersion) return { issues: [], error: "A ficha mudou. Recarregue e confira antes de enviar." };
  if (!result.valid) {
    return { issues: result.issues };
  }

  const { error } = await commitCreation(characterId, user.id, result.version, 9, {});
  if (error) return { issues: [], error };

  revalidatePath(`/app/personagens/${characterId}`);
  revalidatePath("/app/personagens");
  return { issues: [], submitted: true };
}

export async function saveProfileAction(characterId: string, version: number, occupation: string, story: string) {
  const { supabase } = await requireUser();
  const { data, error } = await supabase.rpc("update_character_profile", {
    p_character_id: characterId, p_expected_version: version, p_occupation: occupation.trim(), p_public_story: story.trim(),
  });
  if (error) return { error: mapRpcError(error) };
  revalidatePath("/codice/condenados/[slug]", "page");
  revalidatePath(`/app/personagens/${characterId}`);
  return { version: data };
}
