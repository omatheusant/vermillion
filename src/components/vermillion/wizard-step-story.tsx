"use client";

import { Maximize2 } from "lucide-react";
import { useRef, useState, type ChangeEvent } from "react";
import { FormField, fieldInputClassName } from "@/components/vermillion/form-field";
import { WizardStepFrame } from "@/components/vermillion/wizard-step-frame";
import { CharacterPortraitUploader } from "@/components/vermillion/character-portrait-uploader";
import { saveStoryStepAction } from "@/lib/wizard-actions";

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

function WritingField({ field, value, change }: { field: TextKey; value: string; change: (text: string) => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const inline = useRef<HTMLTextAreaElement>(null);
  const expanded = useRef<HTMLTextAreaElement>(null);
  const [label, prompt] = labels[field];
  const words = value.match(/\S+/gu)?.length ?? 0;
  const count = words + (words === 1 ? " palavra" : " palavras") + (field === "features" ? " · " + value.length + "/2000" : "");
  const area = {
    value, placeholder: prompt, maxLength: field === "features" ? 2000 : undefined,
    onChange: (e: ChangeEvent<HTMLTextAreaElement>) => change(e.target.value),
    spellCheck: true, lang: "pt-BR",
  };
  function moveCursor(from: HTMLTextAreaElement, to: HTMLTextAreaElement) {
    to.focus({ preventScroll: true });
    to.setSelectionRange(from.selectionStart, from.selectionEnd);
    to.scrollTop = from.scrollTop;
  }
  return (
    <div className="min-w-0">
      <div className="mb-2 flex items-center justify-between gap-3">
        <label className="font-display text-xl" htmlFor={field}>{label}</label>
        <button type="button" className="flex min-h-10 items-center gap-2 text-sm underline-offset-4 hover:underline"
          aria-label={"Ampliar " + label} onClick={() => {
            dialog.current!.showModal();
            moveCursor(inline.current!, expanded.current!);
          }}><Maximize2 size={15} aria-hidden />Ampliar</button>
      </div>
      <textarea {...area} id={field} ref={inline} rows={["humanHistory","embraceAccount","afterEmbrace","publicStory"].includes(field) ? 7 : 4}
        className={fieldInputClassName + " block resize-y px-4! py-3! text-base! leading-7! [field-sizing:content] min-h-36! max-h-[60dvh]"} />
      <p className="mt-1 text-right text-xs text-ink-muted">{count}</p>
      <dialog ref={dialog} aria-labelledby={field + "-heading"}
        className="writing-dialog m-auto h-[94dvh] max-h-[94dvh] w-[96vw] max-w-4xl border border-border bg-background text-foreground backdrop:bg-black/90"
        onClose={() => moveCursor(expanded.current!, inline.current!)}>
        <div className="mx-auto flex h-full max-w-[74ch] flex-col gap-4 p-4 sm:p-7">
          <div className="flex items-center justify-between gap-3">
            <h3 id={field + "-heading"} className="font-display text-2xl">{label}</h3>
            <button type="button" className="min-h-11 cursor-pointer! rounded-sm border border-border px-4" onClick={() => dialog.current?.close()}>Voltar</button>
          </div>
          <textarea {...area} aria-label={label} ref={expanded}
            className="min-h-0 flex-1 resize-none bg-transparent p-2 text-base leading-8 outline-offset-2 sm:text-lg sm:leading-9" />
          <p className="text-sm text-ink-muted">{count} · Volte à ficha para salvar.</p>
        </div>
      </dialog>
    </div>
  );
}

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
    <WritingField key={field} field={field} value={values[field]} change={text => set(field, text)} />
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
                  text.trim() && <p key={name} className="whitespace-pre-wrap break-words"><strong>{name}</strong> · {text}</p>)}
              </details>}
            </div>
          </div>

          <div>
            <h2 className="font-badge text-xs uppercase tracking-[0.1em] text-accent-crimson-bright">
              Só você e a narração
            </h2>
            <div className="mt-3 grid grid-cols-1 gap-4 sm:grid-cols-2">
              <FormField label="Geração" htmlFor="generation">
                <input id="generation" type="number" min={1} max={16} value={values.generation}
                  onChange={e => set("generation", e.target.value)} className={fieldInputClassName} />
              </FormField>
              <FormField label="Ressonância" htmlFor="resonance">
                <input id="resonance" maxLength={160} value={values.resonance}
                  onChange={e => set("resonance", e.target.value)} className={fieldInputClassName} />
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
        const result = await saveStoryStepAction(characterId, version, values);
        if (result.version) setVersion(result.version);
        return result;
      }}
    />
  );
}
