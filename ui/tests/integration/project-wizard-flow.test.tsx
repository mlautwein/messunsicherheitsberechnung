import { beforeEach, describe, expect, it } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { AppProviders } from "@/app/providers/AppProviders";
import { routes } from "@/app/routes";
import { ProjektWizardPage } from "@/pages/ProjektWizardPage";
import { BerechnungPage } from "@/pages/BerechnungPage";
import { useCalculationStore } from "@/stores/calculation-store";
import { useProjectStore } from "@/stores/project-store";

beforeEach(() => {
  useProjectStore.getState().clear();
  useCalculationStore.getState().clear();
});

describe("Projekt-Wizard Integration", () => {
  it("legt ein neues Projekt an und landet nach Abschluss auf der Berechnungsseite", async () => {
    render(
      <AppProviders>
        <MemoryRouter initialEntries={[routes.projektWizard]}>
          <Routes>
            <Route path={routes.projektWizard} element={<ProjektWizardPage />} />
            <Route path={routes.berechnung} element={<BerechnungPage />} />
          </Routes>
        </MemoryRouter>
      </AppProviders>,
    );

    fireEvent.click(await screen.findByRole("button", { name: /Multiple Reference/ }));
    fireEvent.change(screen.getByLabelText("Projektname"), { target: { value: "Wizard Projekt" } });

    fireEvent.click(screen.getByRole("button", { name: /Weiter/ }));
    fireEvent.click(screen.getByRole("radio", { name: "PooledGroups" }));
    fireEvent.click(screen.getByRole("button", { name: /Weiter/ }));
    fireEvent.click(screen.getByRole("radio", { name: "MultipleReferences" }));
    fireEvent.click(screen.getByRole("button", { name: /Weiter/ }));

    fireEvent.click(screen.getByRole("button", { name: /Gruppe hinzufuegen/ }));
    fireEvent.change(screen.getByLabelText("Praezisionsgruppe 1"), {
      target: { value: "Serie 1" },
    });
    fireEvent.blur(screen.getByLabelText("Praezisionsgruppe 1"));
    fireEvent.change(screen.getByLabelText("Praezisionsgruppe 1 Werte"), {
      target: { value: "10,0; 10,1" },
    });
    fireEvent.blur(screen.getByLabelText("Praezisionsgruppe 1 Werte"));

    fireEvent.click(screen.getByRole("button", { name: /Referenz hinzufuegen/ }));
    fireEvent.change(screen.getByLabelText("Referenz 1 Name"), { target: { value: "CRM A" } });
    fireEvent.blur(screen.getByLabelText("Referenz 1 Name"));

    fireEvent.click(screen.getByRole("button", { name: /Weiter/ }));
    expect(screen.getByText("Referenzwerte n")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /Weiter/ }));
    fireEvent.click(screen.getByRole("button", { name: /Zur Berechnungsseite wechseln/ }));

    expect(await screen.findByRole("heading", { name: "Berechnung" })).toBeInTheDocument();
    expect(screen.getByText("Wizard Projekt")).toBeInTheDocument();
    expect(useProjectStore.getState().project?.precisionData.mode).toBe("PooledGroups");
    expect(useProjectStore.getState().project?.biasData.mode).toBe("MultipleReferences");
    expect(useCalculationStore.getState().result).toBeNull();
  });
});
