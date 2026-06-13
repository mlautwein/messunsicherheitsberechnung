import { describe, it, expect } from "vitest";
import {
  createProjectFromTemplate,
  getProjectTemplate,
  DEMO_TEMPLATE_ID,
  PROJECT_TEMPLATES,
} from "@/features/project/project-templates";

/**
 * Demo-Projekt-Spezifikation aus docs/17 §4.2/4.3: vollständige synthetische
 * Daten, bewusst unter der Replikat-Mindestanzahl (eine gewollte Warnung),
 * Korrektur aktiv, zwei Zusatzkomponenten, synthetische Kennzeichnung.
 */
describe("Demo-Projekt-Template", () => {
  it("ist als Vorlage registriert und eindeutig synthetisch gekennzeichnet", () => {
    const template = getProjectTemplate(DEMO_TEMPLATE_ID);
    expect(template.id).toBe("demo-synthetic");
    expect(template.uiMetadata.dataProvenance).toBe("synthetic");
    expect(template.uiMetadata.description).toMatch(/synthetisch/i);
    expect(template.project.name).toMatch(/synthetisch/i);
  });

  it("enthält alle Hauptbereiche: Präzision, Bias mit Korrektur, Zusatzkomponenten", () => {
    const { project } = createProjectFromTemplate(DEMO_TEMPLATE_ID);

    expect(project.precisionData.mode).toBe("Replicates");
    // 12 Replikate — bewusst unter der Profil-Mindestanzahl (Warnung gewollt).
    expect(project.precisionData.replicates).toHaveLength(12);

    expect(project.biasData.mode).toBe("SingleReference");
    expect(project.biasData.correctionMode).toBe("CorrectedResult");
    expect(project.biasData.references).toHaveLength(1);
    expect(project.biasData.references?.[0]?.observedValues).toHaveLength(6);
    expect(project.biasData.references?.[0]?.referenceValue).toBe(8.0);

    expect(project.additionalComponents).toHaveLength(2);
    expect(project.resultContext.measuredValue).toBe(8.4);
    expect(project.calculationProfileId).toBe("iso-11352-2025");
    expect(project.method.unit).toBe("mg/L");

    // Arbeitsbereich deckt den Messwert ab → genau EINE gewollte Warnung
    // (precision.too-few-values), keine range.no-concentration-range.
    expect(project.method.concentrationRanges).toHaveLength(1);
    const range = project.method.concentrationRanges?.[0];
    expect(range?.lower).toBeLessThan(8.4);
    expect(range?.upper).toBeGreaterThan(8.4);
  });

  it("liefert beim Erzeugen tiefe Kopien (Template bleibt unverändert)", () => {
    const first = createProjectFromTemplate(DEMO_TEMPLATE_ID);
    first.project.precisionData.replicates?.push(99);
    first.project.additionalComponents?.pop();

    const second = createProjectFromTemplate(DEMO_TEMPLATE_ID);
    expect(second.project.precisionData.replicates).toHaveLength(12);
    expect(second.project.additionalComponents).toHaveLength(2);
  });

  it("alle Templates bleiben strukturell vollständig (Engine-Pflichtstruktur)", () => {
    for (const template of PROJECT_TEMPLATES) {
      expect(template.project.precisionData).toBeDefined();
      expect(template.project.biasData).toBeDefined();
      expect(template.project.resultContext).toBeDefined();
    }
  });
});
