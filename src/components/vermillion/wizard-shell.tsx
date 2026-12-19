import type { ReactNode } from "react";
import { WizardStepper, type WizardStepInfo } from "@/components/vermillion/wizard-stepper";
import { AutosaveIndicator, type AutosaveState } from "@/components/vermillion/autosave-indicator";

/**
 * Layout comum das etapas 1–9 do wizard O Abraço: stepper + formulário
 * em tela cheia (docs/UX_FLOW.md §3). Sem prévia lateral nas etapas de
 * preenchimento — o resumo completo do dossiê só aparece na Etapa 9
 * (Revisão), antes do envio.
 */
export function WizardShell({
  steps,
  currentStep,
  onStepSelect,
  autosaveState,
  form,
  footer,
}: {
  steps: WizardStepInfo[];
  currentStep: number;
  onStepSelect?: (index: number) => void;
  autosaveState: AutosaveState;
  form: ReactNode;
  footer: ReactNode;
}) {
  return (
    <div className="mx-auto max-w-5xl px-6 py-10">
      <div className="mb-6 md:hidden">
        <WizardStepper steps={steps} currentStep={currentStep} onStepSelect={onStepSelect} />
      </div>

      <div className="grid grid-cols-1 gap-8 md:grid-cols-[220px_minmax(0,1fr)]">
        <aside className="hidden md:block">
          <WizardStepper steps={steps} currentStep={currentStep} onStepSelect={onStepSelect} />
        </aside>

        <div className="min-w-0">
          <div className="mb-4 flex items-center justify-end">
            <AutosaveIndicator state={autosaveState} />
          </div>

          {form}

          <div className="mt-8">{footer}</div>
        </div>
      </div>
    </div>
  );
}
