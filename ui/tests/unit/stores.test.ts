import { describe, expect, it, beforeEach } from "vitest";
import { useProjectStore } from "@/stores/project-store";
import { useCalculationStore } from "@/stores/calculation-store";
import { useSettingsStore } from "@/stores/settings-store";
import { calculateRequestFixture, calculateResponseFixture } from "../fixtures";
import type { UncertaintyProject, CalculateResponse } from "@/schemas";
import { createProjectFromTemplate } from "@/features/project";

const project = (calculateRequestFixture as { project: UncertaintyProject }).project;
const calcResponse = (calculateResponseFixture as { result: CalculateResponse }).result;

beforeEach(() => {
  useProjectStore.getState().clear();
  useCalculationStore.getState().clear();
  useSettingsStore.setState({
    locale: "de-DE",
    referenceDir: null,
    enginePort: 5217,
    formulaProfilePath: null,
    defaultProjectDir: null,
    defaultExportDir: null,
    defaultProfileId: null,
  });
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
