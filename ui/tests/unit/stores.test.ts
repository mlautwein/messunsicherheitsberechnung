import { describe, expect, it, beforeEach } from "vitest";
import { useProjectStore } from "@/stores/project-store";
import { useCalculationStore } from "@/stores/calculation-store";
import {
  SETTINGS_STORAGE_KEY,
  resetSettingsPersistenceForTests,
  useSettingsStore,
} from "@/stores/settings-store";
import { useEngineSidecarStore } from "@/stores/engine-sidecar-store";
import { useSessionStore } from "@/stores/session-store";
import { RECENT_PROJECTS_STORAGE_KEY, useRecentProjectsStore } from "@/stores/mru-store";
import { calculateRequestFixture, calculateResponseFixture } from "../fixtures";
import type { UncertaintyProject, CalculateResponse } from "@/schemas";
import { createProjectFromTemplate } from "@/features/project";

const project = (calculateRequestFixture as { project: UncertaintyProject }).project;
const calcResponse = (calculateResponseFixture as { result: CalculateResponse }).result;

beforeEach(() => {
  window.localStorage.removeItem(RECENT_PROJECTS_STORAGE_KEY);
  window.localStorage.removeItem(SETTINGS_STORAGE_KEY);
  resetSettingsPersistenceForTests();
  useProjectStore.getState().clear();
  useCalculationStore.getState().clear();
  useRecentProjectsStore.getState().clear();
  useSettingsStore.setState({
    locale: "de-DE",
    referenceDir: null,
    enginePort: 5217,
    formulaProfilePath: null,
    defaultProjectDir: null,
    defaultExportDir: null,
    defaultProfileId: null,
    hydrated: true,
    persistenceBackend: "localStorage",
    persistenceError: null,
  });
  useEngineSidecarStore.getState().clear();
  useSessionStore.getState().reset();
});

describe("project-store", () => {
  it("setProject uebernimmt Projekt + Pfad und ist nicht dirty", () => {
    useProjectStore.getState().setProject(project, "/x.json");
    const s = useProjectStore.getState();
    expect(s.project?.name).toBe(project.name);
    expect(s.path).toBe("/x.json");
    expect(s.isDirty).toBe(false);
  });

  it("patchProject markiert als geaendert", () => {
    useProjectStore.getState().setProject(project, "/x.json");
    useProjectStore.getState().patchProject({ name: "Geaendert" });
    expect(useProjectStore.getState().isDirty).toBe(true);
    expect(useProjectStore.getState().project?.name).toBe("Geaendert");
  });

  it("patchProject invalidiert bestehende Engine-Ergebnisse", () => {
    useProjectStore.getState().setProject(project, "/x.json");
    useCalculationStore.getState().setResult(calcResponse);
    useProjectStore.getState().patchProject({ name: "Geaendert" });
    expect(useCalculationStore.getState().result).toBeNull();
  });

  it("createProject startet einen lokalen Entwurf aus Vorlage", () => {
    const draft = createProjectFromTemplate("nordtest-single-reference");
    useProjectStore.getState().createProject(draft.project, draft.uiMetadata);
    const s = useProjectStore.getState();
    expect(s.project?.biasData.mode).toBe("SingleReference");
    expect(s.uiMetadata.description).toContain("einzelne Referenz");
    expect(s.path).toBeNull();
    expect(s.isDirty).toBe(true);
  });

  it("patchUiMetadata markiert dirty und invalidiert Ergebnisse", () => {
    useProjectStore.getState().setProject(project, "/x.json");
    useCalculationStore.getState().setResult(calcResponse);
    useProjectStore.getState().patchUiMetadata({ description: "Beschreibung" });
    expect(useProjectStore.getState().uiMetadata.description).toBe("Beschreibung");
    expect(useProjectStore.getState().isDirty).toBe(true);
    expect(useCalculationStore.getState().result).toBeNull();
  });

  it("markSaved setzt dirty zurueck und merkt den Pfad", () => {
    useProjectStore.getState().setProject(project, "/x.json");
    useProjectStore.getState().patchProject({ name: "X" });
    useProjectStore.getState().markSaved("/y.json");
    expect(useProjectStore.getState().isDirty).toBe(false);
    expect(useProjectStore.getState().path).toBe("/y.json");
  });

  it("erhaelt Zusatzkomponenten beim Laden und markiert Bearbeitung als dirty", () => {
    const loaded = {
      ...project,
      additionalComponents: [
        {
          name: "Probenvorbereitung",
          standardUncertainty: 0.03,
          unit: "mg/L",
          distribution: "normal",
          divisor: 2,
          degreesOfFreedom: 12,
          source: "SOP-42",
        },
      ],
    };
    useProjectStore.getState().setProject(loaded, "/x.json");
    useCalculationStore.getState().setResult(calcResponse);

    expect(useProjectStore.getState().isDirty).toBe(false);
    expect(useProjectStore.getState().project?.additionalComponents).toEqual(
      loaded.additionalComponents,
    );

    useProjectStore.getState().patchProject({
      additionalComponents: [
        ...loaded.additionalComponents,
        {
          name: "Pipette",
          standardUncertainty: 0.01,
          unit: "mg/L",
          distribution: "rectangular",
          divisor: 1.7320508075688772,
          degreesOfFreedom: 20,
          source: "Kalibrierschein",
        },
      ],
    });

    expect(useProjectStore.getState().isDirty).toBe(true);
    expect(useProjectStore.getState().project?.additionalComponents?.map((item) => item.name)).toEqual([
      "Probenvorbereitung",
      "Pipette",
    ]);
    expect(useCalculationStore.getState().result).toBeNull();

    useProjectStore.getState().markSaved();
    expect(useProjectStore.getState().isDirty).toBe(false);
    expect(useProjectStore.getState().path).toBe("/x.json");
  });
});

describe("session-store reset on project switch (R1)", () => {
  const primeSession = () => {
    useSessionStore.getState().markValidationRan("Passed");
    useSessionStore.getState().markExported(null);
    const s = useSessionStore.getState();
    expect(s.validationRan).toBe(true);
    expect(s.exportedThisSession).toBe(true);
  };

  it("setProject (Projekt laden) setzt Validierungs-/Export-Flags zurueck", () => {
    primeSession();
    useProjectStore.getState().setProject(project, "/x.json");
    const s = useSessionStore.getState();
    expect(s.validationRan).toBe(false);
    expect(s.validationStatus).toBeNull();
    expect(s.exportedThisSession).toBe(false);
    expect(s.lastExportMetadata).toBeNull();
  });

  it("createProject (neues Projekt / Demo / Wizard) setzt die Session-Flags zurueck", () => {
    primeSession();
    const draft = createProjectFromTemplate("nordtest-single-reference");
    useProjectStore.getState().createProject(draft.project, draft.uiMetadata);
    const s = useSessionStore.getState();
    expect(s.validationRan).toBe(false);
    expect(s.exportedThisSession).toBe(false);
  });

  it("clear (Projekt schliessen) setzt die Session-Flags zurueck", () => {
    primeSession();
    useProjectStore.getState().clear();
    const s = useSessionStore.getState();
    expect(s.validationRan).toBe(false);
    expect(s.exportedThisSession).toBe(false);
  });

  it("patchProject (Formularaenderung) setzt die Session-Flags NICHT zurueck", () => {
    useProjectStore.getState().setProject(project, "/x.json");
    primeSession();
    useProjectStore.getState().patchProject({ name: "Geaendert" });
    const s = useSessionStore.getState();
    expect(s.validationRan).toBe(true);
    expect(s.exportedThisSession).toBe(true);
  });

  it("patchUiMetadata (Formularaenderung) setzt die Session-Flags NICHT zurueck", () => {
    useProjectStore.getState().setProject(project, "/x.json");
    primeSession();
    useProjectStore.getState().patchUiMetadata({ description: "Notiz" });
    const s = useSessionStore.getState();
    expect(s.validationRan).toBe(true);
    expect(s.exportedThisSession).toBe(true);
  });
});

describe("calculation-store", () => {
  it("setResult speichert die Engine-Antwort + Zeitstempel", () => {
    useCalculationStore.getState().setResult(calcResponse);
    const s = useCalculationStore.getState();
    expect(s.result?.result.combinedStandardUncertainty).toBe(
      calcResponse.result.combinedStandardUncertainty,
    );
    expect(s.calculatedAt).not.toBeNull();
  });

  it("clear setzt das Ergebnis zurueck", () => {
    useCalculationStore.getState().setResult(calcResponse);
    useCalculationStore.getState().clear();
    expect(useCalculationStore.getState().result).toBeNull();
  });
});

describe("settings-store", () => {
  it("speichert Desktop-Engine- und Dialogeinstellungen", () => {
    useSettingsStore.getState().setEnginePort(5333);
    useSettingsStore.getState().setFormulaProfilePath("/formulas");
    useSettingsStore.getState().setDefaultProjectDir("/projects");
    useSettingsStore.getState().setDefaultExportDir("/exports");
    useSettingsStore.getState().setReferenceDir("/references");

    const s = useSettingsStore.getState();
    expect(s.enginePort).toBe(5333);
    expect(s.formulaProfilePath).toBe("/formulas");
    expect(s.defaultProjectDir).toBe("/projects");
    expect(s.defaultExportDir).toBe("/exports");
    expect(s.referenceDir).toBe("/references");
  });
});

describe("recent-projects-store", () => {
  it("fuegt Projekte mit Stammdaten an den Anfang der MRU-Liste", () => {
    useRecentProjectsStore
      .getState()
      .upsertProject("/projects/a.json", project, "opened", "2026-01-01T10:00:00.000Z");

    expect(useRecentProjectsStore.getState().entries).toEqual([
      {
        path: "/projects/a.json",
        projectName: project.name,
        analyte: project.method.parameter,
        matrix: project.method.matrix,
        lastUsedAt: "2026-01-01T10:00:00.000Z",
        lastAction: "opened",
        exists: true,
      },
    ]);
  });

  it("fuehrt Duplikate nach Pfad zusammen und verschiebt den neuesten Eintrag nach oben", () => {
    useRecentProjectsStore
      .getState()
      .upsertProject("/projects/a.json", project, "opened", "2026-01-01T10:00:00.000Z");
    useRecentProjectsStore
      .getState()
      .upsertProject("/projects/b.json", { ...project, name: "B" }, "opened", "2026-01-01T11:00:00.000Z");
    useRecentProjectsStore
      .getState()
      .upsertProject("/projects/a.json", { ...project, name: "A gespeichert" }, "saved", "2026-01-01T12:00:00.000Z");

    const entries = useRecentProjectsStore.getState().entries;
    expect(entries).toHaveLength(2);
    expect(entries[0]).toMatchObject({
      path: "/projects/a.json",
      projectName: "A gespeichert",
      lastAction: "saved",
      lastUsedAt: "2026-01-01T12:00:00.000Z",
    });
    expect(entries[1].path).toBe("/projects/b.json");
  });

  it("begrenzt die MRU-Liste auf zehn Eintraege", () => {
    for (let index = 0; index < 11; index += 1) {
      useRecentProjectsStore.getState().upsertProject(
        `/projects/${index}.json`,
        { ...project, name: `Projekt ${index}` },
        "opened",
        `2026-01-01T10:${String(index).padStart(2, "0")}:00.000Z`,
      );
    }

    const entries = useRecentProjectsStore.getState().entries;
    expect(entries).toHaveLength(10);
    expect(entries[0].path).toBe("/projects/10.json");
    expect(entries.some((entry) => entry.path === "/projects/0.json")).toBe(false);
  });

  it("entfernt einzelne Eintraege", () => {
    useRecentProjectsStore.getState().upsertProject("/projects/a.json", project, "opened");
    useRecentProjectsStore.getState().remove("/projects/a.json");
    expect(useRecentProjectsStore.getState().entries).toEqual([]);
  });

  it("markiert fehlende Dateien sichtbar, ohne sie zu loeschen", () => {
    useRecentProjectsStore.getState().upsertProject("/projects/missing.json", project, "opened");
    useRecentProjectsStore.getState().markMissing("/projects/missing.json");

    expect(useRecentProjectsStore.getState().entries).toHaveLength(1);
    expect(useRecentProjectsStore.getState().entries[0]).toMatchObject({
      path: "/projects/missing.json",
      exists: false,
    });
  });
});

describe("engine-sidecar-store", () => {
  it("speichert Startfehler und erlaubt Retry-Signale", () => {
    useEngineSidecarStore.getState().setError({
      message: "Port belegt",
      requestedPort: 5217,
      port: 5220,
      sidecarPath: "/engine",
    });

    expect(useEngineSidecarStore.getState().state).toBe("error");
    expect(useEngineSidecarStore.getState().error?.requestedPort).toBe(5217);

    useEngineSidecarStore.getState().retry();
    expect(useEngineSidecarStore.getState().retryNonce).toBe(1);
  });
});
