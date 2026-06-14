/**
 * Test-Fixtures = die ECHTEN Engine-Beispielantworten aus samples/engine-api.
 * Eine einzige Quelle fuer C#-Contract-Tests und UI-Mocks (docs/15, Abschnitt 6.2).
 * Es werden keine Daten erfunden — nur die realen Beispiele geladen.
 */
import { readFileSync } from "node:fs";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const samplesDir = resolve(here, "../../../samples/engine-api");

function loadJson(name: string): Record<string, unknown> {
  return JSON.parse(readFileSync(resolve(samplesDir, name), "utf8")) as Record<string, unknown>;
}

export const calculateRequestFixture = loadJson("calculate.request.json");
export const calculateResponseFixture = loadJson("calculate.response.json");
export const evaluateCurveRequestFixture = loadJson("uncertainty-curve.request.json");
export const evaluateCurveResponseFixture = loadJson("uncertainty-curve.response.json");
export const validateResponseFixture = loadJson("validate.response.json");
export const explainResponseFixture = loadJson("explain.response.json");
export const renderReportResponseFixture = loadJson("render-report.response.json");
export const describeProfileResponseFixture = loadJson("profiles-describe.response.json");
