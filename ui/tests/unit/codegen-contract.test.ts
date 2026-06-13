// @vitest-environment node

import { readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

const here = dirname(fileURLToPath(import.meta.url));
const generatedTypes = readFileSync(
  resolve(here, "../../src/schemas/generated/engine.types.ts"),
  "utf8",
);

describe("Engine codegen contract", () => {
  it("enthaelt die additiven GUM-Vorphase-Typen aus dem Schema", () => {
    expect(generatedTypes).toContain(
      'export type MethodKind = "TopDown" | "GumGuf" | "GumMonteCarlo" | "Hybrid";',
    );
    expect(generatedTypes).toContain("methodKind?: MethodKind;");
    expect(generatedTypes).toContain("divisor?: NullableNumber;");
    expect(generatedTypes).toContain("degreesOfFreedom?: NullableNumber;");
  });
});
