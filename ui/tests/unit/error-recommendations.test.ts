import { describe, it, expect } from "vitest";
import { EngineError, explainEngineError } from "@/api/engine-error";
import { de } from "@/shared/i18n/messages.de";
import { en } from "@/shared/i18n/messages.en";

describe("explainEngineError (Fehler mit Handlungsempfehlung, docs/17 §3.5)", () => {
  it("liefert Erklärung, Empfehlung und Aktionsziel für project.not_found", () => {
    const err = new EngineError({ code: "project.not_found", message: "x", endpoint: "load" });
    const result = explainEngineError(err, de);
    expect(result.message).toBe("Projektdatei wurde nicht gefunden.");
    expect(result.recommendation).toContain("Zuletzt geöffnet");
    expect(result.actionLabel).toBe("Zur Projekt-Seite");
    expect(result.actionRoute).toBe("/projekt");
  });

  it("lokalisiert die Empfehlung über den EN-Katalog", () => {
    const err = new EngineError({ code: "engine.unreachable", message: "x" });
    const result = explainEngineError(err, en);
    expect(result.message).toBe("Engine not reachable.");
    expect(result.actionRoute).toBe("/einstellungen");
  });

  it("hält die Abwärtskompensation überladener Codes aufrecht", () => {
    const legacyLoad = new EngineError({ code: "profile.unknown", message: "x", endpoint: "load" });
    expect(explainEngineError(legacyLoad, de).message).toBe("Projektdatei wurde nicht gefunden.");

    const legacyExport = new EngineError({
      code: "reference_dir.invalid",
      message: "x",
      endpoint: "export-report",
    });
    expect(explainEngineError(legacyExport, de).message).toBe(
      "Zielverzeichnis für den Export ist ungültig.",
    );
  });

  it("fällt für unbekannte Codes auf die Engine-Message zurück", () => {
    const err = new EngineError({ code: "totally.new" as never, message: "Originaltext" });
    const result = explainEngineError(err, de);
    expect(result.message).toBe("Originaltext");
    expect(result.recommendation).toBeUndefined();
  });

  it("kennt UI-Empfehlungen für bekannte Warncodes (Zusatz, nie Ersatz)", () => {
    expect(de.warnings.recommendations["precision.too-few-values"]).toContain("Replikate");
    expect(en.warnings.recommendations["precision.too-few-values"]).toContain("replicates");
    expect(de.warnings.recommendations["precision.range-factor-missing"]).toContain("d2-Faktor");
    expect(de.warnings.recommendations["bias.no-data"]).toContain("Bias-Seite");
    expect(de.warnings.recommendations["profile.unknown"]).toContain("Formelprofil-Pfad");
    expect(de.warnings.recommendations["validation.failed"]).toContain("Validierungsseite");
    expect(de.warnings.recommendations["reference_dir.invalid"]).toContain("Referenzverzeichnis");
  });

  it("haelt Warncode-Empfehlungen in DE/EN schluesselgleich", () => {
    expect(Object.keys(en.warnings.recommendations).sort()).toEqual(
      Object.keys(de.warnings.recommendations).sort(),
    );
  });
});
