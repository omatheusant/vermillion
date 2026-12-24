import { z } from "zod";
import { SKILL_IDS, DISCIPLINE_IDS, type SkillId, type SkillDots, type DisciplineId } from "./types";
import { powers, ceremonies, rituals, type Power } from "./catalog";
import { emptyHunt, huntEffects, normalize, predators, specKey, type Points } from "./predators";
import { DISCIPLINE_LABELS, SKILL_LABELS } from "@/lib/v5-labels";

export const mandatory: SkillId[] = ["academics", "craft", "performance", "science"];
export type Specialty = { skillId: SkillId; label: string; origin: "skill" | "free" | "xp" | "predator" | "legacy" };
export const origins = { skill: "Habilidade", free: "Criação livre", xp: "XP", predator: "Predador", legacy: "Legado · conferir" };

const huntSchema = z.strictObject({
  type: z.string(), discipline: z.string(), specialty: z.string(),
  answers: z.record(z.string().regex(/^[a-zA-Z_]{1,30}$/), z.string().max(4000)),
}).refine(h => {
  const p = predators.find(item => item.id === h.type);
  if (!p) return ["", "newborn"].includes(h.type) && !h.discipline && !h.specialty;
  return (!h.discipline || p.disciplines.some(d => d === h.discipline)) &&
    (!h.specialty || p.specs.some((s,i) => specKey(s,i) === h.specialty)) &&
    (p.choices ?? []).every(([key, names]) => !h.answers[key] || names.some((_,i) => String(i) === h.answers[key]));
});

export const creationSchema = z.strictObject({
  hunt: huntSchema,
  saved: z.record(z.string().regex(/^[a-z_]+$/), huntSchema).refine(r => Object.entries(r).every(([key,h]) => key === h.type)),
  powers: z.array(z.string().refine(id => powers.some(p => p.id === id))).max(powers.length),
  ritual: z.string().refine(id => !id || rituals.some(r => r.id === id)),
  ceremony: z.string().refine(id => !id || ceremonies.some(c => c.id === id)),
});
export type Creation = z.infer<typeof creationSchema>;
export const blank: Creation = { hunt: emptyHunt, saved: {}, powers: [], ritual: "", ceremony: "" };
export function readCreation(value: unknown) {
  return value == null ? blank : creationSchema.parse(value);
}

export const skillsSchema = z.strictObject({
  skills: z.array(z.strictObject({ skillId: z.enum(SKILL_IDS), value: z.int().min(0).max(5) })).max(SKILL_IDS.length),
  specs: z.array(z.strictObject({ skillId: z.enum(SKILL_IDS), label: z.string().trim().min(1).max(200),
    origin: z.enum(["skill", "free", "xp"]) })),
});
export const picksSchema = z.array(z.strictObject({
  disciplineId: z.enum(DISCIPLINE_IDS), value: z.int().min(1).max(2),
})).max(2);

export function specialties(skills: SkillDots[], specs: Specialty[], bonus?: Specialty) {
  const levels: Points = Object.fromEntries(skills.map(s => [s.skillId, s.value]));
  const granted = bonus && !levels[bonus.skillId] ? bonus.skillId : null;
  if (granted) levels[granted] = 1;
  const all = bonus?.label ? [...specs,bonus] : specs;
  const issues: string[] = [];
  if (specs.filter(s => s.origin === "free").length !== 1) issues.push("Escolha uma especialização livre de criação.");
  if (specs.some(s => s.origin === "legacy")) issues.push("Confira a origem das especializações antigas.");
  const required = mandatory.filter(id => levels[id]);
  for (const id of SKILL_IDS) {
    const list = all.filter(s => s.skillId === id);
    const name = SKILL_LABELS[id];
    if (list.filter(s => s.origin === "skill").length !== Number(required.includes(id)))
      issues.push(name + " · confira a especialização gratuita da Habilidade.");
    if (new Set(list.map(s => normalize(s.label))).size !== list.length)
      issues.push(name + " · especialização repetida entre origens. Revise com a narração.");
    if (list.length > (levels[id] ?? 0)) issues.push(name + " · especializações acima dos pontos. Consulte a narração.");
  }
  return { issues, levels, required, granted, all };
}

function yearsBetween(birth: string, date: string) {
  return Number(date.slice(0,4)) - Number(birth.slice(0,4)) - Number(date.slice(5) < birth.slice(5));
}

export function realAgeLabel(birth?: string | null, reference = "", legacy?: number | null) {
  const label = (years: number) => years + (years === 1 ? " ano" : " anos");
  if (!birth || !z.iso.date().safeParse(birth).success) return legacy == null ? null : label(legacy);
  if (!z.iso.date().safeParse(reference).success) {
    // Only the setting year is known until the narrator sets a specific date.
    const years = 2027 - Number(birth.slice(0,4));
    return years < 0 ? null : "Aprox. " + label(years) + " (2027)";
  }
  return birth > reference ? null : label(yearsBetween(birth, reference));
}

export function calendar(birth: string, embrace: string, declared: string, reference = "") {
  const valid = (s: string) => !s || (z.iso.date().safeParse(s).success && !s.startsWith("0000"));
  const age = birth && embrace && valid(birth) && valid(embrace)
    ? yearsBetween(birth, embrace) : null;
  let error = "";
  if (!valid(birth) || !valid(embrace)) error = "Data de calendário inválida.";
  else if (birth && embrace && birth > embrace) error = "O nascimento deve preceder ou coincidir com o Abraço.";
  else if (embrace && (reference ? embrace > reference : embrace.slice(0,4) > "2026")) error = "O Abraço é posterior ao cenário.";
  else if (declared && !/^\d{1,4}$/.test(declared)) error = "Informe a idade em anos completos.";
  else if (declared && age !== null && age !== Number(declared)) error = "A idade declarada diverge das datas. Confira ou limpe a idade declarada.";
  return { age, error };
}

export function powerBlock(p: Power, levels: Points, ids: string[], unbondable: boolean) {
  if (p.minimum) {
    const [id,n] = p.minimum;
    if ((levels[id] ?? 0) < n) return "Requer " + DISCIPLINE_LABELS[id] + " " + n + ". Você tem " + (levels[id] ?? 0) + ".";
  }
  if (p.unbondable && unbondable) return "Incompatível com À Prova de Laço.";
  if (p.prior?.some(group => !group.some(id => ids.includes(id)))) return "Requer " + p.requirement + ".";
}

// Um poder disponível não consome pré-requisitos. Aprendê-lo apenas abre novas opções.
export function legalSequence(selected: Power[]) {
  const learned = new Set<string>();
  const counts: Points = {};
  while (learned.size < selected.length) {
    const next = selected.find(p => !learned.has(p.id) && p.level <= (counts[p.discipline] ?? 0) + 1
      && !p.prior?.some(group => !group.some(id => learned.has(id))));
    if (!next) return false;
    learned.add(next.id);
    counts[next.discipline] = (counts[next.discipline] ?? 0) + 1;
  }
  return true;
}

export type BasePick = { disciplineId: DisciplineId; value: number };
export function resolveCreation(c: Creation, base: BasePick[], clan: string | null, potency: number, traits: Points = {}, thin = false) {
  const bonus = huntEffects(c.hunt, clan, potency, thin);
  const issues = [...bonus.issues];
  const levels: Points = Object.fromEntries(base.map(d => [d.disciplineId, d.value]));
  if (bonus.discipline) levels[bonus.discipline] = (levels[bonus.discipline] ?? 0) + 1;
  const totals = { ...traits };
  for (const [key, dots] of Object.entries(bonus.merits)) {
    const id = normalize(key);
    totals[id] = (totals[id] ?? 0) + dots;
  }
  const unbondable = Boolean(totals["a prova de laco"] || totals.unbondable || totals.invinculavel);
  const selected = powers.filter(p => c.powers.includes(p.id));
  if (selected.length !== c.powers.length) issues.push("Há poderes repetidos ou desconhecidos.");
  for (const [id, value] of Object.entries(levels)) {
    if (value > 5 || selected.filter(p => p.discipline === id).length !== value)
      issues.push(DISCIPLINE_LABELS[id] + " · selecione um poder por ponto (" + value + ").");
  }
  for (const p of selected) {
    const block = powerBlock(p, levels, c.powers, unbondable);
    if (!levels[p.discipline] || block) issues.push(p.name + " · " + (block ?? "Disciplina sem pontos."));
  }
  if (!legalSequence(selected)) issues.push("Revise a sequência de poderes. Em cada Disciplina, comece pelo nível 1. A cada escolha, você libera o próximo nível.");
  if (c.ritual && !levels.blood_sorcery) issues.push("Ritual exige Feitiçaria de Sangue.");
  const available = ceremonies.filter(item => c.powers.includes(item.requires));
  if (c.ceremony && !available.some(item => item.id === c.ceremony)) issues.push("Falta o poder exigido pela cerimônia.");
  return { issues, levels, selected, available, bonus, totals, unbondable };
}
