"use client";

import { useState } from "react";
import { LoreTooltip } from "@/components/vermillion/lore-tooltip";
import { FormField, fieldInputClassName } from "@/components/vermillion/form-field";
import { WizardStepFrame } from "@/components/vermillion/wizard-step-frame";
import { saveIdentityStepAction } from "@/lib/wizard-actions";
import { AMBITION_COPY, DESIRE_COPY, SOURCE_DOCUMENT } from "@/lib/v5-copy";

export interface IdentityInitial {
  name: string;
  socialName: string;
  realName: string;
  apparentAge: string;
  nationality: string;
  occupation: string;
  concept: string;
  ambition: string;
  desire: string;
}

export function WizardStepIdentity({
  characterId,
  initialVersion,
  initial,
}: {
  characterId: string;
  initialVersion: number;
  initial: IdentityInitial;
}) {
  const [version, setVersion] = useState(initialVersion);
  const [values, setValues] = useState(initial);

  function set<K extends keyof IdentityInitial>(key: K, value: IdentityInitial[K]) {
    setValues((prev) => ({ ...prev, [key]: value }));
  }

  return (
    <WizardStepFrame
      characterId={characterId}
      currentStep={1}
      canContinue={values.name.trim().length > 0 && values.concept.trim().length > 0}
      form={
        <div>
          <h1 className="font-display text-2xl text-foreground">Identidade e conceito</h1>
          <p className="mt-1 text-sm text-ink-muted">
            Quem essa pessoa era antes do Abraço — e quem ela decidiu ser depois.
          </p>

          <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2">
            <FormField label="Nome completo" htmlFor="fullName">
              <input
                id="fullName"
                value={values.name}
                onChange={(e) => set("name", e.target.value)}
                className={fieldInputClassName}
              />
            </FormField>
            <FormField label="Nome social / apelido" htmlFor="socialName">
              <input
                id="socialName"
                value={values.socialName}
                onChange={(e) => set("socialName", e.target.value)}
                className={fieldInputClassName}
              />
            </FormField>
            <FormField label="Nome real (privado)" htmlFor="realName">
              <input id="realName" value={values.realName} maxLength={160} autoComplete="off"
                aria-describedby="realNameHint" className={fieldInputClassName}
                onChange={(event) => set("realName", event.target.value)} />
              <p id="realNameHint" className="text-sm text-ink-muted">
                Opcional. Só você e a narração veem esse nome em Segredos.
              </p>
            </FormField>
            <FormField label="Idade aparente" htmlFor="apparentAge">
              <input
                id="apparentAge"
                type="number"
                value={values.apparentAge}
                onChange={(e) => set("apparentAge", e.target.value)}
                className={fieldInputClassName}
              />
            </FormField>
            <FormField label="Nacionalidade" htmlFor="nationality">
              <input
                id="nationality"
                value={values.nationality}
                onChange={(e) => set("nationality", e.target.value)}
                className={fieldInputClassName}
              />
            </FormField>
            <FormField label="Ocupação mortal" htmlFor="occupation">
              <input
                id="occupation"
                value={values.occupation}
                onChange={(e) => set("occupation", e.target.value)}
                className={fieldInputClassName}
              />
              <p className="text-sm text-ink-muted">Você pode preencher com ‘Desempregado’ e procurar um emprego durante a crônica.</p>
            </FormField>
          </div>

          <div className="mt-4">
            <FormField
              label="Conceito"
              htmlFor="concept"
              help={<LoreTooltip summary="O conceito resume o personagem em uma frase — não precisa citar o clã." />}
            >
              <input
                id="concept"
                value={values.concept}
                onChange={(e) => set("concept", e.target.value)}
                className={fieldInputClassName}
              />
            </FormField>
          </div>

          <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
            <FormField
              label="Ambição (privada)"
              htmlFor="ambition"
              help={<LoreTooltip summary={AMBITION_COPY.summary} sourceDocument={SOURCE_DOCUMENT} sourcePage={AMBITION_COPY.sourcePage} />}
            >
              <textarea
                id="ambition"
                value={values.ambition}
                onChange={(e) => set("ambition", e.target.value)}
                rows={3}
                className={`${fieldInputClassName} resize-none`}
              />
            </FormField>
            <FormField
              label="Desejo (privado)"
              htmlFor="desire"
              help={<LoreTooltip summary={DESIRE_COPY.summary} sourceDocument={SOURCE_DOCUMENT} sourcePage={DESIRE_COPY.sourcePage} />}
            >
              <textarea
                id="desire"
                value={values.desire}
                onChange={(e) => set("desire", e.target.value)}
                rows={3}
                className={`${fieldInputClassName} resize-none`}
              />
            </FormField>
          </div>
        </div>
      }
      onSave={async () => {
        const result = await saveIdentityStepAction(characterId, version, {
          name: values.name,
          socialName: values.socialName,
          realName: values.realName,
          apparentAge: values.apparentAge ? Number(values.apparentAge) : null,
          nationality: values.nationality,
          occupation: values.occupation,
          concept: values.concept,
          ambition: values.ambition,
          desire: values.desire,
        });
        if (result.version) setVersion(result.version);
        return result;
      }}
    />
  );
}
