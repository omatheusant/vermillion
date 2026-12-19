"use client";

import { useMemo, useState } from "react";
import { specialties, origins, type Specialty } from "@/domain/v5/creation";
import { fieldInputClassName } from "./form-field";
import { DotsInput } from "@/components/vermillion/dots-input";
import { LoreTooltip } from "@/components/vermillion/lore-tooltip";
import { Button } from "@/components/ui/button";
import { WizardStepFrame } from "@/components/vermillion/wizard-step-frame";
import { saveSkillsStepAction } from "@/lib/wizard-actions";
import { SKILL_IDS, SKILL_PRESET_BUDGET, validateSkills, type SkillId, type SkillPreset } from "@/domain/v5";
import { SKILL_LABELS } from "@/lib/v5-labels";
import { SKILL_COPY, SOURCE_DOCUMENT } from "@/lib/v5-copy";

const CATEGORY_SKILLS = {
  physical: SKILL_IDS.slice(0, 9),
  social: SKILL_IDS.slice(9, 18),
  mental: SKILL_IDS.slice(18, 27),
} as const;

const PRESETS: { value: SkillPreset; label: string; description: string }[] = [
  { value: "generalist", label: "Generalista", description: "1 perícia com 3 pontos, 8 com 2, 10 com 1 — conhecimento espalhado, nada muito fraco." },
  { value: "balanced", label: "Equilibrado", description: "3 perícias com 3 pontos, 5 com 2, 7 com 1 — meio-termo entre foco e variedade." },
  { value: "specialist", label: "Especialista", description: "1 perícia com 4 pontos, 3 com 3, 3 com 2, 3 com 1 — poucas perícias, mas no limite." },
];


export function WizardStepSkills({
  characterId,
  initialVersion,
  initialPreset,
  initial,
  initialSpecializations, bonus, xp,
}: {
  characterId: string;
  initialVersion: number;
  initialPreset: SkillPreset;
  initial: Record<SkillId, number>;
  initialSpecializations: Specialty[];
  bonus?: Specialty;
  xp: number;
}) {
  const [version, setVersion] = useState(initialVersion);
  const [preset, setPreset] = useState<SkillPreset>(initialPreset);
  const [values, setValues] = useState<Record<SkillId, number>>(initial);
  const [specs,setSpecs] = useState(initialSpecializations);
  const [paid,setPaid] = useState(initialSpecializations.filter(s => s.origin === "xp").length);
  const [balance,setBalance] = useState(xp);

  const dots = useMemo(() => SKILL_IDS.map((skillId) => ({ skillId, value: values[skillId] })), [values]);
  const issues = useMemo(() => validateSkills(preset, dots), [preset, dots]);
  const filled = specs.filter(s => s.label.trim());
  const report = specialties(dots,filled,bonus);
  const trained = SKILL_IDS.filter(id => report.levels[id]);
  const pending = specs.filter(s => s.origin === "xp").length-paid;
  const hasFree = specs.some(s => s.origin === "free");
  function update(index: number, patch: Partial<Specialty>) {
    setSpecs(specs.map((s,i) => i === index ? { ...s,...patch } : s));
  }
  function add(origin: "free" | "xp") {
    setSpecs([...specs,{ skillId:trained[0],label:"",origin }]);
  }
  const budget = SKILL_PRESET_BUDGET[preset];
  const countByLevel = useMemo(() => {
    const counts = new Map<number, number>();
    for (const skillId of SKILL_IDS) {
      const v = values[skillId];
      if (v > 0) counts.set(v, (counts.get(v) ?? 0) + 1);
    }
    return counts;
  }, [values]);
  const blockedLevels = useMemo(
    () => budget.filter((b) => (countByLevel.get(b.value) ?? 0) >= b.count).map((b) => b.value),
    [budget, countByLevel],
  );

  function changePreset(next: SkillPreset) {
    setPreset(next);
    setValues(Object.fromEntries(SKILL_IDS.map((id) => [id, 0])) as Record<SkillId, number>);
  }

  return (
    <WizardStepFrame
      characterId={characterId}
      currentStep={4}
      canContinue={!issues.length && !report.issues.length}
      form={
        <div>
          <h1 className="font-display text-2xl text-foreground">Perícias e especializações</h1>
          <p className="mt-1 text-sm text-ink-muted">
            Escolha <strong className="text-foreground">um</strong> dos 3 presets abaixo como ponto de partida da
            distribuição. Trocar de preset reseta todas as perícias para 0 e recomeça do zero — eles não se somam
            entre si, e você não pode misturar dois.
          </p>

          <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
            {PRESETS.map((p) => (
              <button
                key={p.value}
                type="button"
                onClick={() => changePreset(p.value)}
                className={`rounded-sm border px-3 py-2 text-left transition-colors ${
                  preset === p.value ? "border-ornament-gold bg-surface-wine" : "border-border hover:border-ornament-gold/50"
                }`}
              >
                <span className="block font-badge text-xs uppercase tracking-[0.1em] text-foreground">{p.label}</span>
                <span className="block text-xs text-ink-muted">{p.description}</span>
              </button>
            ))}
          </div>

          <div className="mt-4 flex flex-wrap gap-2" role="status">
            {budget.map((b) => {
              const used = countByLevel.get(b.value) ?? 0;
              const full = used >= b.count;
              return (
                <span
                  key={b.value}
                  className={`rounded-full border px-2.5 py-1 font-badge text-[0.65rem] uppercase tracking-[0.08em] ${
                    full ? "border-ornament-gold/60 bg-surface-wine text-ornament-gold" : "border-border text-ink-muted"
                  }`}
                >
                  Nível {b.value}: {used}/{b.count}
                </span>
              );
            })}
          </div>
          <p className="mt-2 text-xs text-ink-muted">
            Clique nos pontinhos para marcar o nível de cada perícia. Quando um nível esgota, os pontinhos
            correspondentes ficam travados nas outras perícias — só liberam se você reduzir alguma que já usa aquele
            nível.
          </p>

          <div className="mt-6 space-y-6">
            {(["physical", "social", "mental"] as const).map((category) => (
              <div key={category}>
                <h2 className="font-badge text-xs uppercase tracking-[0.12em] text-ink-muted">
                  {category === "physical" ? "Físicas" : category === "social" ? "Sociais" : "Mentais"}
                </h2>
                <div className="mt-3 space-y-2">
                  {CATEGORY_SKILLS[category].map((skillId) => (
                    <DotsInput
                      key={skillId}
                      label={SKILL_LABELS[skillId]}
                      labelAddon={
                        <LoreTooltip
                          summary={SKILL_COPY[skillId].summary}
                          sourceDocument={SOURCE_DOCUMENT}
                          sourcePage={SKILL_COPY[skillId].sourcePage}
                        />
                      }
                      value={values[skillId]}
                      min={0}
                      max={preset === "specialist" ? 4 : 3}
                      blockedValues={blockedLevels}
                      onChange={(value) => setValues((prev) => ({ ...prev, [skillId]: value }))}
                    />
                  ))}
                </div>
              </div>
            ))}
          </div>

          <div className="mt-6">
            <h2 className="font-badge text-xs uppercase tracking-[0.12em] text-ink-muted">Especializações</h2>
            <p className="my-3 text-sm text-ink-muted">Uma especialização pertinente concede um dado por teste. Os pontos abaixo são adicionais à distribuição.</p>
            <div className="space-y-3 text-sm">
              <p>Por Habilidade · {report.required.filter(id => filled.some(s => s.skillId === id && s.origin === "skill")).length}/{report.required.length}</p>
              {report.required.map(id => {
                const i = specs.findIndex(s => s.origin === "skill" && s.skillId === id);
                return <label key={id} className="block">{SKILL_LABELS[id]} · gratuita obrigatória
                  <input className={fieldInputClassName} value={specs[i]?.label ?? ""} onChange={e => i >= 0 ? update(i,{label:e.target.value}) :
                    setSpecs([...specs,{skillId:id,label:e.target.value,origin:"skill"}])} />
                </label>;
              })}
              <p>Criação livre · {filled.filter(s => s.origin === "free").length}/1</p>
              <p>Predador · {bonus ? "1/1 · " + SKILL_LABELS[bonus.skillId] + " (" + bonus.label + ")" + (report.granted ? " · +1 ponto" : "") : "0 · etapa 5"}</p>
              <p>XP disponível · {balance} · {paid} reservadas ou compradas · nova reserva de {pending * 3} XP ao salvar, sujeita à aprovação.</p>
              {specs.map((s,i) => {
                if (s.origin === "skill" && report.required.includes(s.skillId) && specs.findIndex(row => row.origin === "skill" && row.skillId === s.skillId) === i) return null;
                if (s.origin === "xp" && specs.slice(0,i).filter(row => row.origin === "xp").length < paid)
                  return <p key={i}>{SKILL_LABELS[s.skillId]} · {s.label} · 3 XP</p>;
                return <div key={i} className="space-y-2 border-t border-border pt-2">
                  <p>{origins[s.origin]}</p>
                  {s.origin === "legacy" && <select aria-label="Conferir origem" className={fieldInputClassName} value="" onChange={e => update(i,{ origin:e.target.value as Specialty["origin"] })}>
                    <option value="" disabled>Conferir origem</option><option value="skill">Habilidade</option><option value="free">Criação livre</option>
                  </select>}
                  <select aria-label="Habilidade especializada" className={fieldInputClassName} value={s.skillId} onChange={e => update(i,{skillId:e.target.value as SkillId})}>
                    {SKILL_IDS.filter(id => trained.includes(id) || id === s.skillId).map(id => <option key={id} value={id}>{SKILL_LABELS[id]}</option>)}
                  </select>
                  <input aria-label="Especialização" className={fieldInputClassName} value={s.label} onChange={e => update(i,{label:e.target.value})}/>
                  <button type="button" className="underline" onClick={() => setSpecs(specs.filter((_,j) => j !== i))}>Remover</button>
                </div>;
              })}
              <div className="flex flex-wrap gap-2">
                <Button type="button" variant="outline" disabled={hasFree || !trained.length} onClick={() => add("free")}>Adicionar gratuita</Button>
                <Button type="button" variant="outline" disabled={balance < (pending+1)*3 || !trained.length} onClick={() => add("xp")}>Comprar · 3 XP</Button>
              </div>
              <p className="text-accent-crimson-bright" aria-live="polite">{report.issues[0]}</p>
            </div>
          </div>

          {issues.length > 0 ? <p className="mt-4 text-xs text-accent-crimson-bright">{issues[0].message}</p> : null}
        </div>
      }
      onSave={async () => {
        if (specs.some(s => s.origin === "legacy")) return { error:"Confira as origens antigas antes de salvar." };
        if (pending && specs.some(s => s.origin === "xp" && !s.label.trim())) return { error:"Preencha a especialização antes de reservar XP." };
        const result = await saveSkillsStepAction(
          characterId,
          version,
          preset,
          dots,
          filled.filter(s => s.origin !== "xp").concat(filled.filter(s => s.origin === "xp").slice(paid)),
        );
        if (result.version) {
          setVersion(result.version);
          setPaid(paid+pending);
          setBalance(balance-pending*3);
        }
        return result;
      }}
    />
  );
}
