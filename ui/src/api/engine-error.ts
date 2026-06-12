/**
 * Transportfehler der Engine — strikt getrennt von fachlichen Warnungen.
 *
 * `EngineError` wird nur fuer ECHTE Fehler geworfen (error-Feld im Umschlag,
 * Netzwerk/Timeout/Schema-Mismatch). Domain-Warnungen aus `result.warnings`
 * werden NIE geworfen (docs/15, Abschnitt 3.3).
 */
import type { EngineErrorCode } from "@/schemas";
import type { EngineMethod } from "./engine-client";

/** Clientseitige Zusatzcodes, die der Server-Vertrag nicht kennt. */
export type ClientErrorCode = "engine.unreachable" | "engine.timeout" | "engine.version_mismatch";

export type AnyEngineErrorCode = EngineErrorCode | ClientErrorCode;

export class EngineError extends Error {
  readonly code: AnyEngineErrorCode;
  readonly endpoint: EngineMethod | null;
  readonly httpStatus: number | undefined;
  readonly details: unknown;

  constructor(params: {
    code: AnyEngineErrorCode;
    message: string;
    endpoint?: EngineMethod | null;
    httpStatus?: number;
    details?: unknown;
  }) {
    super(params.message);
    this.name = "EngineError";
    this.code = params.code;
    this.endpoint = params.endpoint ?? null;
    this.httpStatus = params.httpStatus;
    this.details = params.details;
  }
}

/**
 * Kontextabhaengiger, nutzerlesbarer Text. Manche Vertragscodes sind ueberladen
 * (z. B. `profile.unknown` = unbekanntes Profil ODER fehlende Projektdatei),
 * daher wird (endpoint, code) gemeinsam gemappt (docs/13 Limitierungen).
 * Phase 2.1: bewusst knappe Defaults; Feinschliff je Feature spaeter.
 */
export function describeEngineError(error: EngineError): string {
  const { code, endpoint } = error;
  // Eindeutige, kontextfreie Codes seit P1-Vertragsbereinigung.
  if (code === "project.not_found") {
    return "Projektdatei wurde nicht gefunden.";
  }
  if (code === "export_dir.invalid") {
    return "Zielverzeichnis fuer den Export ist ungueltig.";
  }
  // Abwaertskompatibel: aeltere Engines ueberladen Codes kontextabhaengig.
  if (code === "profile.unknown" && endpoint === "load") {
    return "Projektdatei wurde nicht gefunden.";
  }
  if (code === "reference_dir.invalid" && endpoint === "export-report") {
    return "Zielverzeichnis fuer den Export ist ungueltig.";
  }
  switch (code) {
    case "request.invalid_json":
      return "Anfrage ungueltig (fehlerhaftes JSON oder Pflichtfeld).";
    case "project.invalid":
      return "Projekt ist strukturell unbrauchbar.";
    case "calculation.failed":
      return "Berechnung fehlgeschlagen.";
    case "profile.unknown":
      return "Berechnungsprofil unbekannt.";
    case "validation.failed":
      return "Validierung meldet einen Fehler.";
    case "export.unknown_format":
      return "Unbekanntes Berichtsformat.";
    case "reference_dir.invalid":
      return "Referenzverzeichnis ungueltig.";
    case "method.unknown":
      return "Unbekannter Endpunkt.";
    case "io.error":
      return "Ein-/Ausgabefehler.";
    case "engine.internal":
      return "Interner Engine-Fehler.";
    case "engine.unreachable":
      return "Engine nicht erreichbar.";
    case "engine.timeout":
      return "Zeitueberschreitung bei der Engine.";
    case "engine.version_mismatch":
      return "Engine-Vertragsversion passt nicht (erwartet 1.0).";
    default:
      return error.message;
  }
}
