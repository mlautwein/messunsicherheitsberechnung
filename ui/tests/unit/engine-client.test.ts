// @vitest-environment node
//
// Transport-Test: echter Engine-Client gegen MSW. Laeuft in node-Umgebung,
// damit fetch/AbortController nativ (undici-kompatibel) sind. Antworten sind die
// ECHTEN Vertragsbeispiele aus samples/engine-api — keine erfundenen Werte.
import { describe, expect, it } from "vitest";
import { http, HttpResponse } from "msw";
import { server } from "../mocks/server";
import { calculateRequestFixture } from "../fixtures";
import { getHealth, getVersion, calculate, loadProject, saveProject, EngineError } from "@/api";
import { ENGINE_BASE_URL } from "@/shared/config/env";
import type { UncertaintyProject } from "@/schemas";

const project = (calculateRequestFixture as { project: UncertaintyProject }).project;
const engine = { name: "Messunsicherheit", version: "1.0.0" };
const enveloped = (result: unknown) => ({ schemaVersion: "1.0", engine, result, error: null });

describe("engine-client (Transport)", () => {
  it("getHealth packt den Umschlag aus (health ist enveloped)", async () => {
    const health = await getHealth();
    expect(health.status).toBe("ok");
  });

  it("getVersion liefert die Vertragsversion 1.0", async () => {
    const version = await getVersion();
    expect(version.schemaVersion).toBe("1.0");
  });

  it("loadProject/saveProject reichen den Pfad korrekt durch", async () => {
    // RegExp-Matcher: MSW interpretiert ":load"/":save" in einem Pfad-String
    // sonst als Pfadparameter und vermischt die Endpunkte.
    server.use(
      http.post(/\/v1\/projects:load$/, () =>
        HttpResponse.json(enveloped({ project, path: "/x.json" })),
      ),
      http.post(/\/v1\/projects:save$/, () =>
        HttpResponse.json(enveloped({ path: "/x.json", bytes: 99 })),
      ),
    );
    const loaded = await loadProject("/x.json");
    expect(loaded.project.calculationProfileId).toBe(project.calculationProfileId);
    const saved = await saveProject(project, "/x.json");
    expect(saved.bytes).toBe(99);
  });

  it("saveProject sendet uiMetadata und additive GUM-Felder mit; loadProject liefert sie zurueck", async () => {
    const gumProject: UncertaintyProject = {
      ...project,
      methodKind: "Hybrid",
      additionalComponents: [
        {
          name: "Kalibrierschein",
          standardUncertainty: 0.02,
          unit: "mg/L",
          distribution: "rectangular",
          divisor: 1.7320508075688772,
          degreesOfFreedom: 20,
          source: "SOP-42",
        },
      ],
    };
    let savedBody:
      | {
          project?: UncertaintyProject;
          uiMetadata?: { description?: string; remarks?: string };
        }
      | undefined;
    server.use(
      http.post(/\/v1\/projects:save$/, async ({ request }) => {
        savedBody = (await request.json()) as typeof savedBody;
        return HttpResponse.json(enveloped({ path: "/x.json", bytes: 1 }));
      }),
      http.post(/\/v1\/projects:load$/, () =>
        HttpResponse.json(
          enveloped({ project: gumProject, path: "/x.json", uiMetadata: { description: "D", remarks: "R" } }),
        ),
      ),
    );

    await saveProject(gumProject, "/x.json", { description: "D", remarks: "R" });
    expect(savedBody?.uiMetadata).toEqual({ description: "D", remarks: "R" });
    expect(savedBody?.project?.methodKind).toBe("Hybrid");
    expect(savedBody?.project?.additionalComponents?.[0]).toMatchObject({
      distribution: "rectangular",
      divisor: 1.7320508075688772,
      degreesOfFreedom: 20,
    });

    const loaded = await loadProject("/x.json");
    expect(loaded.project.methodKind).toBe("Hybrid");
    expect(loaded.uiMetadata).toEqual({ description: "D", remarks: "R" });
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
