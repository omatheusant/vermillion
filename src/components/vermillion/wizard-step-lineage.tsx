"use client";

import { useState } from "react";
import { ClanSelector, type ClanOption, type LineageChoice } from "@/components/vermillion/clan-selector";
import { calendar, realAgeLabel } from "@/domain/v5/creation";
import { DISCIPLINE_LABELS } from "@/lib/v5-labels";
import { FormField, fieldInputClassName } from "@/components/vermillion/form-field";
import { WizardStepFrame } from "@/components/vermillion/wizard-step-frame";
import { saveLineageStepAction, type Sect } from "@/lib/wizard-actions";
import { LoreTooltip } from "@/components/vermillion/lore-tooltip";
import { SECT_COPY, SOURCE_DOCUMENT } from "@/lib/v5-copy";

const SECTS: { value: Sect; label: string }[] = [
  { value: "camarilla", label: "Camarilla" },
  { value: "sabbat", label: "Sabá" },
  { value: "independent", label: "Independente" },
];

export function WizardStepLineage({
  characterId,
  initialVersion,
  clans, specialPortraits,
  savedIds, settings,
  initial,
}: {
  characterId: string;
  initialVersion: number;
  clans: ClanOption[];
  specialPortraits: Partial<Record<"caitiff" | "thin_blood", string>>;
  savedIds: string[];
  settings: { reference: string; sabbat: boolean; sects: string[] | null };
  initial: {
    lineage: LineageChoice | null;
    publicClanId: string | null;
    suspectSect: string;
    sireName: string;
    embraceDate: string;
    birth: string;
    declared: string;
    sect: Sect | null;
  };
}) {
  const [version, setVersion] = useState(initialVersion);
  const [lineage, setLineage] = useState(initial.lineage);
  const [publicClanId, setPublicClanId] = useState(initial.publicClanId);
  const [suspectSect, setSuspectSect] = useState(initial.suspectSect);
  const [birth, setBirth] = useState(initial.birth);
  const [declared, setDeclared] = useState(initial.declared);
  const [sireName, setSireName] = useState(initial.sireName);
  const [embraceDate, setEmbraceDate] = useState(initial.embraceDate);
  const [sect, setSect] = useState<Sect | null>(initial.sect);
  const { age, error } = calendar(birth, embraceDate, declared, settings.reference);
  function handleLineageChange(choice: LineageChoice) {
    const allowed = choice.lineage === "clan" ? clans.find(c => c.id === choice.clanId)?.disciplines ?? [] : [];
    const lost = savedIds.filter(id => choice.lineage === "thin_blood" || id === "thin_blood_alchemy" ||
      (choice.lineage === "clan" && !allowed.includes(id)));
    if (lineage && !window.confirm([
      lost.length ? "Saem da distribuição inicial: " + lost.map(id => DISCIPLINE_LABELS[id]).join(", ") + "." : "",
      "Confira poderes, predador e restrições da nova linhagem na etapa 5. Textos e XP são preservados.",
      "Confirmar troca?",
    ].filter(Boolean).join(" "))) return;
    setLineage(choice);
  }

  return (
    <WizardStepFrame
      characterId={characterId}
      currentStep={2}
      form={
        <div className="space-y-6">
          <div>
            <h1 className="font-display text-2xl text-foreground">Linhagem e sociedade</h1>
            <p className="mt-1 text-sm text-ink-muted">
              Quem te abraçou — e a que sangue você pertence agora.
            </p>
          </div>

          <ClanSelector clans={clans} specialPortraits={specialPortraits} value={lineage} onChange={handleLineageChange} />
          {lineage?.lineage === "caitiff" && (
            <FormField label="Suspeito · Em qual seita você é suspeito?" htmlFor="suspectSect">
              <input id="suspectSect" className={fieldInputClassName} required maxLength={200}
                value={suspectSect} onChange={event => setSuspectSect(event.target.value)} />
            </FormField>
          )}
          {lineage?.lineage === "caitiff" && (
            <FormField label="Clã exibido em público" htmlFor="publicClan">
              <select id="publicClan" className={fieldInputClassName} value={publicClanId ?? ""}
                onChange={event => setPublicClanId(event.target.value || null)} aria-describedby="publicClanHint">
                <option value="">Caitiff</option>
                {publicClanId && !clans.some(c => c.id === publicClanId) && (
                  <option value={publicClanId}>{publicClanId} (atual)</option>
                )}
                {clans.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
              <p className="mt-2 text-sm text-ink-muted" id="publicClanHint">
                Escolha como se apresentar na galeria e no Darkgram. Você e a narração continuam vendo Caitiff na ficha.
              </p>
            </FormField>
          )}
          {lineage?.lineage === "clan" && lineage.clanId === "tzimisce" && (
            <p className="mt-3 text-sm text-ink-muted">
              Na V5, Vicissitude é um poder de Proteanismo (Metamorfose). Para aprendê-lo, você precisa
              de Metamorfose 2 e Dominação 2.
            </p>
          )}


          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <FormField
              label="Seita (opcional)"
              htmlFor="sect"
              help={<LoreTooltip summary={SECT_COPY.summary} sourceDocument={SOURCE_DOCUMENT} sourcePage={SECT_COPY.sourcePage} />}
            >
              <select
                id="sect"
                value={sect ?? ""}
                onChange={(e) => setSect((e.target.value || null) as Sect | null)}
                className={fieldInputClassName}
              >
                <option value="">Sem filiação</option>
                {SECTS.map((s) => (
                  <option key={s.value} value={s.value} disabled={
                    (s.value === "sabbat" && !settings.sabbat) || Boolean(settings.sects && !settings.sects.includes(s.value))
                  }>
                    {s.label}
                  </option>
                ))}
              </select>
              {!settings.sabbat && <p className="text-sm text-ink-muted">Sabá restrito à autorização da narração da crônica.</p>}
            </FormField>
            <FormField label="Data de nascimento" htmlFor="birth">
              <input type="date" id="birth" aria-describedby="real-age" value={birth} onChange={e => setBirth(e.target.value)} className={fieldInputClassName} />
              <p id="real-age" aria-live="polite" className="text-sm text-ink-muted">
                Idade real (privada) · {realAgeLabel(birth, settings.reference) ?? "Informe a data de nascimento"}
              </p>
            </FormField>
            <FormField label="Data do Abraço" htmlFor="embraceDate">
              <input
                id="embraceDate"
                type="date"
                value={embraceDate}
                onChange={(e) => setEmbraceDate(e.target.value)}
                className={fieldInputClassName}
              />
            </FormField>
            <FormField label="Idade ao ser Abraçado" htmlFor="declared">
              <input id="declared" type="number" min={0} placeholder={age === null ? "Desconhecida" : String(age)}
                value={declared} onChange={e => setDeclared(e.target.value)} className={fieldInputClassName} />
              <p aria-live="polite" className="text-sm text-ink-muted">{age === null ? "Idade declarada opcional" : "Pelas datas · " + age + " anos completos"}</p>
              {error && <p role="alert" className="text-sm text-accent-crimson-bright">{error}</p>}
            </FormField>
          </div>

          <FormField label="Senhor(a) (privado)" htmlFor="sire">
            <input
              id="sire"
              value={sireName}
              onChange={(e) => setSireName(e.target.value)}
              className={fieldInputClassName}
              placeholder="Nome do vampiro que te abraçou"
            />
          </FormField>
        </div>
      }
      canContinue={lineage !== null && !error && (lineage.lineage !== "caitiff" || !!suspectSect.trim())}
      onSave={async () => {
        const result = await saveLineageStepAction(characterId, version, {
          lineage: lineage?.lineage ?? "clan",
          clanId: lineage?.lineage === "clan" ? lineage.clanId : null,
          publicClanId: lineage?.lineage === "caitiff" ? publicClanId : null,
          suspectSect: lineage?.lineage === "caitiff" ? suspectSect.trim() : null,
          sireName,
          embraceDate: embraceDate || null,
          birthDate: birth, declared,
          sect,
        });
        if (result.version) setVersion(result.version);
        return result;
      }}
    />
  );
}
