/**
 * Engine-Client (Low-Level).
 *
 * Verantwortung (docs/15, Abschnitt 3.2):
 *  - Pfad/HTTP-Methode je Engine-Methode bestimmen
 *  - Timeout via AbortController durchsetzen
 *  - Umschlag auspacken, schemaVersion pruefen
 *  - bei error-Feld eine EngineError werfen (Transportfehler)
 *  - bei Erfolg `result` zurueckgeben (Domain-Warnungen NICHT werfen)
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
  | "calculate"
  | "explain"
  | "validate"
  | "load"
  | "save"
  | "export-report";

interface MethodSpec {
  httpMethod: "GET" | "POST";
  path: string;
  /** true: Antwort ist ein EngineResponse<T>-Umschlag; false: rohes JSON. */
  enveloped: boolean;
}

const METHODS: Record<EngineMethod, MethodSpec> = {
  health: { httpMethod: "GET", path: "/health", enveloped: false },
  version: { httpMethod: "GET", path: "/version", enveloped: false },
  calculate: { httpMethod: "POST", path: "/v1/calculate", enveloped: true },
  explain: { httpMethod: "POST", path: "/v1/calculate:explain", enveloped: true },
  validate: { httpMethod: "POST", path: "/v1/validate", enveloped: true },
  load: { httpMethod: "POST", path: "/v1/projects:load", enveloped: true },
  save: { httpMethod: "POST", path: "/v1/projects:save", enveloped: true },
  "export-report": { httpMethod: "POST", path: "/v1/reports:export", enveloped: true },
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

    if (!spec.enveloped) {
      if (httpStatus >= 400) {
        throw new EngineError({
          code: "engine.internal",
          message: `Unerwarteter Status ${httpStatus} bei ${method}.`,
          endpoint: method,
          httpStatus,
        });
      }
      return raw as T;
    }

    if (!isEnvelope(raw)) {
      throw new EngineError({
        code: "engine.internal",
        message: `Antwort von ${method} ist kein gueltiger Umschlag.`,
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
