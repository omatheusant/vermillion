"use client";

import { useState } from "react";
import { StoryEditor } from "./story-editor";
import { StoryText } from "./story-text";
import { FormField, fieldInputClassName } from "@/components/vermillion/form-field";
import { WizardStepFrame } from "@/components/vermillion/wizard-step-frame";
import { CharacterPortraitUploader } from "@/components/vermillion/character-portrait-uploader";
import { saveStoryStepAction } from "@/lib/wizard-actions";
import { MAX_GENERATION } from "@/domain/v5/types";

export interface StoryInitial {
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
}

type TextKey = Exclude<keyof StoryInitial, "generation" | "resonance">;
const labels: Record<TextKey, [string, string]> = {
  appearance: ["Aparência", "O que alguém percebe quando vê seu personagem pela primeira vez?"],
  personality: ["Personalidade", "Como ele fala, reage e se comporta em público?"],
  publicStory: ["História pública (opcional)", "O que os outros personagens sabem ou ouviram sobre ele?"],
  features: ["Traços distintivos", "Marcas, gestos ou detalhes que podem denunciar sua identidade."],
  humanHistory: ["História humana", "Onde vivia? Quem era importante para ele antes do Abraço?"],
  embraceAccount: ["Relato do Abraço", "O que aconteceu na última noite de sua vida mortal?"],
  afterEmbrace: ["Vida após o Abraço", "Como aprendeu a sobreviver? O que mudou desde então?"],
  havenNotes: ["Refúgio", "Onde passa o dia? Quem conhece o lugar?"],
  relationships: ["Relações", "Aliados, afetos, dívidas e rivalidades."],
  possessions: ["Pertences e inventário", "O que leva consigo e o que guarda em segurança?"],
  privateNotes: ["Notas privadas e segredos", "O que só a narração deve saber?"],
};

export function WizardStepStory({
  characterId,
  initialVersion,
  initial,
  initialPortraitUrl,
  concealed,
}: {
  concealed: boolean;
  characterId: string;
  initialVersion: number;
  initial: StoryInitial;
  initialPortraitUrl: string | null;
}) {
  const [version, setVersion] = useState(initialVersion);
  const [values, setValues] = useState(initial);

  function set<K extends keyof StoryInitial>(key: K, value: StoryInitial[K]) {
    setValues((prev) => ({ ...prev, [key]: value }));
  }

  const write = (field: TextKey) => (
    <StoryEditor key={field} label={labels[field][0]} prompt={labels[field][1]} limit={field === "features" ? 2000 : undefined} value={values[field]} change={text => set(field, text)} />
  );

  return (
    <WizardStepFrame
      characterId={characterId}
      currentStep={8}
      form={
        <div className="space-y-6">
          <div>
            <h1 className="font-display text-2xl text-foreground">História e aparência</h1>
            <p className="mt-1 text-sm text-ink-muted">
              Use Ampliar para escrever sem distrações. Salve o rascunho ao terminar.
            </p>
          </div>

          <div>
            <h2 className="font-badge text-xs uppercase tracking-[0.1em] text-ink-muted">Perfil público</h2>
            <p className="mt-2 text-sm text-ink-muted">{concealed ? "Enquanto você declarar outro clã, os textos pessoais ficam restritos a você e à narração. O retrato continua público após a publicação." : "Depois da publicação, outros jogadores poderão ler estes textos."}</p>
            <div className="mt-3">
              <CharacterPortraitUploader
                characterId={characterId}
                version={version}
                onVersionChange={setVersion}
                currentUrl={initialPortraitUrl}
              />
            </div>
            <div className="mt-5 space-y-5">
              {write("appearance")}
              {write("personality")}
              {write("publicStory")}
              {!concealed && <details className="space-y-2 text-sm">
                <summary className="cursor-pointer">Ver como outro jogador</summary>
                {[["Aparência", values.appearance], ["Personalidade",values.personality], ["História pública",values.publicStory]].map(([name,text]) =>
                  text.trim() && <div key={name}><strong>{name}</strong><StoryText value={text} /></div>)}
              </details>}
            </div>
          </div>

          <div>
            <h2 className="font-badge text-xs uppercase tracking-[0.1em] text-accent-crimson-bright">
              Só você e a narração
            </h2>
            <div className="mt-3 grid grid-cols-1 gap-4 sm:grid-cols-2">
              <FormField label={`Geração (1ª a ${MAX_GENERATION}ª)`} htmlFor="generation">
                <input id="generation" type="number" min={1} max={MAX_GENERATION} value={values.generation}
                  onChange={e => set("generation", e.target.value)} className={fieldInputClassName} />
              </FormField>
              <FormField label="Ressonância" htmlFor="resonance">
                <input id="resonance" maxLength={160} value={values.resonance}
                  aria-describedby="resonance-help" placeholder="Ex.: Colérica (raiva)"
                  onChange={e => set("resonance", e.target.value)} className={fieldInputClassName} />
                <p id="resonance-help" className="text-sm leading-relaxed text-ink-muted">
                  A ressonância é a marca que as emoções da vítima deixam no sangue.
                  Anote a da última alimentação do seu vampiro, como colérica (raiva),
                  melancólica (tristeza), fleumática (calma) ou sanguínea (paixão).
                  Se a narração ainda não a definiu, deixe em branco.
                </p>
              </FormField>
            </div>
            <div className="mt-5 space-y-5">
              {write("features")}
              {write("humanHistory")}
              {write("embraceAccount")}
              {write("afterEmbrace")}
              {write("havenNotes")}
              {write("relationships")}
              {write("possessions")}
              {write("privateNotes")}
            </div>
          </div>
        </div>
      }
      onSave={async () => {
        if (values.features.length > 2000) return { error: "Reduza os traços distintivos a 2000 caracteres, incluindo a formatação." };
        const result = await saveStoryStepAction(characterId, version, values);
        if (result.version) setVersion(result.version);
        return result;
      }}
    />
  );
}
