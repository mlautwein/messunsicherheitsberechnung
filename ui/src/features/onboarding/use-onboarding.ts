/**
 * Hook-Schicht über `onboarding.ts`: sammelt Projektstatus, Sitzungssignale und
 * die persistierten Onboarding-Flags und liefert eine fertige Sicht für die
 * Onboarding-Karten (docs/17 §3.2/§3.3).
 */
import { useMemo } from "react";
import { useProjectStatus } from "@/features/project/use-project-status";
import { useCalculationStore } from "@/stores/calculation-store";
import { useSessionStore } from "@/stores/session-store";
import { useUiStore } from "@/stores/ui-store";
import {
  getOnboardingSteps,
  isOnboardingComplete,
  type OnboardingStep,
  type OnboardingStepId,
} from "./onboarding";

export interface OnboardingView {
  steps: OnboardingStep[];
  activeId: OnboardingStepId | null;
  completedCount: number;
  total: number;
  allComplete: boolean;
  /** Sichtbar, solange weder weggeklickt noch (einmal) vollständig abgeschlossen. */
  visible: boolean;
}

export function useOnboarding(): OnboardingView {
  const { steps: projectSteps } = useProjectStatus();
  const hasResult = useCalculationStore((s) => s.result !== null);
  const resultReviewed = useSessionStore((s) => s.resultReviewed);
  const dismissed = useUiStore((s) => s.onboardingDismissed);
  const completedFlag = useUiStore((s) => s.onboardingCompleted);

  return useMemo(() => {
    const steps = getOnboardingSteps(projectSteps, { hasResult, resultReviewed });
    const active = steps.find((step) => step.active) ?? null;
    const completedCount = steps.filter((step) => step.complete).length;
    const allComplete = isOnboardingComplete(steps);
    return {
      steps,
      activeId: active?.id ?? null,
      completedCount,
      total: steps.length,
      allComplete,
      visible: !dismissed && !completedFlag,
    };
  }, [projectSteps, hasResult, resultReviewed, dismissed, completedFlag]);
}
