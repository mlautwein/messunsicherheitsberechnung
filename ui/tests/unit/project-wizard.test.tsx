import { beforeEach, describe, expect, it } from "vitest";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { ProjectWizard } from "@/components/ProjectWizard";
import { useCalculationStore } from "@/stores/calculation-store";
import { useProjectStore } from "@/stores/project-store";

beforeEach(() => {
  useProjectStore.getState().clear();
  useCalculationStore.getState().clear();
});

describe("ProjectWizard", () => {
  it("waehlt eine Vorlage und schreibt direkt in den project-store", async () => {
    render(
      <MemoryRouter>
        <ProjectWizard />
      </MemoryRouter>,
    );

    await screen.findByText("Projektinformationen");
    expect(screen.getByRole("button", { name: /Weiter/ })).toBeDisabled();

    fireEvent.click(screen.getByRole("button", { name: /Nordtest Einzelreferenz/ }));

    await waitFor(() =>
      expect(useProjectStore.getState().project?.biasData.mode).toBe("SingleReference"),
    );
    expect(useProjectStore.getState().project?.method.matrix).toBe("Wasser");
    expect(screen.getByRole("button", { name: /Weiter/ })).not.toBeDisabled();
  });

  it("navigiert durch alle Wizard-Schritte ohne Berechnung", async () => {
    render(
      <MemoryRouter>
        <ProjectWizard />
      </MemoryRouter>,
    );

    fireEvent.click(await screen.findByRole("button", { name: /Nordtest Einzelreferenz/ }));
    fireEvent.click(screen.getByRole("button", { name: /Weiter/ }));
    expect(screen.getByText("Präzisionsmodus wählen")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("radio", { name: "Spannweiten" }));
    fireEvent.click(screen.getByRole("button", { name: /Weiter/ }));
    expect(screen.getByText("Biasmodus wählen")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("radio", { name: "Wiederfindung" }));
    fireEvent.click(screen.getByRole("button", { name: /Weiter/ }));
    expect(screen.getAllByText("Spannweiten").length).toBeGreaterThan(0);
    expect(screen.getAllByText("Referenzmessungen").length).toBeGreaterThan(0);

    fireEvent.click(screen.getByRole("button", { name: /Weiter/ }));
    expect(screen.getByText("Präzisionswerte n")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /Weiter/ }));
    expect(screen.getByRole("button", { name: /Zur Berechnungsseite wechseln/ })).toBeInTheDocument();
    expect(screen.queryByText(/Berechnet|Ergebnis erhalten/)).not.toBeInTheDocument();
  });
});
