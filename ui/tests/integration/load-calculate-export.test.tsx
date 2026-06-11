import { describe, expect, it, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { calculateRequestFixture } from "../fixtures";
import type { UncertaintyProject } from "@/schemas";

const project = (calculateRequestFixture as { project: UncertaintyProject }).project;

// Hauptpfad ohne Netzwerk im DOM-Env: echte Sample-Antworten; Export gibt
// path/format/bytes der Engine zurueck. Realer Pfad laeuft in Playwright.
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
    exportReport: vi.fn().mockResolvedValue({ path: "/tmp/report.pdf", format: "PDF", bytes: 8192 }),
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

describe("End-to-End (UI): Laden -> Berechnen -> Explain -> Export", () => {
  it("exportiert ueber die Engine und zeigt den Dateipfad", async () => {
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

    // Berechnen → Export-Formular erscheint, Explain laedt automatisch nach.
    fireEvent.click(screen.getByRole("button", { name: /^Berechnen$/ }));

    // Auf das Export-Formular warten, dann Zielpfad setzen.
    const pathInput = await screen.findByLabelText("Zielpfad");
    fireEvent.change(pathInput, { target: { value: "/tmp/report.pdf" } });

    // Export wird aktiv, sobald die Erklaerung geladen ist.
    const exportButton = screen.getByRole("button", { name: /Bericht exportieren/ });
    await waitFor(() => expect(exportButton).toBeEnabled());
    fireEvent.click(exportButton);

    // Erfolg mit Dateipfad/Bytes aus der Engine.
    await waitFor(() => expect(screen.getByText("Bericht geschrieben.")).toBeInTheDocument());
    expect(screen.getByText("/tmp/report.pdf")).toBeInTheDocument();
    expect(screen.getByText("8192 Bytes")).toBeInTheDocument();
  });
});
