import { describe, expect, it, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { calculateRequestFixture } from "../fixtures";
import type { UncertaintyProject } from "@/schemas";

const project = (calculateRequestFixture as { project: UncertaintyProject }).project;

// Hauptpfad ohne Netzwerk im DOM-Env: Endpunkte liefern die ECHTEN Sample-
// Antworten (Fixtures in der Factory). Der reale Pfad laeuft in Playwright.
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
import { RechenwegPage } from "@/pages/RechenwegPage";
import { useProjectStore } from "@/stores/project-store";
import { useCalculationStore } from "@/stores/calculation-store";

beforeEach(() => {
  useProjectStore.getState().clear();
  useCalculationStore.getState().clear();
});

describe("End-to-End (UI): Laden -> Berechnen -> Explain -> Rechenweg", () => {
  it("zeigt nach der Berechnung den Rechenweg mit verbatim Engine-Werten", async () => {
    render(
      <AppProviders>
        <MemoryRouter initialEntries={["/projekt"]}>
          <ProjektPage />
          <BerechnungPage />
          <RechenwegPage />
        </MemoryRouter>
      </AppProviders>,
    );

    // 1. Laden
    fireEvent.change(screen.getByLabelText("Projektpfad"), { target: { value: "/p.json" } });
    fireEvent.click(screen.getByRole("button", { name: /^Laden$/ }));
    await waitFor(() =>
      expect(screen.getAllByText(project.name as string).length).toBeGreaterThan(0),
    );

    // 2. Berechnen
    fireEvent.click(screen.getByRole("button", { name: /^Berechnen$/ }));

    // 3. Explain laedt automatisch → Rechenweg-Schritt + verbatim finalResult.
    await waitFor(() =>
      expect(
        screen.getAllByText("Stichprobenstandardabweichung der Praezisionsdaten").length,
      ).toBeGreaterThan(0),
    );
    expect(screen.getAllByText("0.163299316186 mg/L").length).toBeGreaterThan(0);
  });
});
