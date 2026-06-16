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

  it("enthaelt die additiven GUM-Messmodell-Typen (Welle 1) aus dem Schema", () => {
    expect(generatedTypes).toContain('export type UncertaintyType = "TypeA" | "TypeB" | "Hybrid";');
    expect(generatedTypes).toContain('export type McIntervalType = "Symmetric" | "Shortest";');
    expect(generatedTypes).toContain("export interface MeasurementModel {");
    expect(generatedTypes).toContain("export interface InputQuantity {");
    expect(generatedTypes).toContain("export interface Correlation {");
    expect(generatedTypes).toContain("export interface MonteCarloSettings {");
    // Messmodell traegt Eingangsgroessen, Korrelationen und optionale MC-Settings.
    expect(generatedTypes).toContain("inputQuantities: InputQuantity[];");
    expect(generatedTypes).toContain("correlations: Correlation[];");
    expect(generatedTypes).toContain("monteCarloSettings?: MonteCarloSettings | null;");
    // measurementModel ist am Projekt additiv/optional (TopDown bleibt kompatibel).
    expect(generatedTypes).toContain("measurementModel?: MeasurementModel | null;");
    expect(generatedTypes).toContain("uncertaintyType: UncertaintyType;");
  });

  it("enthaelt die GUM/GUF-Antworttypen (Welle 2) aus dem Schema", () => {
    expect(generatedTypes).toContain("export interface GumEvaluationResponse {");
    expect(generatedTypes).toContain("export interface GumMeasurand {");
    expect(generatedTypes).toContain("export interface GumSensitivityCoefficient {");
    expect(generatedTypes).toContain("export interface GumBudgetEntry {");
    // methodKind ist auf den Literaltyp "GumGuf" festgelegt (const im Schema).
    expect(generatedTypes).toContain('methodKind: "GumGuf";');
    // effectiveDegreesOfFreedom ist additiv/optional.
    expect(generatedTypes).toContain("effectiveDegreesOfFreedom?: NullableNumber;");
    expect(generatedTypes).toContain("sensitivityCoefficients: GumSensitivityCoefficient[];");
    expect(generatedTypes).toContain("uncertaintyBudget: GumBudgetEntry[];");
    expect(generatedTypes).toContain("varianceSharePercent: number;");
  });

  it("enthaelt die Monte-Carlo-Antworttypen (Welle 3) aus dem Schema", () => {
    expect(generatedTypes).toContain("export interface MonteCarloRunResponse {");
    expect(generatedTypes).toContain("export interface MonteCarloHistogramBin {");
    expect(generatedTypes).toContain("export interface MonteCarloCoverageInterval {");
    // methodKind ist auf den Literaltyp "GumMonteCarlo" festgelegt (const im Schema).
    expect(generatedTypes).toContain('methodKind: "GumMonteCarlo";');
    expect(generatedTypes).toContain("coverageInterval95: MonteCarloCoverageInterval;");
    expect(generatedTypes).toContain("histogram: MonteCarloHistogramBin[];");
    expect(generatedTypes).toContain("quantile2_5: number;");
    expect(generatedTypes).toContain("quantile97_5: number;");
    expect(generatedTypes).toContain("sampleCount: number;");
  });

  it("enthaelt die additiven profiles:describe-GUM-Metadaten aus dem Schema", () => {
    expect(generatedTypes).toContain("supportedMethodKinds: MethodKind[];");
    expect(generatedTypes).toContain("supportedDistributions: string[];");
    expect(generatedTypes).toContain("supportsMeasurementModel: boolean;");
    expect(generatedTypes).toContain("supportsCorrelations: boolean;");
    expect(generatedTypes).toContain("supportsMonteCarlo: boolean;");
    expect(generatedTypes).toContain("defaultMonteCarloSettings: MonteCarloSettings;");
    expect(generatedTypes).toContain("distributionDescriptions: StringStringMap;");
    expect(generatedTypes).toContain("measurementModelFieldDescriptions: StringStringMap;");
  });
});
