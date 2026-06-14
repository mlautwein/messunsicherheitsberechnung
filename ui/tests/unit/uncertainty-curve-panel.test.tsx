import { describe, expect, it, beforeEach } from "vitest";
import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { renderWithQuery } from "../test-utils";
import { UncertaintyCurvePanel } from "@/features/analysis";
import { useProjectStore } from "@/stores/project-store";
import { calculateRequestFixture } from "../fixtures";
import { de } from "@/shared/i18n/messages.de";
import type { UncertaintyProject } from "@/schemas";

const project = (calculateRequestFixture as { project: UncertaintyProject }).project;

beforeEach(() => {
  useProjectStore.getState().clear();
});

describe("UncertaintyCurvePanel", () => {
  it("zeigt den Leerzustand und den Top-down-Hinweis vor der Berechnung", () => {
    useProjectStore.getState().setProject(project, "/p.json");
    renderWithQuery(<UncertaintyCurvePanel />);

    expect(screen.getByText(de.analysis.curve.emptyTitle)).toBeInTheDocument();
    expect(screen.getByText(de.analysis.curve.topDownNotice)).toBeInTheDocument();
    expect(screen.getByText(de.analysis.curve.topDownBadge)).toBeInTheDocument();
  });

  it("berechnet die Kurve ueber die Engine und zeigt Crossover + Tabellenfallback", async () => {
    const user = userEvent.setup();
    useProjectStore.getState().setProject(project, "/p.json");
    renderWithQuery(<UncertaintyCurvePanel />);

    await user.click(screen.getByRole("button", { name: de.analysis.curve.calculate }));

    // Crossover stammt aus der Engine-Antwort (Fixture mit switchConcentration=5).
    await waitFor(() => expect(screen.getByTestId("curve-crossover")).toBeInTheDocument());
    expect(screen.getByText(/Profil: iso-11352-2025/)).toBeInTheDocument();

    // Tabellenfallback umschalten und Engine-Werte als Tabelle pruefen.
    await user.click(screen.getByRole("button", { name: de.analysis.curve.showTable }));
    expect(screen.getByTestId("curve-table")).toBeInTheDocument();
    // 10 Stuetzstellen aus der Fixture.
    const rows = screen.getByTestId("curve-table").querySelectorAll("tbody tr");
    expect(rows).toHaveLength(10);
  });

  it("rendert nichts ohne geladenes Projekt", () => {
    const { container } = renderWithQuery(<UncertaintyCurvePanel />);
    expect(container).toBeEmptyDOMElement();
  });
});
