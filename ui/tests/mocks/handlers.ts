/**
 * MSW-Handler fuer die Engine-API (nur fuer Unit-/Integrationstests).
 * Antworten spiegeln den ECHTEN Umschlag der Engine.Host: JEDE Antwort ist ein
 * EngineResponse<T> — auch /health und /version. calculate/validate nutzen die
 * realen Sample-Antworten. KEINE berechneten Werte.
 */
import { http, HttpResponse } from "msw";
import { ENGINE_BASE_URL } from "@/shared/config/env";
import {
  calculateResponseFixture,
  evaluateCurveResponseFixture,
  validateResponseFixture,
  renderReportResponseFixture,
  describeProfileResponseFixture,
} from "../fixtures";

const url = (path: string) => `${ENGINE_BASE_URL}${path}`;
const engine = { name: "Messunsicherheit", version: "1.0.0" };

function ok<T>(result: T) {
  return HttpResponse.json({ schemaVersion: "1.0", engine, result, error: null });
}

export const handlers = [
  http.get(url("/health"), () => ok({ status: "ok", uptimeMs: 1234 })),
  http.get(url("/version"), () => ok({ schemaVersion: "1.0", engine, api: "1.0" })),
  http.post(url("/v1/profiles:describe"), () => HttpResponse.json(describeProfileResponseFixture)),
  http.post(url("/v1/calculate"), () => HttpResponse.json(calculateResponseFixture)),
  http.post(url("/v1/uncertainty:evaluate-curve"), () => HttpResponse.json(evaluateCurveResponseFixture)),
  http.post(url("/v1/validate"), () => HttpResponse.json(validateResponseFixture)),
  http.post(url("/v1/reports:render"), () => HttpResponse.json(renderReportResponseFixture)),
];
