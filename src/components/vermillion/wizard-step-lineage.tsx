"use client";

import { useState } from "react";
import { ClanSelector, type ClanOption, type LineageChoice } from "@/components/vermillion/clan-selector";
import { calendar, realAgeLabel } from "@/domain/v5/creation";
import { LINEAGE_LABELS, DISCIPLINE_LABELS } from "@/lib/v5-labels";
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
  const [acknowledged, setAcknowledged] = useState(false);
  const special = lineage?.lineage === "caitiff" || lineage?.lineage === "thin_blood";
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
    setAcknowledged(false);
    setPublicClanId(null);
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
          {special && (
            <section key={lineage.lineage} className={`space-y-3 rounded-lg border p-5 text-sm leading-relaxed motion-safe:animate-in motion-safe:fade-in-0 motion-safe:duration-300 ${lineage.lineage === "caitiff" ? "border-amber-700/60 bg-amber-950/20" : "border-accent-crimson bg-accent-crimson/10"}`}>
              {lineage.lineage === "caitiff" ? (
                <>
                  <p className="text-amber-300">Caitiff · Dificuldade alta</p>
                  <h2 className="font-display text-xl">Uma eternidade sem linhagem</h2>
                  <p>Na sociedade vampírica, o sangue carrega prestígio, proteção e pertencimento. Como Caitiff, seu personagem não possui uma linhagem reconhecida e poderá enfrentar preconceito, desconfiança, exclusão política e dificuldades para conquistar o respeito da Corte.</p>
                  <p>Sua condição também possui particularidades mecânicas, incluindo o Defeito Suspeito, restrições à aquisição de Status positivo durante a criação e custos próprios de evolução de Disciplinas.</p>
                  <p>Ocultar sua condição pode facilitar sua integração, mas a descoberta desse segredo poderá trazer consequências narrativas.</p>
                  <p>Recomendado para jogadores confortáveis com intrigas políticas, conflitos sociais e desafios narrativos adicionais.</p>
                </>
              ) : (
                <>
                  <p className="text-accent-crimson-bright">Sangue-Ralo · Dificuldade muito alta</p>
                  <h2 className="font-display text-xl">Entre a humanidade e a condenação</h2>
                  <p>Nem plenamente mortal, nem reconhecido como igual pelos demais vampiros, um Sangue-Ralo ocupa uma posição especialmente vulnerável na sociedade dos Membros. Sua existência poderá ser marcada por discriminação, exploração, perseguição e dificuldades de acesso à proteção e aos privilégios da Camarilla.</p>
                  <p>Suas capacidades sobrenaturais seguem regras próprias, incluindo particularidades relacionadas às Disciplinas, à Alquimia de Sangue-Ralo, às vantagens, aos defeitos e à sua natureza vampírica.</p>
                  <p>Ocultar sua verdadeira natureza é possível, mas sustentar essa identidade poderá representar um desafio constante.</p>
                  <p>Recomendado para jogadores preparados para uma experiência de sobrevivência, vulnerabilidade e elevada complexidade narrativa.</p>
                </>
              )}
              <p className="text-ink-muted">Orientação da Vermillion. A dificuldade não é uma classificação oficial do V5.</p>
              <label className="flex items-start gap-3">
                <input type="checkbox" required checked={acknowledged} className="mt-1 size-4 shrink-0 accent-accent-crimson"
                  onChange={event => setAcknowledged(event.target.checked)} />
                Estou ciente das dificuldades mecânicas, sociais e narrativas associadas à linhagem escolhida.
              </label>
            </section>
          )}
          {lineage?.lineage === "caitiff" && (
            <FormField label="Suspeito · Em qual seita você é suspeito?" htmlFor="suspectSect">
              <input id="suspectSect" className={fieldInputClassName} required maxLength={200}
                value={suspectSect} onChange={event => setSuspectSect(event.target.value)} />
            </FormField>
          )}
          {special && (
            <FormField label="Clã exibido em público" htmlFor="publicClan">
              <select id="publicClan" className={fieldInputClassName} value={publicClanId ?? ""}
                onChange={event => setPublicClanId(event.target.value || null)} aria-describedby="publicClanHint">
                <option value="">{LINEAGE_LABELS[lineage.lineage]}</option>
                {publicClanId && !clans.some(c => c.id === publicClanId) && (
                  <option value={publicClanId}>{publicClanId} (atual)</option>
                )}
                {clans.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
              <p className="mt-2 text-sm text-ink-muted" id="publicClanHint">
                Se declarar outro clã, a galeria e o Darkgram mostrarão esse clã no lugar da sua linhagem. Os textos públicos continuam visíveis. Revise-os para evitar revelar seu segredo.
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
              label="Seita (privada, opcional)"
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
      canContinue={lineage !== null && (!special || acknowledged) && !error && (lineage.lineage !== "caitiff" || !!suspectSect.trim())}
      onSave={async () => {
        if (special && !acknowledged) return { error: "Confirme a ciência das dificuldades da linhagem escolhida." };
        const result = await saveLineageStepAction(characterId, version, {
          lineage: lineage?.lineage ?? "clan",
          clanId: lineage?.lineage === "clan" ? lineage.clanId : null,
          publicClanId: special ? publicClanId : null,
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
