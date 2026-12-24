"use client";

import { useMemo, useState } from "react";
import { advantageName } from "@/domain/v5/advantages-guide";
import { reservedForCaitiff, advantageIssues, detailQuestion, draftTraits, matchesAdvantage, purchasedDots, repeatable, type AdvantageContext } from "@/domain/v5/advantage-rules";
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
import { ADVANTAGES_BUDGET_COPY } from "@/lib/v5-copy";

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
  initialFlaws, context, budget,
}: {
  characterId: string;
  initialVersion: number;
  catalog: AdvantageCatalogItem[];
  lineage: string;
  initialMerits: AdvantagePickDraft[];
  initialFlaws: AdvantagePickDraft[];
  budget: {merits:number;flaws:number};
  context: AdvantageContext;
}) {
  const { bonus } = context;
  const [query, setQuery] = useState("");
  const [version, setVersion] = useState(initialVersion);
  const [merits, setMerits] = useState<AdvantagePickDraft[]>(initialMerits);
  const [flaws, setFlaws] = useState<AdvantagePickDraft[]>(initialFlaws);
  const [showCustomMerit, setShowCustomMerit] = useState(false);
  const [showCustomFlaw, setShowCustomFlaw] = useState(false);

  const meritPicks = useMemo(() => merits.map((m) => ({ dots: m.dots, source: "base_budget" as const })), [merits]);
  const flawPicks = useMemo(() => flaws.map((f) => ({ dots: f.dots, source: "base_budget" as const })), [flaws]);
  const issues = useMemo(() => validateAdvantages(meritPicks, flawPicks, budget), [meritPicks, flawPicks, budget]);

  const rules = advantageIssues(catalog, merits, flaws, context);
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
    options: AdvantageCatalogItem[],
    points: Record<string, number>,
  ) {
    const rows = draftTraits(options, items, points);
    const controls = items.map((item, index) => ({
      item, index, catalogItem: catalogItemFor(options, item.refId),
      granted: rows.find(row => row.id === String(index))?.predatorDots ?? 0,
    }));
    for (const row of rows) {
      if (!row.predatorDots || !row.id.startsWith("predator-")) continue;
      const name = advantageName(row.custom_label ?? "");
      const catalogItem = options.find(c => advantageName(c.name) === name);
      controls.push({
        item: { refId: catalogItem?.id ?? null, customLabel: name, dots: 0 },
        index: -1, catalogItem, granted: row.predatorDots,
      });
    }
    return (
      <div className="space-y-2">
        {controls.map(({item, index, catalogItem, granted}) => {
          const automatic = index < 0;
          const isRepeatable = catalogItem ? repeatable(catalogItem.name) : false;
          const question = catalogItem && detailQuestion(catalogItem.name);
          const total = item.dots + granted;
          const name = advantageName(catalogItem?.name ?? item.customLabel);
          const fixed = automatic && (!catalogItem || isRepeatable || granted >= catalogItem.dots_max);
          return (
            <VelvetCard key={granted ? "predator-" + name : index} className="p-3">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0 flex-1">
                  {catalogItem || automatic ? (
                    <p className="font-badge text-xs uppercase tracking-[0.08em] text-foreground">{name}</p>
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
                  {!catalogItem && !automatic ? (
                    <p className="mt-1 text-[0.7rem] text-accent-crimson-bright/80">
                      Item personalizado — fica sujeito à revisão do narrador (não está no catálogo verificado).
                    </p>
                  ) : null}
                  {!automatic && (question || isRepeatable) ? (
                    <label className="mt-2 block text-sm">
                      {question ?? "Detalhe narrativo (opcional)"}
                      <input
                        required={!!question}
                        value={item.customLabel}
                        onChange={(e) =>
                          setItems((prev) => prev.map((it, i) => (i === index ? { ...it, customLabel: e.target.value } : it)))
                        }
                        className={`${fieldInputClassName} mt-2 py-1.5 text-sm`}
                      />
                    </label>
                  ) : null}
                </div>
                {!automatic && <button
                  type="button"
                  onClick={() => setItems((prev) => prev.filter((_, i) => i !== index))}
                  className="shrink-0 text-ink-muted hover:text-accent-crimson-bright"
                  aria-label={granted ? "Remover pontos comprados de " + name : "Remover"}
                >
                  <X className="size-4" />
                </button>}
              </div>
              <div className="mt-2">
                {granted > 0 && (
                  <p className="mb-2 text-sm text-ink-muted" aria-live="polite">
                    {total} no total · {granted} do predador + {item.dots} do orçamento
                  </p>
                )}
                {fixed ? null : catalogItem && catalogItem.dots_min === catalogItem.dots_max ? (
                  <span className="font-badge text-[0.65rem] uppercase tracking-[0.08em] text-ornament-gold">
                    {dotsLabel(catalogItem)}
                  </span>
                ) : (
                  <DotsInput
                    label={granted ? "Pontos totais" : "Pontos"}
                    value={total}
                    min={granted || (catalogItem?.dots_min ?? 1)}
                    max={catalogItem?.dots_max ?? 5}
                    onChange={(value) => {
                      const dots = purchasedDots(value, granted, catalogItem?.dots_min ?? 1);
                      if (automatic) {
                        if (dots) setItems(prev => [...prev, {refId: item.refId, customLabel: "", dots}]);
                      } else if (granted && !dots) {
                        setItems(prev => prev.filter((_, i) => i !== index));
                      } else {
                        setItems(prev => prev.map((it, i) => i === index ? {...it, dots} : it));
                      }
                    }}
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
    points: Record<string, number>,
    showCustom: boolean,
    setShowCustom: (v: boolean) => void,
  ) {
    const selectedIds = new Set(items.map((i) => i.refId).filter((id): id is string => id !== null));
    const grantedNames = new Set(Object.keys(points).map(advantageName));
    const toOffer = catalogOptions.filter(c =>
      (!["Arcaico","Vivendo no Passado"].includes(c.name) || context.ancilla) &&
      (c.name !== "Favor de vida" || context.lifeBoon) &&
      !(reservedForCaitiff(c.name) && lineage === "caitiff") &&
      (repeatable(c.name) || (!selectedIds.has(c.id) && !grantedNames.has(advantageName(c.name)))) &&
      matchesAdvantage(c.name, query)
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
                <AdvantageReference name={c.name} summary={c.summary} />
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
      canContinue={!issues.length && !rules.length && meritSpend === budget.merits && flawSpend === budget.flaws}
      form={
        <div>
          <h1 className="font-display text-2xl text-foreground">Vantagens, Defeitos e Antecedentes</h1>
          <p className="mt-1 inline-flex items-center gap-1.5 text-sm text-ink-muted">
            Orçamento: {budget.merits} pontos de Vantagens, {budget.flaws} de Defeitos.
            <LoreTooltip
              {...ADVANTAGES_BUDGET_COPY}
            />
          </p>
          <div className="mt-3">
            <GuideLink volume="vantagens-e-defeitos" page={1} title="Vantagens e Defeitos · Abrir guia no Acervo" />
            <p className="text-sm text-ink-muted">Consulte os efeitos antes de adicionar. O guia abre em outra aba e mantém a ficha aberta aqui.</p>
          </div>
          <div className="mt-4 rounded-sm border border-border p-3 text-sm">
            <p>Refúgio é o antecedente de 1 a 3 pontos chamado Refúgio Base no guia. As melhorias são compradas à parte.</p>
            <button type="button" className="mr-4 py-2 underline" onClick={() => setQuery("Refúgio")}>Mostrar Refúgio e melhorias</button>
            <GuideLink volume="vantagens-e-defeitos" page={8} title="Refúgio no guia" />
          </div>
          {lineage === "caitiff" && <p className="mt-2 text-sm">Suspeito (●) é automático e não conta para os pontos de Defeitos. Caitiff não pode iniciar com Status.</p>}
          {lineage === "thin_blood" && <p className="mt-2 text-sm">Escolha de 1 a 3 Qualidades exclusivas e a mesma quantidade de Defeitos exclusivos. Esses pares não gastam pontos.</p>}
          {matchesAdvantage("Favor Favores Favor trivial Favor maior", query) && (
            <details className="mt-3 text-sm">
              <summary className="cursor-pointer">Favores na crônica</summary>
              <p className="my-2 text-ink-muted">Um favor trivial é uma cortesia. Um favor maior envolve risco ou custo significativo. Na criação, compre Favor Menor ou, com autorização da narração, Favor de vida.</p>
              <GuideLink volume="vantagens-e-defeitos" page={7} title="Favores no guia" />
            </details>
          )}
          <label className="mt-5 block text-sm">Buscar vantagens e defeitos
            <input type="search" className={fieldInputClassName + " mt-1"} placeholder="Ex. Sempre Preparado, Refúgio ou Máscara"
              value={query} onChange={event => setQuery(event.target.value)} />
          </label>
          <div className="mt-6">
            <h2 className="font-badge text-xs uppercase tracking-[0.12em] text-ink-muted">
              Vantagens ({meritSpend}/{budget.merits} do orçamento)
            </h2>
            <div className="mt-2">{renderSelected(merits, setMerits, meritCatalog, bonus.merits)}</div>
            {renderAvailable(merits, setMerits, meritCatalog, bonus.merits, showCustomMerit, setShowCustomMerit)}
          </div>

          <div className="mt-6">
            <h2 className="font-badge text-xs uppercase tracking-[0.12em] text-ink-muted">
              Defeitos ({flawSpend}/{budget.flaws})
            </h2>
            <div className="mt-2">{renderSelected(flaws, setFlaws, flawCatalog, bonus.flaws)}</div>
            {renderAvailable(flaws, setFlaws, flawCatalog, bonus.flaws, showCustomFlaw, setShowCustomFlaw)}
          </div>

          {rules.map((message, i) => <p key={i} className="mt-2 text-sm text-accent-crimson-bright">{message}</p>)}
          {(meritSpend < budget.merits || flawSpend < budget.flaws) && <p className="mt-3 text-sm" role="status">
            Para avançar, distribua mais {Math.max(0,budget.merits-meritSpend)} em Vantagens e {Math.max(0,budget.flaws-flawSpend)} em Defeitos.
          </p>}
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
