import { describe, it, expect } from "vitest";
import {
  getProjectStatus,
  getNextProjectStep,
  getMissingMasterDataFields,
} from "@/features/project/project-status";
import { createProjectFromTemplate } from "@/features/project/project-templates";

const idleSignals = {
  hasResult: false,
  resultStale: false,
  validationRan: false,
  exportedThisSession: false,
};

describe("project-status (reine Zustandsableitung, keine fachliche Bewertung)", () => {
  it("liefert ohne Projekt nur offene Schritte", () => {
    const steps = getProjectStatus(null, idleSignals);
    expect(steps.every((s) => s.state === "incomplete")).toBe(true);
  });

  it("leitet beim leeren Template offene Stammdaten und Daten ab", () => {
    const { project } = createProjectFromTemplate("empty");
    const steps = getProjectStatus(project, idleSignals);
    const byId = new Map(steps.map((s) => [s.id, s]));
    expect(byId.get("stammdaten")?.state).toBe("incomplete");
    expect(byId.get("praezision")?.state).toBe("incomplete");
    // Bias-Modus None => nicht erforderlich.
    expect(byId.get("bias")?.state).toBe("not-required");
    expect(byId.get("zusatzkomponenten")?.state).toBe("optional-empty");
    expect(getNextProjectStep(steps)?.id).toBe("stammdaten");
  });

  it("zählt beim Demo-Projekt Eingaben und führt zum Berechnungsschritt", () => {
    const { project } = createProjectFromTemplate("demo-synthetic");
    const steps = getProjectStatus(project, idleSignals);
    const byId = new Map(steps.map((s) => [s.id, s]));
    expect(byId.get("stammdaten")?.state).toBe("complete");
    expect(byId.get("praezision")).toMatchObject({ state: "complete", count: 12 });
    expect(byId.get("bias")).toMatchObject({ state: "complete", count: 1 });
    expect(byId.get("zusatzkomponenten")).toMatchObject({ state: "complete", count: 2 });
    expect(getNextProjectStep(steps)?.id).toBe("berechnung");
  });

  it("markiert ein veraltetes Ergebnis als stale und als nächsten Schritt", () => {
    const { project } = createProjectFromTemplate("demo-synthetic");
    const steps = getProjectStatus(project, {
      ...idleSignals,
      hasResult: true,
      resultStale: true,
    });
    const berechnung = steps.find((s) => s.id === "berechnung");
    expect(berechnung?.state).toBe("stale");
    expect(getNextProjectStep(steps)?.id).toBe("berechnung");
  });

  it("springt nach erfolgreicher Berechnung zum Export (Validierung ist optional)", () => {
    const { project } = createProjectFromTemplate("demo-synthetic");
    const steps = getProjectStatus(project, { ...idleSignals, hasResult: true });
    expect(getNextProjectStep(steps)?.id).toBe("export");
  });

  it("liefert Feld-Schlüssel (keine Anzeigetexte) für fehlende Stammdaten", () => {
    const { project } = createProjectFromTemplate("empty");
    const missing = getMissingMasterDataFields(project);
    expect(missing).toContain("name");
    expect(missing).toContain("unit");
  });
});
