import { describe, it, expect } from "vitest";
import {
  getOnboardingSteps,
  isOnboardingComplete,
  ONBOARDING_STEP_ORDER,
} from "@/features/onboarding";
import type { ProjectStepStatus, ProjectStepId, StepState } from "@/features/project/project-status";

/** Baut einen abgeleiteten Projektstatus mit gezielten Überschreibungen. */
function status(overrides: Partial<Record<ProjectStepId, StepState>> = {}): ProjectStepStatus[] {
  const base: Record<ProjectStepId, StepState> = {
    stammdaten: "incomplete",
    praezision: "incomplete",
    bias: "incomplete",
    zusatzkomponenten: "optional-empty",
    berechnung: "incomplete",
    validierung: "optional-empty",
    export: "incomplete",
  };
  return (Object.keys(base) as ProjectStepId[]).map((id) => ({
    id,
    state: overrides[id] ?? base[id],
  }));
}

const noSignals = { hasResult: false, resultReviewed: false };

describe("Onboarding-Ableitung (docs/17 §3.2/§3.3)", () => {
  it("liefert sechs Schritte in fester Reihenfolge", () => {
    const steps = getOnboardingSteps(status(), noSignals);
    expect(steps.map((s) => s.id)).toEqual(ONBOARDING_STEP_ORDER);
    expect(steps).toHaveLength(6);
  });

  it("ohne Daten ist nichts erledigt und 'projekt' ist aktiv", () => {
    const steps = getOnboardingSteps(status(), noSignals);
    expect(steps.every((s) => !s.complete)).toBe(true);
    expect(steps.find((s) => s.active)?.id).toBe("projekt");
  });

  it("Stammdaten erledigt → 'projekt' fertig, 'messdaten' aktiv", () => {
    const steps = getOnboardingSteps(status({ stammdaten: "complete" }), noSignals);
    expect(steps.find((s) => s.id === "projekt")?.complete).toBe(true);
    expect(steps.find((s) => s.active)?.id).toBe("messdaten");
  });

  it("'messdaten' braucht Präzision UND (Bias erfüllt oder nicht erforderlich)", () => {
    const onlyPrecision = getOnboardingSteps(status({ praezision: "complete" }), noSignals);
    expect(onlyPrecision.find((s) => s.id === "messdaten")?.complete).toBe(false);

    const precisionAndBias = getOnboardingSteps(
      status({ praezision: "complete", bias: "complete" }),
      noSignals,
    );
    expect(precisionAndBias.find((s) => s.id === "messdaten")?.complete).toBe(true);

    const biasNotRequired = getOnboardingSteps(
      status({ praezision: "complete", bias: "not-required" }),
      noSignals,
    );
    expect(biasNotRequired.find((s) => s.id === "messdaten")?.complete).toBe(true);
  });

  it("'berechnen' folgt dem Berechnungsstatus (stale zählt nicht als erledigt)", () => {
    expect(
      getOnboardingSteps(status({ berechnung: "complete" }), noSignals).find(
        (s) => s.id === "berechnen",
      )?.complete,
    ).toBe(true);
    expect(
      getOnboardingSteps(status({ berechnung: "stale" }), noSignals).find(
        (s) => s.id === "berechnen",
      )?.complete,
    ).toBe(false);
  });

  it("'ergebnis' verlangt vorhandenes UND geöffnetes Ergebnis", () => {
    const base = status({ berechnung: "complete" });
    expect(
      getOnboardingSteps(base, { hasResult: true, resultReviewed: false }).find(
        (s) => s.id === "ergebnis",
      )?.complete,
    ).toBe(false);
    expect(
      getOnboardingSteps(base, { hasResult: false, resultReviewed: true }).find(
        (s) => s.id === "ergebnis",
      )?.complete,
    ).toBe(false);
    expect(
      getOnboardingSteps(base, { hasResult: true, resultReviewed: true }).find(
        (s) => s.id === "ergebnis",
      )?.complete,
    ).toBe(true);
  });

  it("alle Schritte erledigt → isOnboardingComplete", () => {
    const steps = getOnboardingSteps(
      status({
        stammdaten: "complete",
        praezision: "complete",
        bias: "not-required",
        berechnung: "complete",
        validierung: "complete",
        export: "complete",
      }),
      { hasResult: true, resultReviewed: true },
    );
    expect(isOnboardingComplete(steps)).toBe(true);
    expect(steps.some((s) => s.active)).toBe(false);
  });
});
