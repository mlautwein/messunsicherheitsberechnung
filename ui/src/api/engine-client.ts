/**
 * Engine-Client (Low-Level).
 *
 * Verantwortung (docs/15, Abschnitt 3.2):
 *  - Pfad/HTTP-Methode je Engine-Methode bestimmen
 *  - Timeout via AbortController durchsetzen
 *  - Umschlag (EngineResponse<T>) auspacken, schemaVersion pruefen
 *  - bei error-Feld eine EngineError werfen (Transportfehler)
 *  - bei Erfolg `result` zurueckgeben (Domain-Warnungen NICHT werfen)
 *
 * Hinweis: Die echte Engine.Host kapselt JEDE Antwort im Umschlag — auch
 * /health und /version. Es gibt keinen "rohen" Pfad.
 *
 * Enthaelt KEINE Fachlogik und KEINE Berechnungen.
 */
import type { EngineResponse } from "@/schemas";
import { ENGINE_SCHEMA_VERSION } from "@/shared/config/env";
import { ENGINE_TIMEOUTS } from "@/shared/config/timeouts";
import { EngineError } from "./engine-error";
import { httpSend } from "./transport/http";

export type EngineMethod =
  | "health"
  | "version"
  | "describe-profile"
  | "calculate"
  | "evaluate-curve"
  | "evaluate-gum"
  | "run-montecarlo"
  | "explain"
  | "validate"
  | "load"
  | "save"
  | "export-report"
  | "render-report";

interface MethodSpec {
  httpMethod: "GET" | "POST";
  path: string;
}

const METHODS: Record<EngineMethod, MethodSpec> = {
  health: { httpMethod: "GET", path: "/health" },
  version: { httpMethod: "GET", path: "/version" },
  "describe-profile": { httpMethod: "POST", path: "/v1/profiles:describe" },
  calculate: { httpMethod: "POST", path: "/v1/calculate" },
  "evaluate-curve": { httpMethod: "POST", path: "/v1/uncertainty:evaluate-curve" },
  "evaluate-gum": { httpMethod: "POST", path: "/v1/gum:evaluate" },
  "run-montecarlo": { httpMethod: "POST", path: "/v1/montecarlo:run" },
  explain: { httpMethod: "POST", path: "/v1/calculate:explain" },
  validate: { httpMethod: "POST", path: "/v1/validate" },
  load: { httpMethod: "POST", path: "/v1/projects:load" },
  save: { httpMethod: "POST", path: "/v1/projects:save" },
  "export-report": { httpMethod: "POST", path: "/v1/reports:export" },
  "render-report": { httpMethod: "POST", path: "/v1/reports:render" },
};

export interface RequestOptions {
  /** Externes Abbruchsignal (z. B. TanStack Query). Wird mit dem Timeout kombiniert. */
  signal?: AbortSignal;
  /** Timeout-Override in ms. */
  timeoutMs?: number;
}

function withTimeout(method: EngineMethod, external?: AbortSignal, override?: number) {
  const controller = new AbortController();
  const ms = override ?? ENGINE_TIMEOUTS[method];
  const timer = setTimeout(() => controller.abort(), ms);
  if (external) {
    if (external.aborted) controller.abort();
    else external.addEventListener("abort", () => controller.abort(), { once: true });
  }
  return { signal: controller.signal, cleanup: () => clearTimeout(timer) };
}

function isEnvelope(value: unknown): value is EngineResponse<unknown> {
  return typeof value === "object" && value !== null && "schemaVersion" in value;
}

/** Engine-Aufruf mit Umschlag-Auspacken. Liefert das `result` vom Typ T. */
export async function request<T>(
  method: EngineMethod,
  body?: unknown,
  opts?: RequestOptions,
): Promise<T> {
  const spec = METHODS[method];
  const { signal, cleanup } = withTimeout(method, opts?.signal, opts?.timeoutMs);

  try {
    const { httpStatus, body: raw } = await httpSend(spec.httpMethod, spec.path, body, signal);

    if (!isEnvelope(raw)) {
      throw new EngineError({
        code: "engine.internal",
        message: `Antwort von ${method} ist kein gueltiger Umschlag (HTTP ${httpStatus}).`,
        endpoint: method,
        httpStatus,
        details: raw,
      });
    }

    if (raw.schemaVersion !== ENGINE_SCHEMA_VERSION) {
      throw new EngineError({
        code: "engine.version_mismatch",
        message: `Erwartet schemaVersion ${ENGINE_SCHEMA_VERSION}, erhalten ${String(raw.schemaVersion)}.`,
        endpoint: method,
        httpStatus,
      });
    }

    if (raw.error) {
      throw new EngineError({
        code: raw.error.code,
        message: raw.error.message,
        endpoint: method,
        httpStatus,
        details: raw.error.details,
      });
    }

    return raw.result as T;
  } finally {
    cleanup();
  }
}
