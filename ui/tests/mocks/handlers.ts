/**
 * MSW-Handler fuer die Engine-API. Antworten stammen aus den echten Samples
 * bzw. sind minimale Health/Version-Stubs (fuer die es keine Sample-Datei gibt).
 * KEINE berechneten Werte — nur Wiedergabe der Vertragsbeispiele.
 */
import { http, HttpResponse } from "msw";
import { ENGINE_BASE_URL } from "@/shared/config/env";
import { calculateResponseFixture, validateResponseFixture } from "../fixtures";

const url = (path: string) => `${ENGINE_BASE_URL}${path}`;

export const handlers = [
  http.get(url("/health"), () => HttpResponse.json({ status: "ok", uptimeMs: 1234 })),
  http.get(url("/version"), () =>
    HttpResponse.json({
      schemaVersion: "1.0",
      engine: { name: "Messunsicherheit", version: "1.0.0" },
      api: "1.0",
    }),
  ),
  http.post(url("/v1/calculate"), () => HttpResponse.json(calculateResponseFixture)),
  http.post(url("/v1/validate"), () => HttpResponse.json(validateResponseFixture)),
];
