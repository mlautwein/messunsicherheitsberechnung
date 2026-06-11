// @vitest-environment node
//
// Transport-Test: echter Engine-Client gegen MSW. Laeuft in node-Umgebung,
// damit fetch/AbortController nativ (undici-kompatibel) sind. Antworten sind die
// ECHTEN Vertragsbeispiele aus samples/engine-api — keine erfundenen Werte.
import { describe, expect, it } from "vitest";
import { http, HttpResponse } from "msw";
import { server } from "../mocks/server";
import { calculateRequestFixture } from "../fixtures";
import { getHealth, calculate, EngineError } from "@/api";
import { ENGINE_BASE_URL } from "@/shared/config/env";
import type { UncertaintyProject } from "@/schemas";

const project = (calculateRequestFixture as { project: UncertaintyProject }).project;

describe("engine-client (Transport)", () => {
  it("getHealth liefert Status ok", async () => {
    const health = await getHealth();
    expect(health.status).toBe("ok");
  });

  it("calculate packt den Umschlag aus und liefert das Vertragsergebnis", async () => {
    const res = await calculate(project);
    // Wert stammt aus der echten Beispielantwort, nicht aus dem Frontend.
    expect(typeof res.result.combinedStandardUncertainty).toBe("number");
    expect(Array.isArray(res.warnings)).toBe(true);
  });

  it("wandelt einen error-Umschlag in eine EngineError mit Vertragscode", async () => {
    server.use(
      http.post(`${ENGINE_BASE_URL}/v1/calculate`, () =>
        HttpResponse.json({
          schemaVersion: "1.0",
          engine: { name: "Messunsicherheit", version: "1.0.0" },
          result: null,
          error: { code: "profile.unknown", message: "Profil fehlt." },
        }),
      ),
    );
    await expect(calculate(project)).rejects.toBeInstanceOf(EngineError);
    await expect(calculate(project)).rejects.toMatchObject({ code: "profile.unknown" });
  });
});
