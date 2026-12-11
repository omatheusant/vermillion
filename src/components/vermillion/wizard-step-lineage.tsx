"use client";

import { useState } from "react";
import { ClanSelector, type ClanOption, type LineageChoice } from "@/components/vermillion/clan-selector";
import { VelvetCard } from "@/components/vermillion/velvet-card";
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
  clans,
  hasSavedDisciplines,
  initial,
}: {
  characterId: string;
  initialVersion: number;
  clans: ClanOption[];
  hasSavedDisciplines: boolean;
  initial: {
    lineage: LineageChoice | null;
    sireName: string;
    embraceDate: string;
    sect: Sect | null;
  };
}) {
  const [version, setVersion] = useState(initialVersion);
  // Sem linhagem salva, o primeiro clã do carrossel já vem escolhido —
  // ninguém avança a etapa sem clã (o destaque é sempre a escolha).
  const [lineage, setLineage] = useState<LineageChoice | null>(
    initial.lineage ?? (clans[0] ? { lineage: "clan", clanId: clans[0].id } : { lineage: "caitiff" })
  );
  const [sireName, setSireName] = useState(initial.sireName);
  const [embraceDate, setEmbraceDate] = useState(initial.embraceDate);
  const [sect, setSect] = useState<Sect | null>(initial.sect);
  const [confirmedChange, setConfirmedChange] = useState(false);

  // Trocar de linhagem apaga as Disciplinas já salvas: em vez de perguntar a
  // cada página do carrossel, o aviso fica visível enquanto a escolha
  // difere da salva, e Continuar só libera com a confirmação marcada.
  const changesSavedLineage =
    initial.lineage !== null &&
    lineage !== null &&
    (initial.lineage.lineage !== lineage.lineage ||
      (initial.lineage.lineage === "clan" && lineage.lineage === "clan" && initial.lineage.clanId !== lineage.clanId));
  const needsConfirmation = hasSavedDisciplines && changesSavedLineage;

  function handleLineageChange(choice: LineageChoice) {
    setLineage(choice);
    setConfirmedChange(false);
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

          <ClanSelector clans={clans} value={lineage} onChange={handleLineageChange} />

          {needsConfirmation ? (
            <VelvetCard className="border-accent-crimson-bright/50">
              <p className="text-sm text-foreground">
                Este não é o clã salvo. Trocar de linhagem/clã apaga as Disciplinas já escolhidas na Etapa 5 — sua
                história e textos livres continuam intactos.
              </p>
              <label className="mt-3 flex items-center gap-2.5 text-sm text-foreground">
                <input
                  type="checkbox"
                  checked={confirmedChange}
                  onChange={(e) => setConfirmedChange(e.target.checked)}
                  className="size-4 accent-[var(--accent-crimson-deep)]"
                />
                Confirmo a troca de clã
              </label>
            </VelvetCard>
          ) : null}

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
                  <option key={s.value} value={s.value}>
                    {s.label}
                  </option>
                ))}
              </select>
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
      canContinue={lineage !== null && (!needsConfirmation || confirmedChange)}
      onSave={async () => {
        const result = await saveLineageStepAction(characterId, version, {
          lineage: lineage?.lineage ?? "clan",
          clanId: lineage?.lineage === "clan" ? lineage.clanId : null,
          sireName,
          embraceDate: embraceDate || null,
          sect,
        });
        if (result.version) setVersion(result.version);
        return result;
      }}
    />
  );
}
