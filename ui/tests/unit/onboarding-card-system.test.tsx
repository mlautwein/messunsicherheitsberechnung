import { describe, it, expect, beforeEach } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { calculateRequestFixture, calculateResponseFixture } from "../fixtures";
import type { UncertaintyProject, CalculateResponse } from "@/schemas";
import { OnboardingCardSystem } from "@/components/OnboardingCardSystem";
import { useUiStore } from "@/stores/ui-store";
import { useProjectStore } from "@/stores/project-store";
import { useCalculationStore } from "@/stores/calculation-store";
import { useSessionStore } from "@/stores/session-store";
import { de } from "@/shared/i18n/messages.de";

const fullProject = (calculateRequestFixture as { project: UncertaintyProject }).project;
const calcResult = (calculateResponseFixture as { result: CalculateResponse }).result;

function renderOnboarding() {
  return render(
    <MemoryRouter>
      <OnboardingCardSystem />
    </MemoryRouter>,
  );
}

describe("OnboardingCardSystem (docs/17 §3.2/§3.3)", () => {
  beforeEach(() => {
    useProjectStore.getState().clear();
    useCalculationStore.setState({ result: null, explanation: null, calculatedAt: null });
    useSessionStore.getState().reset();
    useUiStore.setState({ onboardingDismissed: false, onboardingCompleted: false });
  });

  it("zeigt ohne Projekt sechs Schritte, Fortschritt 0/6 und 'projekt' als aktiv", () => {
    renderOnboarding();
    expect(screen.getByTestId("onboarding-card-system")).toBeInTheDocument();
    // Sechs Schrittkarten vorhanden.
    for (const id of ["projekt", "messdaten", "berechnen", "ergebnis", "validieren", "exportieren"]) {
      expect(screen.getByTestId(`onboarding-step-${id}`)).toBeInTheDocument();
    }
    expect(screen.getByText(de.onboarding.progress(0, 6))).toBeInTheDocument();
    expect(screen.getByTestId("onboarding-step-projekt")).toHaveAttribute("data-state", "active");
    // CTA des aktiven Schritts verlinkt auf die Projektseite.
    const link = screen.getByRole("link", { name: de.onboarding.steps.projekt.cta });
    expect(link).toHaveAttribute("href", "/projekt");
  });

  it("Wegklicken blendet aus und persistiert (onboardingDismissed)", () => {
    renderOnboarding();
    fireEvent.click(screen.getByRole("button", { name: de.onboarding.dismiss }));
    expect(useUiStore.getState().onboardingDismissed).toBe(true);
    expect(screen.queryByTestId("onboarding-card-system")).not.toBeInTheDocument();
  });

  it("bleibt nach abgeschlossenem Onboarding ausgeblendet (onboardingCompleted-Flag)", () => {
    useUiStore.setState({ onboardingCompleted: true });
    renderOnboarding();
    expect(screen.queryByTestId("onboarding-card-system")).not.toBeInTheDocument();
  });

  it("alle Schritte erledigt → blendet sich automatisch aus und merkt sich das", () => {
    useProjectStore.getState().setProject(fullProject, "/p.json");
    useCalculationStore.setState({ result: calcResult, explanation: null, calculatedAt: null });
    useSessionStore.getState().markResultReviewed();
    useSessionStore.getState().markValidationRan("Passed");
    useSessionStore.getState().markExported();

    renderOnboarding();

    expect(screen.queryByTestId("onboarding-card-system")).not.toBeInTheDocument();
    expect(useUiStore.getState().onboardingCompleted).toBe(true);
  });
});
