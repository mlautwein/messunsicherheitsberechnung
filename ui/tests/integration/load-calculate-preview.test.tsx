import { describe, expect, it, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, waitFor, within } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { calculateRequestFixture } from "../fixtures";
import type { UncertaintyProject } from "@/schemas";

const project = (calculateRequestFixture as { project: UncertaintyProject }).project;

// Hauptpfad im DOM-Env: loadProject/calculate/explain liefern die ECHTEN
// Sample-Antworten. renderReport bleibt ABSICHTLICH ungemockt, damit die
// Vorschau den realen engine-client (Umschlag auspacken) gegen den MSW-Handler
// /v1/reports:render nutzt. Der ungemockte E2E-Pfad läuft in Playwright.
vi.mock("@/api", async (orig) => {
  const actual = await orig<typeof import("@/api")>();
  const fx = await import("../fixtures");
  const p = (fx.calculateRequestFixture as { project: UncertaintyProject }).project;
  const c = (fx.calculateResponseFixture as { result: unknown }).result;
  const e = (fx.explainResponseFixture as { result: unknown }).result;
  return {
    ...actual,
    loadProject: vi.fn().mockResolvedValue({ project: p, path: "/p.json" }),
    calculate: vi.fn().mockResolvedValue(c),
    explain: vi.fn().mockResolvedValue(e),
  };
});

import { AppProviders } from "@/app/providers/AppProviders";
import { ProjektPage } from "@/pages/ProjektPage";
import { BerechnungPage } from "@/pages/BerechnungPage";
import { ExportPage } from "@/pages/ExportPage";
import { useProjectStore } from "@/stores/project-store";
import { useCalculationStore } from "@/stores/calculation-store";

beforeEach(() => {
  useProjectStore.getState().clear();
  useCalculationStore.getState().clear();
});

describe("End-to-End (UI): Laden -> Berechnen -> Exportvorschau", () => {
  it("laedt die Vorschau aus der Engine und zeigt Abschnitte + JSON-Rohinhalt", async () => {
    render(
      <AppProviders>
        <MemoryRouter initialEntries={["/projekt"]}>
          <ProjektPage />
          <BerechnungPage />
          <ExportPage />
        </MemoryRouter>
      </AppProviders>,
    );

    // Laden
    fireEvent.change(screen.getByLabelText("Projektpfad"), { target: { value: "/p.json" } });
    fireEvent.click(screen.getByRole("button", { name: /^Laden$/ }));
    await waitFor(() =>
      expect(screen.getAllByText(project.name as string).length).toBeGreaterThan(0),
    );

    // Berechnen → Vorschau-Panel erscheint.
    fireEvent.click(screen.getByRole("button", { name: /^Berechnen$/ }));
    const preview = await screen.findByTestId("report-preview");

    // Format JSON wählen und Vorschau laden (Inhalt aus der Engine).
    fireEvent.click(within(preview).getByTestId("preview-format-json"));
    fireEvent.click(within(preview).getByTestId("report-preview-load"));

    await waitFor(() =>
      expect(within(preview).getByTestId("report-preview-content")).toBeInTheDocument(),
    );
    expect(within(preview).getByText("Strukturierte Vorschau")).toBeInTheDocument();
    // Strukturierte Abschnitte aus dem realen Sample.
    expect(within(preview).getByText("Ergebnis")).toBeInTheDocument();
    // Roh-JSON aus der Engine (Umschlag korrekt ausgepackt).
    expect(within(preview).getByTestId("report-preview-json").textContent).toContain("reportId");
  });
});
