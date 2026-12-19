import type { CharacterSummary } from "@/types/character";
import type { WizardStepInfo } from "@/components/vermillion/wizard-stepper";

export function characterHref(character: CharacterSummary) {
  const editable = character.status === "draft" || character.status === "changes_requested";
  return editable
    ? `/app/personagens/${character.id}/editar/${resumeStep(character.creationStep)}`
    : `/app/personagens/${character.id}`;
}

/**
 * As 10 etapas do wizard O Abraço (0–9), conforme docs/UX_FLOW.md §3.
 * `pendingCount` é calculado em runtime a partir da validação de domínio
 * (Fase D) — aqui só o rótulo é fixo.
 */
export const WIZARD_STEP_TITLES = [
  "Introdução",
  "Identidade e conceito",
  "Linhagem e sociedade",
  "Atributos",
  "Perícias",
  "Disciplinas, predador e poderes",
  "Vantagens e Defeitos",
  "Humanidade e crenças",
  "História e aparência",
  "Revisão e envio",
] as const;

export function getWizardSteps(pendingByStep: Partial<Record<number, number>> = {}): WizardStepInfo[] {
  return WIZARD_STEP_TITLES.map((title, index) => ({
    index,
    title,
    pendingCount: pendingByStep[index],
  }));
}

/** Rascunho/pendência de ajuste: reabre o wizard na última etapa preenchida, nunca sempre na 1. */
export function resumeStep(creationStep: number): number {
  return Math.max(1, Math.min(creationStep, 9));
}
