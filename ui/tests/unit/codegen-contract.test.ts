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

  it("enthaelt die additiven profiles:describe-Typen aus dem Schema", () => {
    expect(generatedTypes).toContain("export interface DescribeProfileResponse {");
    expect(generatedTypes).toContain("export interface ProfileFieldDescriptor {");
    expect(generatedTypes).toContain("export interface ProfileFormulaMetadata {");
    expect(generatedTypes).toContain("formulaMetadata: ProfileFormulaMetadata[];");
    // String/String-Karte fuer Feldhilfen und Warncode-Bedeutungen.
    expect(generatedTypes).toContain("fieldDescriptions: StringStringMap;");
    expect(generatedTypes).toContain("warningCodeDescriptions: StringStringMap;");
  });

  it("enthaelt die additiven u(c)-Kurven-Typen aus dem Schema", () => {
    expect(generatedTypes).toContain("export interface EvaluateCurveRange {");
    expect(generatedTypes).toContain("export interface UncertaintyCurvePoint {");
    expect(generatedTypes).toContain("export interface UncertaintyCurveCrossover {");
    expect(generatedTypes).toContain("export interface EvaluateCurveResponse {");
    expect(generatedTypes).toContain("points: UncertaintyCurvePoint[];");
    // crossoverPoint ist additiv/optional.
    expect(generatedTypes).toContain("crossoverPoint?: UncertaintyCurveCrossover;");
    expect(generatedTypes).toContain("relativeUncertaintyPercent: NullableNumber;");
  });
});
