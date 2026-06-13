import { describe, expect, it, beforeEach } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { AppProviders } from "@/app/providers/AppProviders";
import { DashboardPage } from "@/pages/DashboardPage";
import { createProjectFromTemplate } from "@/features/project/project-templates";
import { useProjectStore } from "@/stores/project-store";
import { useCalculationStore } from "@/stores/calculation-store";
import { useSessionStore } from "@/stores/session-store";
import { useUiStore } from "@/stores/ui-store";
import { de } from "@/shared/i18n/messages.de";

function renderDashboard() {
  return render(
    <AppProviders>
      <MemoryRouter>
        <DashboardPage />
      </MemoryRouter>
    </AppProviders>,
  );
}

describe("Dashboard 3.0 Integration", () => {
  beforeEach(() => {
    useProjectStore.getState().clear();
    useCalculationStore.getState().clear();
    useSessionStore.getState().reset();
    useUiStore.setState({ firstRunSeen: true });
  });

  it("berechnet aus den Schnellaktionen und aktualisiert Budget, Status und Empfehlungen", async () => {
    const { project, uiMetadata } = createProjectFromTemplate("demo-synthetic");
    useProjectStore.getState().createProject(project, uiMetadata);

    renderDashboard();
    fireEvent.click(screen.getByRole("button", { name: de.dashboard.calculateNow }));

    await waitFor(() => expect(useCalculationStore.getState().result).not.toBeNull());

    expect(screen.getByTestId("dashboard-status")).toHaveTextContent("6/7");
    expect(screen.getByTestId("dashboard-status")).toHaveTextContent(de.dashboard.lastCalculation);
    expect(screen.getByTestId("dashboard-top-components")).toHaveTextContent("Bias");
    expect(screen.getByTestId("dashboard-recommendations")).toHaveTextContent(
      de.dashboard.recommendationWarningsTitle,
    );
    expect(screen.getByTestId("dashboard-recommendations")).toHaveTextContent(
      de.dashboard.recommendationValidationTitle,
    );
    expect(screen.getByTestId("dashboard-recommendations")).toHaveTextContent(
      de.dashboard.recommendationExportTitle,
    );
  });
});
