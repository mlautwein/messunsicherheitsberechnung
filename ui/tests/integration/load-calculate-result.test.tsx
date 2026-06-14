import { describe, expect, it, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, waitFor, within } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { calculateRequestFixture } from "../fixtures";
import type { UncertaintyProject, CalculateResponse } from "@/schemas";

const project = (calculateRequestFixture as { project: UncertaintyProject }).project;

// Hauptpfad ohne Netzwerk im DOM-Env: Endpunkte liefern die ECHTEN Sample-
// Antworten. Der reale, ungemockte End-to-End-Pfad laeuft in Playwright.
// Fixtures werden INNERHALB der Factory geladen (vi.mock wird hochgezogen).
vi.mock("@/api", async (orig) => {
  const actual = await orig<typeof import("@/api")>();
  const fx = await import("../fixtures");
  const p = (fx.calculateRequestFixture as { project: UncertaintyProject }).project;
  const c = (fx.calculateResponseFixture as { result: CalculateResponse }).result;
  return {
    ...actual,
    loadProject: vi.fn().mockResolvedValue({ project: p, path: "/p.json" }),
    calculate: vi.fn().mockResolvedValue(c),
  };
});

import { AppProviders } from "@/app/providers/AppProviders";
import { ProjektPage } from "@/pages/ProjektPage";
import { PraezisionPage } from "@/pages/PraezisionPage";
import { BerechnungPage } from "@/pages/BerechnungPage";
import { ResultRail } from "@/app/layout/ResultRail";
import { useProjectStore } from "@/stores/project-store";
import { useCalculationStore } from "@/stores/calculation-store";

beforeEach(() => {
  useProjectStore.getState().clear();
  useCalculationStore.getState().clear();
});

describe("End-to-End (UI): Laden -> Berechnen -> Ergebnis", () => {
  it("zeigt nach Laden+Berechnen die Engine-Kennzahl in der Result-Rail", async () => {
    render(
      <AppProviders>
        <MemoryRouter initialEntries={["/projekt"]}>
          <ProjektPage />
          <BerechnungPage />
          <ResultRail />
        </MemoryRouter>
      </AppProviders>,
    );

    // 1. Projekt laden
    fireEvent.change(screen.getByLabelText("Projektpfad"), { target: { value: "/p.json" } });
    fireEvent.click(screen.getByRole("button", { name: /^Laden$/ }));
    await waitFor(() =>
      expect(screen.getAllByText(project.name as string).length).toBeGreaterThan(0),
    );

    // 2. Berechnen
    fireEvent.click(screen.getByRole("button", { name: /^Berechnen$/ }));

    // 3. Ergebnis aus der Engine erscheint (de-DE: Dezimalkomma), nichts gerechnet.
    //    Auf die Result-Rail eingegrenzt: die lokale Historie auf der
    //    Berechnungsseite zeigt denselben Wert zusaetzlich an.
    const rail = screen.getByRole("complementary", { name: "Ergebnisübersicht" });
    await waitFor(() => expect(within(rail).getByText("0,2693")).toBeInTheDocument());
    expect(within(rail).getByText("0,5385")).toBeInTheDocument();
  });

  it("invalidiert ein Engine-Ergebnis nach Eingabeaenderung und berechnet neu", async () => {
    render(
      <AppProviders>
        <MemoryRouter initialEntries={["/projekt"]}>
          <ProjektPage />
          <PraezisionPage />
          <BerechnungPage />
          <ResultRail />
        </MemoryRouter>
      </AppProviders>,
    );

    fireEvent.change(screen.getByLabelText("Projektpfad"), { target: { value: "/p.json" } });
    fireEvent.click(screen.getByRole("button", { name: /^Laden$/ }));
    await waitFor(() =>
      expect(screen.getAllByText(project.name as string).length).toBeGreaterThan(0),
    );

    // Eingrenzung auf die Result-Rail: die lokale Historie behaelt vergangene
    // Werte bewusst (Komfortfunktion) und wird durch eine Eingabeaenderung nicht
    // invalidiert — der invalidierte AKTUELLE Wert betrifft nur die Rail.
    const rail = screen.getByRole("complementary", { name: "Ergebnisübersicht" });
    fireEvent.click(screen.getByRole("button", { name: /^Berechnen$/ }));
    await waitFor(() => expect(within(rail).getByText("0,2693")).toBeInTheDocument());

    const firstReplicate = screen.getByLabelText("Wiederholmessung 1");
    fireEvent.change(firstReplicate, { target: { value: "11,0" } });
    fireEvent.blur(firstReplicate);

    expect(within(rail).queryByText("0,2693")).not.toBeInTheDocument();
    expect(screen.getAllByText("Noch nicht berechnet").length).toBeGreaterThan(0);

    fireEvent.click(screen.getByRole("button", { name: /Berechnung aktualisieren/ }));
    await waitFor(() => expect(within(rail).getByText("0,2693")).toBeInTheDocument());
  });
});
