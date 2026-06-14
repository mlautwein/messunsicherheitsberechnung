/**
 * Geführtes Onboarding (docs/17 §3.2/§3.3, UX-P2).
 *
 * REINE Ableitung über dem vorhandenen Projektstatus (`project-status.ts`) und
 * Sitzungssignalen — keine eigene Fachlogik, keine Berechnung, keine
 * Duplizierung von Engine-Logik (docs/17 §10.1/§10.4). Das Onboarding bündelt
 * die bestehenden Workflow-Schritte in sechs Einstiegs-Meilensteine; die
 * Vollständigkeit jedes Meilensteins kommt 1:1 aus den abgeleiteten Step-Stati.
 */
import type { ProjectStepStatus, ProjectStepId, StepState } from "@/features/project/project-status";

export type OnboardingStepId =
  | "projekt"
  | "messdaten"
  | "berechnen"
  | "ergebnis"
  | "validieren"
  | "exportieren";

export interface OnboardingStep {
  id: OnboardingStepId;
  complete: boolean;
  /** Erster offener Schritt der Reihenfolge — die „aktuelle" Station. */
  active: boolean;
}

/** Zusätzliche Anzeige-/Navigationssignale (kein Audit-, kein Rechenzustand). */
export interface OnboardingSignals {
  hasResult: boolean;
  resultReviewed: boolean;
}

export const ONBOARDING_STEP_ORDER: OnboardingStepId[] = [
  "projekt",
  "messdaten",
  "berechnen",
  "ergebnis",
  "validieren",
  "exportieren",
];

function stateOf(status: ProjectStepStatus[], id: ProjectStepId): StepState | undefined {
  return status.find((step) => step.id === id)?.state;
}

/** Ist der Onboarding-Meilenstein abgeschlossen? Nur Ableitung, keine Bewertung. */
function isOnboardingStepComplete(
  id: OnboardingStepId,
  status: ProjectStepStatus[],
  signals: OnboardingSignals,
): boolean {
  switch (id) {
    case "projekt":
      return stateOf(status, "stammdaten") === "complete";
    case "messdaten": {
      const precision = stateOf(status, "praezision") === "complete";
      const bias = stateOf(status, "bias");
      // Bias ist je nach Modus erforderlich („complete") oder „not-required".
      return precision && (bias === "complete" || bias === "not-required");
    }
    case "berechnen":
      return stateOf(status, "berechnung") === "complete";
    case "ergebnis":
      // Das Ergebnis muss vorliegen UND einmal geöffnet worden sein.
      return signals.hasResult && signals.resultReviewed;
    case "validieren":
      return stateOf(status, "validierung") === "complete";
    case "exportieren":
      return stateOf(status, "export") === "complete";
    default:
      return false;
  }
}

/**
 * Leitet die sechs Onboarding-Schritte ab. Der „aktive" Schritt ist der erste
 * offene in fester Reihenfolge; sind alle erledigt, gibt es keinen aktiven.
 */
export function getOnboardingSteps(
  status: ProjectStepStatus[],
  signals: OnboardingSignals,
): OnboardingStep[] {
  const completed = ONBOARDING_STEP_ORDER.map((id) => ({
    id,
    complete: isOnboardingStepComplete(id, status, signals),
  }));
  const activeIndex = completed.findIndex((step) => !step.complete);
  return completed.map((step, index) => ({
    ...step,
    active: index === activeIndex,
  }));
}

/** Alle Onboarding-Schritte abgeschlossen? */
export function isOnboardingComplete(steps: OnboardingStep[]): boolean {
  return steps.length > 0 && steps.every((step) => step.complete);
}
