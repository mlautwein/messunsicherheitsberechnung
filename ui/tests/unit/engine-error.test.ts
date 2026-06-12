import { describe, it, expect } from "vitest";
import { EngineError, describeEngineError } from "@/api/engine-error";

/**
 * P1 Vertragsbereinigung: die neuen, eindeutigen Fehlercodes muessen kontextfrei
 * gemappt werden; die alten (kontextabhaengigen) Kompensationen bleiben erhalten.
 */
describe("describeEngineError", () => {
  it("mappt project.not_found unabhaengig vom Endpoint", () => {
    const err = new EngineError({ code: "project.not_found", message: "x", endpoint: "load" });
    expect(describeEngineError(err)).toBe("Projektdatei wurde nicht gefunden.");
  });

  it("mappt export_dir.invalid unabhaengig vom Endpoint", () => {
    const err = new EngineError({ code: "export_dir.invalid", message: "x", endpoint: "export-report" });
    expect(describeEngineError(err)).toBe("Zielverzeichnis fuer den Export ist ungueltig.");
  });

  it("haelt die alte profile.unknown+load-Kompensation aufrecht (Abwaertskompat.)", () => {
    const err = new EngineError({ code: "profile.unknown", message: "x", endpoint: "load" });
    expect(describeEngineError(err)).toBe("Projektdatei wurde nicht gefunden.");
  });

  it("liefert fuer ein generisches profile.unknown weiterhin die Profil-Meldung", () => {
    const err = new EngineError({ code: "profile.unknown", message: "x", endpoint: "calculate" });
    expect(describeEngineError(err)).toBe("Berechnungsprofil unbekannt.");
  });
});
