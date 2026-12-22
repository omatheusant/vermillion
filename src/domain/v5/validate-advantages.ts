import type { AdvantagePick, ValidationIssue } from "./types";

/**
 * Orçamento de Vantagens/Defeitos na criação — docs/V5_RULES_MATRIX.md
 * §4: 7 pontos de Vantagens (Méritos/Antecedentes), 2 de Defeitos.
 * Vantagens/Defeitos do Tipo de Predador (source='predator_type') não
 * consomem esse orçamento — master doc, etapa 6.
 */
export const MERIT_BUDGET = 7;
export const FLAW_BUDGET = 2;

export function validateAdvantages(merits: AdvantagePick[], flaws: AdvantagePick[], budget = { merits: MERIT_BUDGET, flaws: FLAW_BUDGET }): ValidationIssue[] {
  const issues: ValidationIssue[] = [];

  const meritSpend = merits
    .filter((m) => m.source === "base_budget")
    .reduce((sum, m) => sum + m.dots, 0);
  const flawSpend = flaws
    .filter((f) => f.source === "base_budget")
    .reduce((sum, f) => sum + f.dots, 0);

  if (meritSpend > budget.merits) {
    issues.push({
      step: 6,
      field: "merits",
      message: `Orçamento de Vantagens excedido: ${meritSpend}/${budget.merits} pontos.`,
    });
  }

  if (flawSpend > budget.flaws) {
    issues.push({
      step: 6,
      field: "flaws",
      message: `Orçamento de Defeitos excedido: ${flawSpend}/${budget.flaws} pontos.`,
    });
  }

  // O catálogo restringe os custos individuais. Aliados e Favor de vida chegam a 6.
  for (const [items, max] of [[merits, 6], [flaws, 5]] as const) {
    if (items.some(p => !Number.isInteger(p.dots) || p.dots < 0 || p.dots > max)) {
      issues.push({ step: 6, field: "advantages", message: "Quantidade de pontos inválida." });
    }
  }
  return issues;
}
