import { describe, it, expect, beforeEach } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { AppProviders } from "@/app/providers/AppProviders";
import { DashboardPage } from "@/pages/DashboardPage";
import { useProjectStore } from "@/stores/project-store";
import { useUiStore } from "@/stores/ui-store";
import { useCalculationStore } from "@/stores/calculation-store";
import { useSessionStore } from "@/stores/session-store";
import { de } from "@/shared/i18n/messages.de";
import { createProjectFromTemplate } from "@/features/project/project-templates";
import { calculateResponseFixture } from "../fixtures";
import type { CalculateResponse } from "@/schemas";

function renderDashboard() {
  return render(
    <AppProviders>
      <MemoryRouter>
        <DashboardPage />
      </MemoryRouter>
    </AppProviders>,
  );
}

describe("Dashboard als Kommandozentrale (docs/17 §9)", () => {
  beforeEach(() => {
    useProjectStore.getState().clear();
    useCalculationStore.setState({ result: null, explanation: null, calculatedAt: null });
    useSessionStore.getState().reset();
    // Demo standardmäßig aus; für die Demo-Pfade hier explizit aktivieren.
    useUiStore.setState({ firstRunSeen: false, showDemoData: true });
  });

  it("versteckt die Demo standardmäßig und zeigt nur Neu/Laden", () => {
    useUiStore.setState({ showDemoData: false });
    renderDashboard();
    const firstRun = screen.getByTestId("first-run-cards");
    expect(firstRun).toHaveTextContent(de.dashboard.welcomeTitle);
    expect(screen.queryAllByRole("button", { name: de.dashboard.openDemo })).toHaveLength(0);
    expect(screen.getByRole("link", { name: de.dashboard.newProject })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: de.dashboard.loadProject })).toBeInTheDocument();
    expect(screen.getByTestId("dashboard-recommendations")).not.toHaveTextContent(
      de.dashboard.recommendationDemoTitle,
    );
  });

  it("zeigt ohne Projekt die drei Einstiege inklusive Demo und Erklärung", () => {
    renderDashboard();
    const firstRun = screen.getByTestId("first-run-cards");
    expect(firstRun).toHaveTextContent(de.dashboard.welcomeTitle);
    expect(firstRun).toHaveTextContent(de.dashboard.welcomeBody);
    expect(screen.getAllByRole("button", { name: de.dashboard.openDemo }).length).toBeGreaterThan(0);
    expect(screen.getByRole("link", { name: de.dashboard.newProject })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: de.dashboard.loadProject })).toBeInTheDocument();
    expect(screen.getByTestId("dashboard-status")).toHaveTextContent(de.dashboard.progress);
    expect(screen.getByTestId("dashboard-status")).toHaveTextContent("0/7");
    expect(screen.getByTestId("dashboard-recommendations")).toHaveTextContent(
      de.dashboard.recommendationDemoTitle,
    );
    expect(screen.getByTestId("dashboard-health-summary")).toHaveTextContent(
      de.dashboard.missingProjectStep,
    );
    // Ohne Projekt keine Checkliste.
    expect(screen.queryByTestId("project-checklist")).not.toBeInTheDocument();
  });

  it("öffnet die Demo mit einem Klick: Projekt geladen, Badge, Checkliste, nächster Schritt", () => {
    renderDashboard();
    fireEvent.click(screen.getAllByRole("button", { name: de.dashboard.openDemo })[0]);

    // Projekt vollständig im Entwurf, synthetisch gekennzeichnet.
    const state = useProjectStore.getState();
    expect(state.project?.name).toContain("Demoprojekt");
    expect(state.uiMetadata.dataProvenance).toBe("synthetic");
    expect(useUiStore.getState().firstRunSeen).toBe(true);

    // Kommandozentrale: Badge, Checkliste, Nächster-Schritt-Karte.
    expect(screen.getAllByText(`${de.methodKind.label}: ${de.methodKind.values.TopDown}`).length).toBeGreaterThan(0);
    expect(screen.getAllByText(de.shell.syntheticBadge).length).toBeGreaterThan(0);
    expect(screen.getByTestId("project-checklist")).toBeInTheDocument();
    // A1 (docs/22): mit Projekt übernimmt die Checkliste die Führung; das
    // Onboarding (eigene Fortschrittszahl) wird ausgeblendet → keine doppelte
    // Fortschrittsdarstellung.
    expect(screen.queryByTestId("onboarding-card-system")).not.toBeInTheDocument();
    expect(screen.getByTestId("next-step-card")).toHaveTextContent(de.nextStep.berechnung);
    expect(screen.getByTestId("dashboard-status")).toHaveTextContent("5/7");
    expect(screen.getByTestId("dashboard-recommendations")).toHaveTextContent(de.nextStep.berechnung);
    expect(screen.getByTestId("dashboard-quick-actions")).toHaveTextContent(de.dashboard.calculateNow);
    expect(screen.getByTestId("dashboard-quick-actions")).toHaveTextContent(
      de.dashboard.validateProject,
    );
    expect(screen.getByTestId("dashboard-quick-actions")).toHaveTextContent(de.dashboard.openExport);
    expect(screen.getByTestId("dashboard-quick-actions")).toHaveTextContent(de.dashboard.openDemo);
  });

  it("merkt sich den First-Run und zeigt die Intro-Erklärung danach nicht mehr", () => {
    useUiStore.setState({ firstRunSeen: true });
    renderDashboard();
    const firstRun = screen.getByTestId("first-run-cards");
    expect(firstRun).toHaveTextContent(de.dashboard.welcomeTitle);
    expect(firstRun).not.toHaveTextContent(de.dashboard.welcomeBody);
  });

  it("zeigt Zeitpunkte, Warnungen und Top-Komponenten nach Berechnung/Validierung/Export", () => {
    const { project } = createProjectFromTemplate("demo-synthetic");
    const calculatedAt = "2026-06-13T08:15:00.000Z";
    const lastValidationAt = "2026-06-13T08:30:00.000Z";
    const lastExportAt = "2026-06-13T08:45:00.000Z";
    const format = (value: string) =>
      new Intl.DateTimeFormat("de-DE", { dateStyle: "short", timeStyle: "medium" }).format(
        new Date(value),
      );

    useProjectStore.getState().createProject(project);
    useCalculationStore.setState({
      result: (calculateResponseFixture as { result: CalculateResponse }).result,
      explanation: null,
      calculatedAt,
    });
    useSessionStore.setState({
      validationRan: true,
      validationStatus: "Passed",
      lastValidationAt,
      exportedThisSession: true,
      lastExportAt,
      lastExportMetadata: null,
    });

    renderDashboard();

    expect(screen.getByTestId("dashboard-status")).toHaveTextContent(format(calculatedAt));
    expect(screen.getByTestId("dashboard-status")).toHaveTextContent(format(lastValidationAt));
    expect(screen.getByTestId("dashboard-status")).toHaveTextContent(format(lastExportAt));
    expect(screen.getByTestId("dashboard-health-summary")).toHaveTextContent("2 Warnungen");
    expect(screen.getByTestId("dashboard-recommendations")).toHaveTextContent(
      de.dashboard.recommendationWarningsTitle,
    );
    expect(screen.getByTestId("dashboard-recommendations")).toHaveTextContent(
      de.dashboard.recommendationDominantTitle,
    );
    expect(screen.getByTestId("dashboard-top-components")).toHaveTextContent("Bias");
  });
});
