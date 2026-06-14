// @vitest-environment node
//
// Transport-Test fuer den additiven Endpunkt profiles:describe gegen MSW.
// Node-Umgebung (nativer fetch/AbortController). Die Antwort ist das ECHTE
// Vertragsbeispiel aus samples/engine-api — keine erfundenen Werte.
import { describe, expect, it } from "vitest";
import { http, HttpResponse } from "msw";
import { server } from "../mocks/server";
import { describeProfileResponseFixture } from "../fixtures";
import { describeProfile, EngineError } from "@/api";
import type { DescribeProfileResponse } from "@/schemas";

const expected = (describeProfileResponseFixture as { result: DescribeProfileResponse }).result;

describe("describeProfile (Transport, profiles:describe)", () => {
  it("packt den Umschlag aus und liefert die beschreibenden Profil-Metadaten", async () => {
    const meta = await describeProfile("iso-11352-2025");
    expect(meta.profileId).toBe(expected.profileId);
    expect(meta.methodKind).toBe("TopDown");
    expect(meta.formulaMetadata.length).toBe(expected.formulaMetadata.length);
    expect(meta.warningCodeDescriptions["precision.too-few-values"]).toBeTypeOf("string");
  });

  it("sendet profileId im Body, wenn angegeben — sonst leeren Body", async () => {
    const bodies: Array<Record<string, unknown>> = [];
    server.use(
      http.post(/\/v1\/profiles:describe$/, async ({ request }) => {
        bodies.push((await request.json()) as Record<string, unknown>);
        return HttpResponse.json(describeProfileResponseFixture);
      }),
    );

    await describeProfile("iso-11352-2025");
    await describeProfile();

    expect(bodies[0]).toEqual({ profileId: "iso-11352-2025" });
    expect(bodies[1]).toEqual({});
  });

  it("wandelt einen error-Umschlag in eine EngineError mit Vertragscode", async () => {
    server.use(
      http.post(/\/v1\/profiles:describe$/, () =>
        HttpResponse.json({
          schemaVersion: "1.0",
          engine: { name: "Messunsicherheit", version: "1.0.0" },
          result: null,
          error: { code: "profile.unknown", message: "Profil fehlt." },
        }),
      ),
    );
    await expect(describeProfile("nope")).rejects.toBeInstanceOf(EngineError);
    await expect(describeProfile("nope")).rejects.toMatchObject({ code: "profile.unknown" });
  });
});
