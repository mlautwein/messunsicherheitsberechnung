import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { AppProviders } from "@/app/providers/AppProviders";
import { WorkspaceCard } from "@/features/workspace";
import { createProjectFromTemplate } from "@/features/project/project-templates";
import { useProjectStore } from "@/stores/project-store";
import { useCalculationStore } from "@/stores/calculation-store";
import { useSessionStore } from "@/stores/session-store";
import { useUiStore } from "@/stores/ui-store";
import { de } from "@/shared/i18n/messages.de";
import type { ProjectUiMetadata } from "@/stores/project-store";

const realMeta: ProjectUiMetadata = { description: "", remarks: "", dataProvenance: "real" };

function renderCard() {
  return render(
    <AppProviders>
      <MemoryRouter>
        <WorkspaceCard />
      </MemoryRouter>
    </AppProviders>,
  );
}

function newRealProject() {
  return createProjectFromTemplate("demo-synthetic").project;
}

describe("Workspace-Projektlebenszyklus (docs/20)", () => {
  beforeEach(() => {
    useProjectStore.getState().clear();
    useCalculationStore.getState().clear();
    useSessionStore.getState().reset();
    useUiStore.setState({ showDemoData: false });
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("zeigt im projektlosen Zustand 'Kein Projekt' und Neu/Öffnen", () => {
    renderCard();
    expect(screen.getByTestId("workspace-status-badge")).toHaveTextContent(de.workspace.status.none);
    expect(screen.getByRole("button", { name: de.workspace.actions.new })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: de.workspace.actions.open })).toBeInTheDocument();
    expect(screen.getByTestId("workspace-empty")).toBeInTheDocument();
    // Demo-Einstieg nur bei aktivierter Einstellung.
    expect(screen.queryByRole("button", { name: de.workspace.actions.demo })).toBeNull();
  });

  it("blendet den Demo-Einstieg ein, wenn showDemoData aktiv ist", () => {
    useUiStore.setState({ showDemoData: true });
    renderCard();
    expect(screen.getByRole("button", { name: de.workspace.actions.demo })).toBeInTheDocument();
  });

  it("kennzeichnet ein Demo-Projekt als 'Demo' und bietet Speichern/Schließen", () => {
    const { project, uiMetadata } = createProjectFromTemplate("demo-synthetic");
    useProjectStore.getState().createProject(project, uiMetadata);
    renderCard();
    expect(screen.getByTestId("workspace-status-badge")).toHaveTextContent(de.workspace.status.demo);
    expect(screen.getByRole("button", { name: de.workspace.actions.save })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: de.workspace.actions.saveAs })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: de.workspace.actions.close })).toBeInTheDocument();
  });

  it("leitet 'Neu' ab: reales Projekt, geändert, noch nie gespeichert", () => {
    useProjectStore.getState().createProject(newRealProject(), realMeta);
    renderCard();
    expect(screen.getByTestId("workspace-status-badge")).toHaveTextContent(de.workspace.status.new);
  });

  it("leitet 'Gespeichert' ab: realer Pfad, sauber", () => {
    useProjectStore.getState().setProject(newRealProject(), "/tmp/p.json", realMeta);
    renderCard();
    expect(screen.getByTestId("workspace-status-badge")).toHaveTextContent(de.workspace.status.saved);
  });

  it("leitet 'Geändert' ab: gespeichert und danach erneut bearbeitet", () => {
    useProjectStore.getState().setProject(newRealProject(), "/tmp/p.json", realMeta);
    useProjectStore.getState().patchProject({ name: "Geändert" });
    renderCard();
    expect(screen.getByTestId("workspace-status-badge")).toHaveTextContent(
      de.workspace.status.modified,
    );
  });

  it("schließt das Projekt nach Bestätigung und kehrt in den projektlosen Zustand zurück", () => {
    const { project, uiMetadata } = createProjectFromTemplate("demo-synthetic");
    useProjectStore.getState().createProject(project, uiMetadata); // dirty
    const confirmMock = vi.fn(() => true);
    vi.stubGlobal("confirm", confirmMock);

    renderCard();
    fireEvent.click(screen.getByRole("button", { name: de.workspace.actions.close }));

    expect(confirmMock).toHaveBeenCalledTimes(1);
    expect(useProjectStore.getState().project).toBeNull();
    // Karte zeigt nun den projektlosen Zustand.
    expect(screen.getByTestId("workspace-status-badge")).toHaveTextContent(de.workspace.status.none);
  });

  it("behält das Projekt, wenn das Schließen bei Änderungen abgebrochen wird", () => {
    const { project, uiMetadata } = createProjectFromTemplate("demo-synthetic");
    useProjectStore.getState().createProject(project, uiMetadata);
    const confirmMock = vi.fn(() => false);
    vi.stubGlobal("confirm", confirmMock);

    renderCard();
    fireEvent.click(screen.getByRole("button", { name: de.workspace.actions.close }));

    expect(confirmMock).toHaveBeenCalledTimes(1);
    expect(useProjectStore.getState().project).not.toBeNull();
  });
});
