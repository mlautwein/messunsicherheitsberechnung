/**
 * Transportfehler der Engine — strikt getrennt von fachlichen Warnungen.
 *
 * `EngineError` wird nur fuer ECHTE Fehler geworfen (error-Feld im Umschlag,
 * Netzwerk/Timeout/Schema-Mismatch). Domain-Warnungen aus `result.warnings`
 * werden NIE geworfen (docs/15, Abschnitt 3.3).
 */
import type { EngineErrorCode } from "@/schemas";
import { de as deCatalog } from "@/shared/i18n/messages.de";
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

/** Aufbereiteter Fehler: Erklärung + Handlungsempfehlung (docs/17 §3.5). */
export interface EngineErrorExplanation {
  message: string;
  recommendation?: string;
  actionLabel?: string;
  /** Routenziel des Aktions-Buttons (App-interne Route). */
  actionRoute?: string;
}

/** Routenziele je Fehlercode für den Aktions-Button (Teil B6). */
const ACTION_ROUTES: Record<string, string> = {
  "project.not_found": "/projekt",
  "project.invalid": "/projekt",
  "calculation.failed": "/",
  "profile.unknown": "/einstellungen",
  "reference_dir.invalid": "/einstellungen",
  "engine.unreachable": "/einstellungen",
};

/**
 * Kontextabhängige, nutzerlesbare Erklärung mit Handlungsempfehlung.
 * Manche Vertragscodes älterer Engines sind überladen (z. B. `profile.unknown`
 * = unbekanntes Profil ODER fehlende Projektdatei), daher wird (endpoint,
 * code) gemeinsam gemappt (docs/13 Limitierungen). Texte kommen aus dem
 * i18n-Katalog (`messages.errors.recommendations`).
 */
export function explainEngineError(
  error: EngineError,
  messages: {
    errors: {
      unknown: string;
      recommendations: Record<
        string,
        { message: string; recommendation?: string; actionLabel?: string }
      >;
    };
  },
): EngineErrorExplanation {
  const { code, endpoint } = error;

  // Abwärtskompatibel: ältere Engines überladen Codes kontextabhängig.
  let effectiveCode: string = code;
  if (code === "profile.unknown" && endpoint === "load") effectiveCode = "project.not_found";
  if (code === "reference_dir.invalid" && endpoint === "export-report") {
    effectiveCode = "export_dir.invalid";
  }

  const entry = messages.errors.recommendations[effectiveCode];
  if (!entry) {
    return { message: error.message || messages.errors.unknown };
  }
  return {
    message: entry.message,
    recommendation: entry.recommendation,
    actionLabel: entry.actionLabel,
    actionRoute: entry.actionLabel ? ACTION_ROUTES[effectiveCode] : undefined,
  };
}

/**
 * Nur der Erklärungstext (Quellsprache Deutsch).
 * @deprecated Komponenten nutzen `explainEngineError` mit dem aktiven Katalog.
 */
export function describeEngineError(error: EngineError): string {
  return explainEngineError(error, deCatalog).message;
}
