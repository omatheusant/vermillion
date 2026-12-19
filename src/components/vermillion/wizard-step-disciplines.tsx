"use client";

import { useMemo, useState } from "react";
import { Check } from "lucide-react";
import { DotsInput } from "@/components/vermillion/dots-input";
import { FormField, fieldInputClassName } from "@/components/vermillion/form-field";
import { WizardStepFrame } from "@/components/vermillion/wizard-step-frame";
import { saveDisciplinesStepAction } from "@/lib/wizard-actions";
import { validateDisciplines, validateThinBloodAlchemy, type CharacterLineage, type DisciplineId } from "@/domain/v5";
import { DISCIPLINE_LABELS } from "@/lib/v5-labels";
import Link from "next/link";
import { GuideLink, GuideReference, guideEntry } from "./guide-reference";
import { HuntEditor } from "./hunt-editor";
import { bookReference, powers as catalog, rituals } from "@/domain/v5/catalog";
import { powerBlock, resolveCreation, legalSequence, type Creation } from "@/domain/v5/creation";
import { normalize, type Points } from "@/domain/v5/predators";
export interface PowerOption {
  id: string;
  discipline_id: string;
  level: number;
  name: string;
  summary: string | null;
  amalgam: string | null;
  prerequisites: string | null;
  verification_status: "verified_from_source" | "requires_reference";
}

export function WizardStepDisciplines({
  characterId,
  initialVersion,
  lineage,
  clanDisciplineIds,
  powers, initialChoices, clan, potency, traits, needsReview,
  initialPicks,
  initialAlchemy,
}: {
  characterId: string;
  initialVersion: number;
  lineage: CharacterLineage;
  clanDisciplineIds: DisciplineId[];
  powers: PowerOption[];
  initialChoices: Creation;
  clan: string | null;
  potency: number;
  traits: Points;
  needsReview: boolean;
  initialPicks: { disciplineId: DisciplineId; value: number }[];
  initialAlchemy: { level: number; note: string };
}) {
  const [version, setVersion] = useState(initialVersion);
  const [choices, setChoices] = useState(initialChoices);
  const [reviewed, setReviewed] = useState(!needsReview);
  const [showHigher, setShowHigher] = useState(false);
  const [search, setSearch] = useState("");
  const [primaryId, setPrimaryId] = useState<DisciplineId | null>(
    initialPicks.find((p) => p.value === 2)?.disciplineId ?? null,
  );
  const [secondaryId, setSecondaryId] = useState<DisciplineId | null>(
    initialPicks.find((p) => p.value === 1)?.disciplineId ?? null,
  );
  const [alchemyLevel, setAlchemyLevel] = useState(initialAlchemy.level);
  const [alchemyNote, setAlchemyNote] = useState(initialAlchemy.note);

  const availableDisciplines: DisciplineId[] =
    lineage === "clan"
      ? clanDisciplineIds
      : (Object.keys(DISCIPLINE_LABELS).filter((id) => id !== "thin_blood_alchemy") as DisciplineId[]);

  const picks = useMemo(() => {
    const result: { disciplineId: DisciplineId; value: number }[] = [];
    if (primaryId) result.push({ disciplineId: primaryId, value: 2 });
    if (secondaryId) result.push({ disciplineId: secondaryId, value: 1 });
    return result;
  }, [primaryId, secondaryId]);

  const source = lineage === "clan" ? "clan" : lineage === "caitiff" ? "caitiff" : "clan";
  const disciplinePicks = picks.map((p) => ({ ...p, source: source as "clan" | "caitiff" }));

  const issues = useMemo(
    () =>
      lineage === "thin_blood"
        ? validateThinBloodAlchemy(alchemyLevel, alchemyNote, 3)
        : validateDisciplines(lineage, disciplinePicks, { clanDisciplineIds }),
    [lineage, disciplinePicks, alchemyLevel, alchemyNote, clanDisciplineIds],
  );
  const result = resolveCreation(choices, picks, clan, potency, traits);
  const { levels, selected, available, unbondable } = result;
  const missing = lineage === "clan" && !clan;
  function toggle(id: string) {
    setChoices({ ...choices, powers: choices.powers.includes(id) ? choices.powers.filter(p => p !== id) : [...choices.powers,id] });
  }
  function selectPrimary(disciplineId: DisciplineId) {
    if (disciplineId === secondaryId) setSecondaryId(null);
    setPrimaryId((prev) => (prev === disciplineId ? null : disciplineId));
  }

  function selectSecondary(disciplineId: DisciplineId) {
    if (disciplineId === primaryId) return;
    setSecondaryId((prev) => (prev === disciplineId ? null : disciplineId));
  }

  return (
    <WizardStepFrame
      characterId={characterId}
      currentStep={5}
      canContinue={!missing && reviewed && issues.length === 0 && (lineage === "thin_blood" || !result.issues.length)}
      form={
        <div className="min-w-0 wrap-anywhere [&_select]:max-w-full">
          <h1 className="font-display text-2xl text-foreground">{lineage === "thin_blood" ? "Alquimia de Sangue-Ralo" : "1. Disciplinas"}</h1>
          {needsReview && <label className="my-4 block text-sm">
            <input type="checkbox" checked={reviewed} onChange={e => setReviewed(e.target.checked)} /> Conferi a distribuição antiga e separei os bônus da base. Confira com a narração antes de reaplicar um pacote.
          </label>}
          {missing ? <Link className="underline" href={`/app/personagens/${characterId}/editar/2`}>Voltar e escolher clã</Link>
          : lineage === "thin_blood" ? (
            <div className="mt-4 space-y-4">
              <p className="text-sm text-ink-muted">
                Sangue-Ralo usa Alquimia de Sangue-Ralo em vez de Disciplinas de clã (ADR 0004) — fórmulas
                específicas chegam depois, concedidas pelo narrador.
              </p>
              <DotsInput label="Nível de Alquimia" value={alchemyLevel} min={0} max={3} onChange={setAlchemyLevel} />
              <FormField label="Nota narrativa" htmlFor="alchemyNote">
                <textarea
                  id="alchemyNote"
                  value={alchemyNote}
                  onChange={(e) => setAlchemyNote(e.target.value)}
                  rows={3}
                  className={`${fieldInputClassName} resize-none`}
                  placeholder="Ex.: aprendeu a primeira fórmula com um mentor nas sombras."
                />
              </FormField>
            </div>
          ) : (
            <>
              <p className="mt-1 text-sm text-ink-muted">
                Escolha duas Disciplinas diferentes{lineage === "clan" ? " do seu clã" : ""}. A principal recebe 2 pontos e a secundária recebe 1.
              </p>
              <div className="mt-3">
                <GuideLink page={2} title="Disciplina, Predador e Poderes · Abrir guia no Acervo" />
                <p className="text-xs text-ink-muted">O guia abre em outra aba do Vermillion. Sua ficha fica aberta aqui.</p>
              </div>
              <details className="mt-3 rounded-sm border border-border p-3 text-sm">
                <summary className="cursor-pointer">O que faz cada Disciplina?</summary>
                {availableDisciplines.map(id => (
                  <div className="mt-3 border-t border-border pt-3" key={id}>
                    <h3 className="font-medium">{DISCIPLINE_LABELS[id]}</h3>
                    <GuideReference id={id} />
                  </div>
                ))}
              </details>
              <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <h3 className="font-badge text-xs uppercase tracking-[0.1em] text-ink-muted">
                    Disciplina principal (2 pontos)
                  </h3>
                  <div className="mt-2 space-y-1.5">
                    {availableDisciplines.map((disciplineId) => {
                      const isSelected = primaryId === disciplineId;
                      const isBlocked = !isSelected && secondaryId === disciplineId;
                      return (
                        <button
                          key={disciplineId}
                          type="button"
                          disabled={isBlocked}
                          onClick={() => selectPrimary(disciplineId)}
                          aria-pressed={isSelected}
                          className={`flex w-full items-center justify-between rounded-sm border px-3 py-2 text-left text-sm transition-colors ${
                            isSelected
                              ? "border-ornament-gold bg-surface-wine text-foreground"
                              : isBlocked
                                ? "cursor-not-allowed border-border/50 text-ink-muted/50"
                                : "border-border text-foreground hover:border-ornament-gold/50"
                          }`}
                        >
                          {DISCIPLINE_LABELS[disciplineId]}
                          {isSelected ? <Check className="size-3.5 text-ornament-gold" aria-hidden="true" /> : null}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div>
                  <h3 className="font-badge text-xs uppercase tracking-[0.1em] text-ink-muted">
                    Disciplina secundária (1 ponto)
                  </h3>
                  <div className="mt-2 space-y-1.5">
                    {availableDisciplines.map((disciplineId) => {
                      const isSelected = secondaryId === disciplineId;
                      const isBlocked = !isSelected && primaryId === disciplineId;
                      return (
                        <button
                          key={disciplineId}
                          type="button"
                          disabled={isBlocked}
                          onClick={() => selectSecondary(disciplineId)}
                          aria-pressed={isSelected}
                          className={`flex w-full items-center justify-between rounded-sm border px-3 py-2 text-left text-sm transition-colors ${
                            isSelected
                              ? "border-ornament-gold bg-surface-wine text-foreground"
                              : isBlocked
                                ? "cursor-not-allowed border-border/50 text-ink-muted/50"
                                : "border-border text-foreground hover:border-ornament-gold/50"
                          }`}
                        >
                          {DISCIPLINE_LABELS[disciplineId]}
                          {isSelected ? <Check className="size-3.5 text-ornament-gold" aria-hidden="true" /> : null}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              <HuntEditor value={choices} onChange={setChoices} clan={clan} potency={potency} />
              <section className="mt-6 space-y-4 text-sm">
                <h2 className="font-display text-xl">3. Poderes</h2>
                <p className="text-ink-muted">Escolha um poder por ponto em cada Disciplina. Comece pelo nível 1. Na segunda escolha, você pode repetir o nível ou avançar para o nível 2.</p>
                {!Object.keys(levels).length ? <p>Escolha suas Disciplinas acima para ver os poderes.</p> : <>
                <label className="flex items-center gap-2">
                  <input type="checkbox" checked={showHigher} onChange={e => setShowHigher(e.target.checked)} />
                  Mostrar também níveis acima dos meus
                </label>
                <input type="search" aria-label="Buscar poderes" placeholder="Buscar por nome" className={fieldInputClassName}
                  value={search} onChange={e => setSearch(e.target.value)} />
                {Object.keys(levels).map(id => {
                  const base = picks.find(d => d.disciplineId === id)?.value ?? 0;
                  const count = selected.filter(p => p.discipline === id).length;
                  const visible = catalog.filter(p => p.discipline === id &&
                    (showHigher || p.level <= levels[id] || choices.powers.includes(p.id)) &&
                    normalize([p.name, p.alias, guideEntry(p.id)?.previous].join(" ")).includes(normalize(search)));
                  return <fieldset key={id} className="min-w-0 space-y-2">
                    <legend className="mb-2 w-full">
                      <span className="block text-base font-medium">{DISCIPLINE_LABELS[id]} · {count} de {levels[id]} poderes</span>
                      <span className="text-ink-muted">{base} {lineage === "clan" ? "do clã" : "de Caitiff"}
                        {levels[id] > base && " + 1 do predador"}</span>
                    </legend>
                    {!visible.length && <p className="text-ink-muted">Nenhum resultado nos níveis exibidos.</p>}
                    {visible.map(p => {
                      const chosen = choices.powers.includes(p.id);
                      const ref = powers.find(row => row.discipline_id === id && (row.name === p.name || row.name === p.alias));
                      const reason = powerBlock(p,levels,choices.powers,unbondable)
                        ?? (p.level > levels[id] ? "Requer nível " + p.level + "." :
                          !chosen && count >= levels[id] ? "Desmarque outro poder para trocar." :
                          !chosen && !legalSequence([...selected,p]) ? "Escolha primeiro um poder de nível inferior." : "");
                      return <div key={p.id} className="rounded-sm border border-border p-3 has-checked:border-ornament-gold has-checked:bg-surface-wine">
                        <label className="flex items-start gap-3 has-enabled:cursor-pointer">
                        <input type="checkbox" className="size-4 shrink-0" checked={chosen} disabled={!!reason && !chosen} onChange={() => toggle(p.id)} />
                        <span className="min-w-0">
                          <span className="block font-medium">{p.name} · Nível {p.level}</span>
                          {!reason && p.requirement && <span className="block text-ink-muted">{p.requirement}</span>}
                          {reason && <span className={chosen ? "block text-accent-crimson-bright" : "block text-ink-muted"}>{reason}</span>}
                          <span className="block text-xs text-ink-muted">{bookReference(p.source)}</span>
                        </span>
                        </label>
                        <div className="mt-2 sm:pl-7">
                          {guideEntry(p.id) ? <GuideReference id={p.id} /> : ref?.summary}
                        </div>
                      </div>;
                    })}
                  </fieldset>;
                })}
                </>}
                {selected.filter(p => !levels[p.discipline]).map(p => <button type="button" className="block underline" key={p.id} onClick={() => toggle(p.id)}>Remover {p.name} · Disciplina sem pontos</button>)}
                {(!!levels.blood_sorcery || choices.ritual) && <label className="block">Ritual de nível 1 · gratuito
                  <select className={fieldInputClassName} value={choices.ritual} onChange={e => setChoices({...choices,ritual:e.target.value})}>
                    <option value="">Nenhum</option>
                    {rituals.map(r => <option key={r.id} value={r.id} disabled={!levels.blood_sorcery}>{r.name} · {bookReference(r.source)}</option>)}
                  </select>
                </label>}
                {choices.ritual && <GuideReference id={choices.ritual} />}
                {(available.length > 0 || choices.ceremony) && <label className="block">Cerimônia de nível 1 · gratuita · Guia dos Jogadores, p. 91–92
                  <select className={fieldInputClassName} value={choices.ceremony} onChange={e => setChoices({...choices,ceremony:e.target.value})}>
                    <option value="">Nenhuma</option>
                    {choices.ceremony && !available.some(c => c.id === choices.ceremony) && <option disabled value={choices.ceremony}>Pré-requisito ausente</option>}
                    {available.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                  </select>
                </label>}
                {choices.ceremony && <GuideReference id={choices.ceremony} />}
                <p aria-live="polite" className="text-accent-crimson-bright">{result.issues.find(issue => !result.bonus.issues.includes(issue))}</p>
              </section>
            </>
          )}

          {issues.length > 0 ? <p className="mt-4 text-xs text-accent-crimson-bright">{issues[0].message}</p> : null}
        </div>
      }
      onSave={async () => {
        const result = await saveDisciplinesStepAction(
          characterId,
          version,
          picks, choices, { level: alchemyLevel, note: alchemyNote }, reviewed,
        );
        if (result.version) setVersion(result.version);
        return result;
      }}
    />
  );
}
