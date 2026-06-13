import { describe, it, expect, beforeEach } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { AppProviders } from "@/app/providers/AppProviders";
import { ScenarioComparisonPage } from "@/pages/ScenarioComparisonPage";
import { useProjectStore } from "@/stores/project-store";
import { createProjectFromTemplate } from "@/features/project/project-templates";
import { displayDelta } from "@/shared/lib/viz-derived";
import { de } from "@/shared/i18n/messages.de";

/**
 * Scenario Comparison (Ausbaustufe D): beide Varianten werden über die ECHTE
 * Engine-Schnittstelle berechnet (hier MSW-gemockt mit Vertrags-Samples);
 * die UI zeigt nur Wert A, Wert B und eine markierte Anzeige-Differenz.
 */
function renderPage() {
  return render(
    <AppProviders>
      <MemoryRouter>
        <ScenarioComparisonPage />
      </MemoryRouter>
    </AppProviders>,
  );
}

describe("ScenarioComparisonPage", () => {
  beforeEach(() => {
    useProjectStore.getState().clear();
  });

  it("zeigt ohne Projekt den Leerzustand", () => {
    renderPage();
    expect(screen.getByText(de.scenario.noProjectTitle)).toBeInTheDocument();
  });

  it("dupliziert das Projekt, berechnet beide Varianten und zeigt die Anzeige-Differenz", async () => {
    const draft = createProjectFromTemplate("demo-synthetic");
    useProjectStore.getState().createProject(draft.project, draft.uiMetadata);
    renderPage();

    // Deutliche Kennzeichnung als Analyseansicht (nicht Audit).
    expect(screen.getByText(de.scenario.auditNotice)).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: de.scenario.create }));
    expect(screen.getByText(de.scenario.editTitle)).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: de.scenario.calculateBoth }));

    // Beide Engine-Antworten nebeneinander + Differenztabelle + Budgetstruktur.
    await waitFor(() =>
      expect(screen.getAllByText(de.scenario.displayDifference).length).toBeGreaterThan(0),
    );
    expect(screen.getAllByText(de.scenario.base).length).toBeGreaterThan(0);
    expect(screen.getAllByText(de.scenario.scenario).length).toBeGreaterThan(0);
    expect(screen.getAllByText(`${de.scenario.budgetStructure} · ${de.scenario.base}`).length).toBe(1);
    expect(screen.getByText(de.scenario.metric)).toBeInTheDocument();
    expect(screen.getAllByText(de.scenario.combined).length).toBeGreaterThan(0);
  });
});

describe("displayDelta (markiertes Anzeige-Derivat, docs/17 §10.10)", () => {
  it("liefert B−A nur für endliche Engine-Werte", () => {
    expect(displayDelta(1.5, 2.0)).toBeCloseTo(0.5, 12);
    expect(displayDelta(null, 2)).toBeNull();
    expect(displayDelta(2, undefined)).toBeNull();
    expect(displayDelta(Number.NaN, 1)).toBeNull();
  });
});
