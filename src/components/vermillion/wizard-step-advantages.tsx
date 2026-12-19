"use client";

import { useMemo, useState } from "react";
import { advantageName } from "@/domain/v5/advantages-guide";
import { normalize } from "@/domain/v5/predators";
import { GuideLink } from "./guide-reference";
import { AdvantageReference } from "./advantage-reference";
import { Plus, X } from "lucide-react";
import { VelvetCard } from "@/components/vermillion/velvet-card";
import { Button } from "@/components/ui/button";
import { DotsInput } from "@/components/vermillion/dots-input";
import { fieldInputClassName } from "@/components/vermillion/form-field";
import { LoreTooltip } from "@/components/vermillion/lore-tooltip";
import { WizardStepFrame } from "@/components/vermillion/wizard-step-frame";
import { saveAdvantagesStepAction } from "@/lib/wizard-actions";
import { validateAdvantages } from "@/domain/v5";
import { ADVANTAGES_BUDGET_COPY, SOURCE_DOCUMENT } from "@/lib/v5-copy";

export interface AdvantageCatalogItem {
  id: string;
  kind: "merit" | "flaw" | "background";
  name: string;
  dots_min: number;
  dots_max: number;
  summary: string | null;
  lineage_restriction: string | null;
  source_document?: string | null;
  source_page?: string | null;
}

export interface AdvantagePickDraft {
  refId: string | null;
  customLabel: string;
  dots: number;
}

/**
 * Vantagens/Defeitos que o corebook permite escolher mais de uma vez,
 * cada ocorrência representando um detalhe narrativo diferente (ex.:
 * Maldição Folclórica contra prata e, à parte, contra água benta) —
 * docs/V5_RULES_MATRIX.md §10 / seed de reference_advantages. Todo outro
 * item do catálogo só pode ser escolhido uma vez por ficha.
 */
const REPEATABLE_ADVANTAGE_NAMES = new Set(["Maldição Folclórica", "Bloqueio Folclórico"]);

function dotsLabel(item: AdvantageCatalogItem) {
  if (item.dots_max === 0) return "Sem custo em pontos";
  if (item.dots_min === item.dots_max) return `${item.dots_min} ponto${item.dots_min === 1 ? "" : "s"}`;
  return `${item.dots_min}–${item.dots_max} pontos`;
}

export function WizardStepAdvantages({
  characterId,
  initialVersion,
  catalog,
  lineage,
  initialMerits,
  initialFlaws, bonus, budget,
}: {
  characterId: string;
  initialVersion: number;
  catalog: AdvantageCatalogItem[];
  lineage: string;
  initialMerits: AdvantagePickDraft[];
  initialFlaws: AdvantagePickDraft[];
  budget: {merits:number;flaws:number};
  bonus: { merits: Record<string,number>; flaws: Record<string,number> };
}) {
  const [query, setQuery] = useState("");
  const [version, setVersion] = useState(initialVersion);
  const [merits, setMerits] = useState<AdvantagePickDraft[]>(initialMerits);
  const [flaws, setFlaws] = useState<AdvantagePickDraft[]>(initialFlaws);
  const [showCustomMerit, setShowCustomMerit] = useState(false);
  const [showCustomFlaw, setShowCustomFlaw] = useState(false);

  const meritPicks = useMemo(() => merits.map((m) => ({ dots: m.dots, source: "base_budget" as const })), [merits]);
  const flawPicks = useMemo(() => flaws.map((f) => ({ dots: f.dots, source: "base_budget" as const })), [flaws]);
  const issues = useMemo(() => validateAdvantages(meritPicks, flawPicks, budget), [meritPicks, flawPicks, budget]);

  const meritSpend = merits.reduce((sum, m) => sum + m.dots, 0);
  const flawSpend = flaws.reduce((sum, f) => sum + f.dots, 0);

  const availableCatalog = catalog.filter((c) => !c.lineage_restriction || c.lineage_restriction === lineage);
  const meritCatalog = availableCatalog.filter((c) => c.kind === "merit" || c.kind === "background");
  const flawCatalog = availableCatalog.filter((c) => c.kind === "flaw");

  function catalogItemFor(catalogOptions: AdvantageCatalogItem[], refId: string | null) {
    return catalogOptions.find((c) => c.id === refId);
  }

  function addCatalogItem(setItems: typeof setMerits, catalogItem: AdvantageCatalogItem) {
    setItems((prev) => [...prev, { refId: catalogItem.id, customLabel: "", dots: catalogItem.dots_min }]);
  }

  function addCustomItem(setItems: typeof setMerits) {
    setItems((prev) => [...prev, { refId: null, customLabel: "", dots: 1 }]);
  }

  function renderSelected(
    items: AdvantagePickDraft[],
    setItems: typeof setMerits,
    catalogOptions: AdvantageCatalogItem[],
  ) {
    return (
      <div className="space-y-2">
        {items.map((item, index) => {
          const catalogItem = catalogItemFor(catalogOptions, item.refId);
          const isRepeatable = catalogItem ? REPEATABLE_ADVANTAGE_NAMES.has(catalogItem.name) : false;
          return (
            <VelvetCard key={index} className="p-3">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0 flex-1">
                  {catalogItem ? (
                    <p className="font-badge text-xs uppercase tracking-[0.08em] text-foreground">{advantageName(catalogItem.name)}</p>
                  ) : (
                    <input
                      value={item.customLabel}
                      onChange={(e) =>
                        setItems((prev) => prev.map((it, i) => (i === index ? { ...it, customLabel: e.target.value } : it)))
                      }
                      placeholder="Nome da Vantagem/Defeito personalizado"
                      className={`${fieldInputClassName} py-1.5 text-sm`}
                    />
                  )}
                  {catalogItem && <AdvantageReference name={catalogItem.name} summary={catalogItem.summary} />}
                  {!catalogItem ? (
                    <p className="mt-1 text-[0.7rem] text-accent-crimson-bright/80">
                      Item personalizado — fica sujeito à revisão do narrador (não está no catálogo verificado).
                    </p>
                  ) : null}
                  {isRepeatable ? (
                    <input
                      value={item.customLabel}
                      onChange={(e) =>
                        setItems((prev) => prev.map((it, i) => (i === index ? { ...it, customLabel: e.target.value } : it)))
                      }
                      placeholder="Detalhe narrativo (ex.: luz ultravioleta)"
                      className={`${fieldInputClassName} mt-2 py-1.5 text-xs`}
                    />
                  ) : null}
                </div>
                <button
                  type="button"
                  onClick={() => setItems((prev) => prev.filter((_, i) => i !== index))}
                  className="shrink-0 text-ink-muted hover:text-accent-crimson-bright"
                  aria-label="Remover"
                >
                  <X className="size-4" />
                </button>
              </div>
              <div className="mt-2">
                {catalogItem && catalogItem.dots_min === catalogItem.dots_max ? (
                  <span className="font-badge text-[0.65rem] uppercase tracking-[0.08em] text-ornament-gold">
                    {dotsLabel(catalogItem)}
                  </span>
                ) : (
                  <DotsInput
                    label="Pontos"
                    value={item.dots}
                    min={catalogItem?.dots_min ?? 1}
                    max={catalogItem?.dots_max ?? 5}
                    onChange={(value) =>
                      setItems((prev) =>
                        prev.map((it, i) =>
                          i === index ? { ...it, dots: Math.max(catalogItem?.dots_min ?? 1, value) } : it,
                        ),
                      )
                    }
                  />
                )}
              </div>
            </VelvetCard>
          );
        })}
      </div>
    );
  }

  function renderAvailable(
    items: AdvantagePickDraft[],
    setItems: typeof setMerits,
    catalogOptions: AdvantageCatalogItem[],
    showCustom: boolean,
    setShowCustom: (v: boolean) => void,
  ) {
    const selectedIds = new Set(items.map((i) => i.refId).filter((id): id is string => id !== null));
    const toOffer = catalogOptions.filter(c =>
      (REPEATABLE_ADVANTAGE_NAMES.has(c.name) || !selectedIds.has(c.id)) &&
      normalize(c.name + " " + advantageName(c.name)).includes(normalize(query))
    ).sort((a, b) => advantageName(a.name).localeCompare(advantageName(b.name), "pt-BR"));

    return (
      <div className="mt-3">
        <p className="font-badge text-[0.65rem] uppercase tracking-[0.1em] text-ink-muted">Catálogo disponível</p>
        <div className="mt-2 max-h-96 divide-y divide-border overflow-y-auto rounded-sm border border-border">
          {toOffer.length === 0 && <p className="p-3 text-sm text-ink-muted">Nenhuma opção disponível para esta busca.</p>}
          {toOffer.map(c => (
            <div key={c.id} className="flex items-start gap-2 p-3">
              <div className="min-w-0 flex-1 wrap-anywhere">
                <p className="text-sm font-medium">{advantageName(c.name)}</p>
                <span className="text-xs text-ink-muted">{c.kind === "background" ? "Antecedente" : c.kind === "flaw" ? "Defeito" : "Qualidade"} · {dotsLabel(c)}</span>
                <AdvantageReference name={c.name} summary={c.summary} compact />
              </div>
              <Button type="button" variant="outline" size="sm" aria-label={"Adicionar " + advantageName(c.name)}
                onClick={() => addCatalogItem(setItems, c)}>
                <Plus aria-hidden="true" /><span className="hidden sm:inline">Adicionar</span>
              </Button>
            </div>
          ))}
        </div>
        <div className="mt-3">
          {showCustom ? (
            <Button type="button" variant="outline" size="sm" onClick={() => addCustomItem(setItems)}>
              <Plus className="size-3.5" /> Adicionar personalizado
            </Button>
          ) : (
            <button
              type="button"
              onClick={() => setShowCustom(true)}
              className="text-xs text-ink-muted underline-offset-2 hover:text-foreground hover:underline"
            >
              Não achou na lista? Adicionar algo fora do catálogo.
            </button>
          )}
        </div>
      </div>
    );
  }

  return (
    <WizardStepFrame
      characterId={characterId}
      currentStep={6}
      canContinue={issues.length === 0}
      form={
        <div>
          <h1 className="font-display text-2xl text-foreground">Vantagens, Defeitos e Antecedentes</h1>
          <p className="mt-1 inline-flex items-center gap-1.5 text-sm text-ink-muted">
            Orçamento: {budget.merits} pontos de Vantagens, {budget.flaws} de Defeitos.
            <LoreTooltip
              summary={ADVANTAGES_BUDGET_COPY.summary}
              sourceDocument={SOURCE_DOCUMENT}
              sourcePage={ADVANTAGES_BUDGET_COPY.sourcePage}
            />
          </p>
          <div className="mt-3">
            <GuideLink volume="vantagens-e-defeitos" page={1} title="Vantagens e Defeitos · Abrir guia no Acervo" />
            <p className="text-sm text-ink-muted">Consulte os efeitos antes de adicionar. O guia abre em outra aba e mantém a ficha aberta aqui.</p>
          </div>
          <p className="mt-3 text-sm">Predador · fora do orçamento</p>
          {[bonus.merits,bonus.flaws].map((items,i) => <p key={i} className="text-sm text-ink-muted">
            {i ? "Defeitos" : "Vantagens"} · {Object.entries(items).map(([k,n]) => advantageName(k) + " " + n).join(", ") || "—"}
          </p>)}
          <label className="mt-5 block text-sm">Buscar vantagens e defeitos
            <input type="search" className={fieldInputClassName + " mt-1"} placeholder="Ex. Máscara, Rebanho ou Laço"
              value={query} onChange={event => setQuery(event.target.value)} />
          </label>
          <div className="mt-6">
            <h2 className="font-badge text-xs uppercase tracking-[0.12em] text-ink-muted">
              Vantagens ({meritSpend}/{budget.merits})
            </h2>
            <div className="mt-2">{renderSelected(merits, setMerits, meritCatalog)}</div>
            {renderAvailable(merits, setMerits, meritCatalog, showCustomMerit, setShowCustomMerit)}
          </div>

          <div className="mt-6">
            <h2 className="font-badge text-xs uppercase tracking-[0.12em] text-ink-muted">
              Defeitos ({flawSpend}/{budget.flaws})
            </h2>
            <div className="mt-2">{renderSelected(flaws, setFlaws, flawCatalog)}</div>
            {renderAvailable(flaws, setFlaws, flawCatalog, showCustomFlaw, setShowCustomFlaw)}
          </div>

          {issues.length > 0 ? <p className="mt-4 text-xs text-accent-crimson-bright">{issues[0].message}</p> : null}
        </div>
      }
      onSave={async () => {
        const result = await saveAdvantagesStepAction(
          characterId,
          version,
          merits.map((m) => {
            const catalogItem = catalogItemFor(meritCatalog, m.refId);
            return {
              kind: catalogItem?.kind === "background" ? ("background" as const) : ("merit" as const),
              refId: m.refId,
              customLabel: m.customLabel || null,
              dots: m.dots,
              source: "base_budget" as const,
            };
          }),
          flaws.map((f) => ({
            refId: f.refId,
            customLabel: f.customLabel || null,
            dots: f.dots,
            source: "base_budget" as const,
          })),
        );
        if (result.version) setVersion(result.version);
        return result;
      }}
    />
  );
}
