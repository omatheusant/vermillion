import { advantageName } from "@/domain/v5/advantages-guide";
import { calendar, readCreation, resolveCreation, specialties, type Specialty } from "@/domain/v5/creation";
import { normalize, type Points } from "@/domain/v5/predators";
import { clans } from "@/domain/v5/catalog";
import { SKILL_PRESETS } from "@/domain/v5/types";
import "server-only";
import { notFound } from "next/navigation";
import { requireUser } from "@/lib/characters";
import {
  validateCharacterForSubmission,
  type AttributeDots,
  type SkillDots,
  type DisciplineId,
  type DisciplinePick,
  type AdvantagePick,
} from "@/domain/v5";

/** Carrega o personagem (e confirma posse) ou dispara 404 temático. */
export async function getOwnedCharacterOrNotFound(characterId: string) {
  const { supabase, user } = await requireUser();
  const { data: character, error } = await supabase
    .from("characters")
    .select("*")
    .eq("id", characterId)
    .maybeSingle();

  if (error) throw error;
  if (!character || character.owner_id !== user.id) {
    notFound();
  }

  return { supabase, user, character };
}

export async function getCharacterDetails(
  supabase: Awaited<ReturnType<typeof requireUser>>["supabase"],
  characterId: string,
) {
  const { data, error } = await supabase.from("character_details").select("*").eq("character_id", characterId).maybeSingle();
  if (error) throw error;
  return data;
}

export async function getClanCatalog(supabase: Awaited<ReturnType<typeof requireUser>>["supabase"]) {
  const { data } = await supabase
    .from("reference_clans")
    .select("id, name, flavor_text, strengths_summary, bane_summary, disciplines, typical_affiliations")
    .order("name").throwOnError();
  return data ?? [];
}

export async function getDisciplineCatalog(supabase: Awaited<ReturnType<typeof requireUser>>["supabase"]) {
  const { data } = await supabase.from("reference_disciplines").select("id, name, clans").order("name");
  return data ?? [];
}

export async function getPowersForDisciplines(
  supabase: Awaited<ReturnType<typeof requireUser>>["supabase"],
  disciplineIds: string[],
) {
  if (disciplineIds.length === 0) return [];
  const { data } = await supabase
    .from("reference_powers")
    .select("id, discipline_id, level, name, summary, amalgam, prerequisites, verification_status")
    .in("discipline_id", disciplineIds)
    .order("level");
  return data ?? [];
}

export async function getAdvantageCatalog(supabase: Awaited<ReturnType<typeof requireUser>>["supabase"]) {
  const { data } = await supabase
    .from("reference_advantages")
    .select("id, kind, name, dots_min, dots_max, summary, lineage_restriction, source_document, source_page")
    .order("name");
  return data ?? [];
}

export async function getCharacterAttributes(
  supabase: Awaited<ReturnType<typeof requireUser>>["supabase"],
  characterId: string,
) {
  const { data } = await supabase.from("character_attributes").select("*").eq("character_id", characterId).throwOnError();
  return data ?? [];
}

export async function getCharacterSkills(
  supabase: Awaited<ReturnType<typeof requireUser>>["supabase"],
  characterId: string,
) {
  const [{ data: skills }, { data: specializations }] = await Promise.all([
    supabase.from("character_skills").select("*").eq("character_id", characterId).throwOnError(),
    supabase.from("character_specializations").select("*").eq("character_id", characterId).throwOnError(),
  ]);
  return { skills: skills ?? [], specializations: specializations ?? [] };
}

export async function getCharacterDisciplines(
  supabase: Awaited<ReturnType<typeof requireUser>>["supabase"],
  characterId: string,
) {
  const { data } = await supabase.from("character_disciplines").select("*").eq("character_id", characterId).throwOnError();
  return data ?? [];
}

export async function getCharacterAdvantages(
  supabase: Awaited<ReturnType<typeof requireUser>>["supabase"],
  characterId: string,
) {
  const [{ data: merits }, { data: flaws }] = await Promise.all([
    supabase.from("character_advantages").select("*").eq("character_id", characterId).throwOnError(),
    supabase.from("character_flaws").select("*").eq("character_id", characterId).throwOnError(),
  ]);
  const catalog = await getAdvantageCatalog(supabase);
  const names = new Map(catalog.map(item => [item.id, item.name]));
  return {
    merits: (merits ?? []).map(m => ({ ...m, original_label: m.custom_label, custom_label: names.get(m.ref_id ?? "") ?? m.custom_label })),
    flaws: (flaws ?? []).map(f => ({ ...f, original_label: f.custom_label, custom_label: names.get(f.ref_id ?? "") ?? f.custom_label })),
  };
}

export async function getCharacterHumanity(
  supabase: Awaited<ReturnType<typeof requireUser>>["supabase"],
  characterId: string,
) {
  const [{ data: convictions }, { data: touchstones }, { data: tracks }] = await Promise.all([
    supabase.from("character_convictions").select("*").eq("character_id", characterId).order("position").throwOnError(),
    supabase.from("character_touchstones").select("*").eq("character_id", characterId).throwOnError(),
    supabase.from("character_tracks").select("*").eq("character_id", characterId).maybeSingle().throwOnError(),
  ]);
  return { convictions: convictions ?? [], touchstones: touchstones ?? [], tracks };
}

type Client = Awaited<ReturnType<typeof requireUser>>["supabase"];

export async function getSheetProgress(supabase: Client, id: string) {
  const [ledger, records] = await Promise.all([
    supabase.from("xp_ledger").select("*").eq("character_id", id).order("created_at", { ascending: false }).throwOnError(),
    supabase.from("character_powers")
      .select("id, discipline_id, custom_name, custom_level, custom_summary, reference_powers(name, level, summary)")
      .eq("character_id", id).order("created_at"),
  ]);
  return { xpEntries: ledger.data, powers: records.data };
}

export async function creationSettings(supabase: Client, id: string) {
  const { data, error } = await supabase.from("chronicles").select("settings").eq("id",id).single();
  if (error) throw error;
  const cfg = data.settings as Record<string, unknown>;
  const budget = cfg.starting_budget as { merits?:number; flaws?:number } | undefined;
  return {
    budget: { merits: budget?.merits ?? 7, flaws: budget?.flaws ?? 2 },
    reference: typeof cfg.reference_date === "string" ? cfg.reference_date : "",
    sabbat: cfg.sabbat_players === true,
    sects: Array.isArray(cfg.sects_enabled) ? cfg.sects_enabled : null,
    enabled: Array.isArray(cfg.clans_enabled) ? cfg.clans_enabled : null,
  };
}

export function traitPoints(items: { custom_label: string | null; dots: number }[]) {
  const points: Points = {};
  for (const item of items) {
    const id = normalize(item.custom_label ?? "");
    points[id] = (points[id] ?? 0) + item.dots;
  }
  return points;
}

export function specialtyRows(rows: Awaited<ReturnType<typeof getCharacterSkills>>["specializations"]): Specialty[] {
  return rows.map(s => ({ skillId: s.skill_id as Specialty["skillId"], label: s.label, origin: (s.origin ?? "legacy") as Specialty["origin"] }));
}

export async function getSubmissionIssues(supabase: Client, characterId: string) {
  // Ler a versão antes das tabelas filhas. A RPC a reconfere sob FOR UPDATE.
  const { data: character, error } = await supabase.from("characters").select("*").eq("id", characterId).single();
  if (error) throw error;
  const [details, attributes, { skills, specializations }, disciplines, { merits, flaws }, { convictions, touchstones, tracks }, settings] =
    await Promise.all([
      getCharacterDetails(supabase, characterId), getCharacterAttributes(supabase, characterId),
      getCharacterSkills(supabase, characterId), getCharacterDisciplines(supabase, characterId),
      getCharacterAdvantages(supabase, characterId), getCharacterHumanity(supabase, characterId),
      creationSettings(supabase, character.chronicle_id),
    ]);
  const clanDisciplineIds = clans[character.clan_id ?? ""] ?? [];
  const thinBloodRow = disciplines.find(d => d.discipline_id === "thin_blood_alchemy");
  const base = disciplines.filter(d => d.source !== "out_of_clan" && d.discipline_id !== "thin_blood_alchemy")
    .map(d => ({ disciplineId: d.discipline_id as DisciplineId, value: d.value, source: d.source as DisciplinePick["source"] }));
  const dots = skills.map(s => ({ skillId: s.skill_id as SkillDots["skillId"], value: s.value }));
  const choices = readCreation(details?.creation_choices);
  const result = resolveCreation(choices, base, character.clan_id, tracks?.blood_potency ?? 1, traitPoints(merits), character.lineage === "thin_blood");
  const spec = specialties(dots, specialtyRows(specializations), result.bonus.specialty);
  const { issues } = validateCharacterForSubmission({
    budget: settings.budget,
    name: character.name ?? "",
    concept: details?.concept ?? "",
    lineage: character.lineage,
    clanDisciplineIds,
    attributes: (attributes ?? []).map((a) => ({ attributeId: a.attribute_id as AttributeDots["attributeId"], value: a.value })),
    skillPreset: SKILL_PRESETS.find(p => p === character.skill_preset) ?? "generalist",
    skills: dots,
    disciplines: base,
    thinBloodAlchemy:
      character.lineage === "thin_blood"
        ? { level: thinBloodRow?.value ?? 0, note: thinBloodRow?.notes ?? "", maxLevel: 3 }
        : undefined,
    merits: (merits ?? []).map((m) => ({ dots: m.dots, source: m.source as AdvantagePick["source"] })),
    flaws: (flaws ?? []).map((f) => ({ dots: f.dots, source: f.source as AdvantagePick["source"] })),
    convictions: (convictions ?? []).map((c) => ({ id: c.id, label: c.label })),
    touchstones: (touchstones ?? []).map((t) => ({ convictionId: t.conviction_id, name: t.name })),
  });
  function add(step: number, message: string) { issues.push({ step, field: "creation", message }); }
  if (character.lineage === "clan" && (!clanDisciplineIds.length || (settings.enabled && !settings.enabled.includes(character.clan_id)))) add(2,"Confirme um clã disponível.");
  if ((character.sect === "sabbat" && !settings.sabbat) || (character.sect && settings.sects && !settings.sects.includes(character.sect))) add(2,"Seita restrita pela narração.");
  const dates = calendar(details?.birth_date ?? "", details?.embrace_date ?? "", details?.embrace_age?.toString() ?? "", settings.reference);
  if (dates.error) add(2,dates.error);
  if (!SKILL_PRESETS.some(p => p === character.skill_preset)) add(4,"Confirme a distribuição de Habilidades.");
  for (const message of spec.issues) add(4,message);
  if (details?.creation_review) add(5,"Confira a origem dos totais antigos.");
  for (const message of result.issues) add(5,message);
  const catalog = await getAdvantageCatalog(supabase);
  const seen = new Set<string>();
  for (const item of [...merits, ...flaws]) {
    const ref = catalog.find(r => r.id === item.ref_id);
    if (!ref || item.source !== "base_budget") continue;
    if (ref.lineage_restriction && ref.lineage_restriction !== character.lineage) add(6,advantageName(ref.name) + " exige outra linhagem.");
    if (seen.has(ref.id) && !["Maldição Folclórica","Bloqueio Folclórico"].includes(ref.name)) add(6,advantageName(ref.name) + " não pode ser repetido.");
    if (character.clan_id === "ventrue" && ["Vegano","Gula de Ferro"].includes(ref.name)) add(6,advantageName(ref.name) + " conflita com Ventrue.");
    seen.add(ref.id);
  }
  if (result.totals.rebanho && flaws.some(f => f.custom_label === "Predador Óbvio")) add(6,"Predador Manifesto impede manter Rebanho.");
  for (const [items, budget, label] of [[merits,settings.budget.merits,"Vantagens"],[flaws,settings.budget.flaws,"Defeitos"]] as const) {
    const spent = items.filter(m => m.source === "base_budget").reduce((sum,m) => sum + m.dots,0);
    if (spent < budget) add(6,label + " · faltam " + (budget-spent) + " pontos.");
    if (items.some(m => !m.custom_label?.trim())) add(6,"Identifique cada escolha de " + label + ".");
  }
  if (merits.filter(m => m.dots === 0).length !== flaws.filter(f => f.dots === 0).length) add(6,"Equilibre Qualidades e Defeitos de Sangue-Ralo.");
  return { valid: !issues.length, issues: issues.sort((a,b) => a.step-b.step), version: character.version };
}
