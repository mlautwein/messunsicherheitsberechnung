/* eslint-disable */
/**
 * GENERIERTE DATEI - NICHT VON HAND EDITIEREN.
 * Quelle: schemas/engine-api/common.schema.json (Engine.Host-Vertrag, schemaVersion 1.0)
 * Neu erzeugen mit: npm run codegen
 */

/**
 * This interface was referenced by `MessunsicherheitEngineAPICommonDefinitions`'s JSON-Schema
 * via the `definition` "nullableNumber".
 */
export type NullableNumber = number | null;
/**
 * This interface was referenced by `MessunsicherheitEngineAPICommonDefinitions`'s JSON-Schema
 * via the `definition` "nullableString".
 */
export type NullableString = string | null;
/**
 * This interface was referenced by `MessunsicherheitEngineAPICommonDefinitions`'s JSON-Schema
 * via the `definition` "nullableInteger".
 */
export type NullableInteger = number | null;
/**
 * This interface was referenced by `MessunsicherheitEngineAPICommonDefinitions`'s JSON-Schema
 * via the `definition` "uncertaintyMode".
 */
export type UncertaintyMode = "Absolute" | "Relative" | "Auto";
/**
 * This interface was referenced by `MessunsicherheitEngineAPICommonDefinitions`'s JSON-Schema
 * via the `definition` "uncertaintyPresentation".
 */
export type UncertaintyPresentation = "Absolute" | "Relative";
/**
 * This interface was referenced by `MessunsicherheitEngineAPICommonDefinitions`'s JSON-Schema
 * via the `definition` "precisionDataMode".
 */
export type PrecisionDataMode = "Replicates" | "PooledGroups" | "Ranges";
/**
 * This interface was referenced by `MessunsicherheitEngineAPICommonDefinitions`'s JSON-Schema
 * via the `definition` "biasDataMode".
 */
export type BiasDataMode = "None" | "SingleReference" | "MultipleReferences" | "Recovery" | "ExternalQualityControl";
/**
 * This interface was referenced by `MessunsicherheitEngineAPICommonDefinitions`'s JSON-Schema
 * via the `definition` "biasCorrectionMode".
 */
export type BiasCorrectionMode = "NoCorrection" | "CorrectedResult" | "MethodCorrection";
/**
 * This interface was referenced by `MessunsicherheitEngineAPICommonDefinitions`'s JSON-Schema
 * via the `definition` "methodKind".
 */
export type MethodKind = "TopDown" | "GumGuf" | "GumMonteCarlo" | "Hybrid";
/**
 * This interface was referenced by `MessunsicherheitEngineAPICommonDefinitions`'s JSON-Schema
 * via the `definition` "uncertaintyType".
 */
export type UncertaintyType = "TypeA" | "TypeB" | "Hybrid";
/**
 * This interface was referenced by `MessunsicherheitEngineAPICommonDefinitions`'s JSON-Schema
 * via the `definition` "mcIntervalType".
 */
export type McIntervalType = "Symmetric" | "Shortest";
/**
 * This interface was referenced by `MessunsicherheitEngineAPICommonDefinitions`'s JSON-Schema
 * via the `definition` "warningSeverity".
 */
export type WarningSeverity = "Info" | "Warning" | "Error";
/**
 * This interface was referenced by `MessunsicherheitEngineAPICommonDefinitions`'s JSON-Schema
 * via the `definition` "validationStatus".
 */
export type ValidationStatus = "Passed" | "Failed" | "Invalid";
/**
 * This interface was referenced by `MessunsicherheitEngineAPICommonDefinitions`'s JSON-Schema
 * via the `definition` "reportVariant".
 */
export type ReportVariant = "full" | "technical" | "management";

/**
 * Geteilte Definitionen fuer alle Engine-Requests und -Responses (Engine.Host, schemaVersion 1.0). Nullable-Felder sind als anyOf[<typ>, null] modelliert, damit sie sowohl mit Standard-2020-12-Werkzeugen als auch mit dem repo-internen, abhaengigkeitsfreien Validator pruefbar sind.
 */
export interface MessunsicherheitEngineAPICommonDefinitions {
  [k: string]: unknown;
}
/**
 * This interface was referenced by `MessunsicherheitEngineAPICommonDefinitions`'s JSON-Schema
 * via the `definition` "engineInfo".
 */
export interface EngineInfo {
  name: string;
  version: string;
}
/**
 * This interface was referenced by `MessunsicherheitEngineAPICommonDefinitions`'s JSON-Schema
 * via the `definition` "engineError".
 */
export interface EngineError {
  code:
    | "request.invalid_json"
    | "project.invalid"
    | "calculation.failed"
    | "profile.unknown"
    | "validation.failed"
    | "export.unknown_format"
    | "io.error"
    | "engine.internal"
    | "method.unknown"
    | "reference_dir.invalid"
    | "project.not_found"
    | "export_dir.invalid";
  message: string;
  details?: unknown;
}
/**
 * Rein beschreibende UI-Stammdaten (Beschreibung/Bemerkungen/Datenherkunft). Additiv, optional, ohne Einfluss auf die Berechnung. Wird beim Speichern/Laden mitgefuehrt.
 *
 * This interface was referenced by `MessunsicherheitEngineAPICommonDefinitions`'s JSON-Schema
 * via the `definition` "uiMetadata".
 */
export interface UiMetadata {
  description?: string;
  remarks?: string;
  /**
   * Datenherkunft (additiv, optional): synthetic = Demo-/Beispielwerte, real = Labordaten. Reine Kennzeichnung fuer die UI, ohne Einfluss auf Berechnung oder Bericht.
   */
  dataProvenance?: "synthetic" | "real";
}
/**
 * This interface was referenced by `MessunsicherheitEngineAPICommonDefinitions`'s JSON-Schema
 * via the `definition` "numericRange".
 */
export interface NumericRange {
  lower: number;
  upper: number;
  unit?: string;
  /**
   * Berechnetes, nur-lesbares Feld (upper - lower); erscheint in serialisierten Projekten.
   */
  width?: number;
}
/**
 * This interface was referenced by `MessunsicherheitEngineAPICommonDefinitions`'s JSON-Schema
 * via the `definition` "concentrationRange".
 */
export interface ConcentrationRange {
  name?: string;
  lower: number;
  upper: number;
  unit?: string;
  uncertaintyPresentation?: UncertaintyPresentation;
  switchConcentration?: NullableNumber;
  notes?: string;
  /**
   * Berechnetes, nur-lesbares Feld (upper - lower); erscheint in serialisierten Projekten.
   */
  width?: number;
}
/**
 * This interface was referenced by `MessunsicherheitEngineAPICommonDefinitions`'s JSON-Schema
 * via the `definition` "measurementMethod".
 */
export interface MeasurementMethod {
  methodName: string;
  parameter: string;
  matrix: string;
  unit: string;
  calibrationRange?: NumericRange | null;
  concentrationRanges?: ConcentrationRange[];
  uncertaintyMode?: UncertaintyMode;
}
/**
 * This interface was referenced by `MessunsicherheitEngineAPICommonDefinitions`'s JSON-Schema
 * via the `definition` "precisionGroup".
 */
export interface PrecisionGroup {
  name: string;
  values: number[];
}
/**
 * This interface was referenced by `MessunsicherheitEngineAPICommonDefinitions`'s JSON-Schema
 * via the `definition` "rangeObservation".
 */
export interface RangeObservation {
  name?: string;
  range: number;
  replicateCount: number;
}
/**
 * This interface was referenced by `MessunsicherheitEngineAPICommonDefinitions`'s JSON-Schema
 * via the `definition` "precisionDataSet".
 */
export interface PrecisionDataSet {
  mode: PrecisionDataMode;
  replicates?: number[];
  groups?: PrecisionGroup[];
  ranges?: RangeObservation[];
  coversWholeAnalyticalProcess?: boolean;
  unit?: string;
}
/**
 * This interface was referenced by `MessunsicherheitEngineAPICommonDefinitions`'s JSON-Schema
 * via the `definition` "referenceMeasurement".
 */
export interface ReferenceMeasurement {
  name?: string;
  observedValues: number[];
  referenceValue: number;
  referenceStandardUncertainty: number;
  unit?: string;
}
/**
 * This interface was referenced by `MessunsicherheitEngineAPICommonDefinitions`'s JSON-Schema
 * via the `definition` "biasDataSet".
 */
export interface BiasDataSet {
  mode: BiasDataMode;
  correctionMode: BiasCorrectionMode;
  references?: ReferenceMeasurement[];
  unit?: string;
}
/**
 * This interface was referenced by `MessunsicherheitEngineAPICommonDefinitions`'s JSON-Schema
 * via the `definition` "additionalComponent".
 */
export interface AdditionalComponent {
  name: string;
  standardUncertainty: number;
  unit?: string;
  distribution?: string;
  divisor?: NullableNumber;
  degreesOfFreedom?: NullableNumber;
  source?: string;
}
/**
 * This interface was referenced by `MessunsicherheitEngineAPICommonDefinitions`'s JSON-Schema
 * via the `definition` "resultContext".
 */
export interface ResultContext {
  measuredValue: number;
  correctedValue?: NullableNumber;
  unit?: string;
  reportingLimit?: NullableNumber;
  decimalPlaces: number;
}
/**
 * Eingangsgroesse Xi eines GUM-Messmodells (Welle 1: rein beschreibend/erfassend; KEINE GUF-/Monte-Carlo-Berechnung). Verteilung/Divisor/Freiheitsgrade/Sensitivitaet werden nur gespeichert, nicht ausgewertet.
 *
 * This interface was referenced by `MessunsicherheitEngineAPICommonDefinitions`'s JSON-Schema
 * via the `definition` "inputQuantity".
 */
export interface InputQuantity {
  id: string;
  symbol: string;
  name: string;
  unit: string;
  estimate: number;
  standardUncertainty: number;
  uncertaintyType: UncertaintyType;
  distribution: string;
  divisor?: NullableNumber;
  degreesOfFreedom?: NullableNumber;
  sensitivityCoefficient?: NullableNumber;
  source?: string;
  description?: string;
}
/**
 * Optionale Korrelation r(Xi, Xj) zwischen zwei Eingangsgroessen. Default-Zustand unkorreliert (keine Eintraege). Welle 1 erfasst nur; es findet KEINE Korrelationsrechnung statt.
 *
 * This interface was referenced by `MessunsicherheitEngineAPICommonDefinitions`'s JSON-Schema
 * via the `definition` "correlation".
 */
export interface Correlation {
  leftInputId: string;
  rightInputId: string;
  coefficient: number;
}
/**
 * Monte-Carlo-Laufparameter (JCGM 101). Welle 1: rein beschreibend/erfassend; es wird KEINE Simulation ausgefuehrt. Seed wird gefuehrt, damit spaetere Laeufe reproduzierbar sind.
 *
 * This interface was referenced by `MessunsicherheitEngineAPICommonDefinitions`'s JSON-Schema
 * via the `definition` "monteCarloSettings".
 */
export interface MonteCarloSettings {
  runs: number;
  seed: number;
  coverageProbability: number;
  intervalType: McIntervalType;
  convergenceTolerance?: NullableNumber;
  maxRuns?: NullableInteger;
}
/**
 * Explizites GUM-Messmodell Y = f(X1..Xn) (additiv, optional). Welle 1 (Vorbereitung): Datenmodell + Vertrag + passive UI. Die Engine fuehrt damit KEINE GUF-/Monte-Carlo-Berechnung aus; ein Projekt mit measurementModel bleibt rechnerisch TopDown, bis das GUM-Modul (Welle 2+) aktiv ist. equation ist ein rein beschreibender Ausdruck und wird NICHT geparst.
 *
 * This interface was referenced by `MessunsicherheitEngineAPICommonDefinitions`'s JSON-Schema
 * via the `definition` "measurementModel".
 */
export interface MeasurementModel {
  id: string;
  name: string;
  quantitySymbol: string;
  quantityName: string;
  outputUnit: string;
  equation: string;
  inputQuantities: InputQuantity[];
  correlations: Correlation[];
  monteCarloSettings?: MonteCarloSettings | null;
}
/**
 * This interface was referenced by `MessunsicherheitEngineAPICommonDefinitions`'s JSON-Schema
 * via the `definition` "uncertaintyProject".
 */
export interface UncertaintyProject {
  id?: string;
  name?: string;
  createdAt?: string;
  modifiedAt?: string;
  laboratory?: string;
  analyst?: string;
  method: MeasurementMethod;
  calculationProfileId: string;
  methodKind?: MethodKind;
  precisionData: PrecisionDataSet;
  biasData: BiasDataSet;
  additionalComponents?: AdditionalComponent[];
  measurementModel?: MeasurementModel | null;
  resultContext: ResultContext;
}
/**
 * This interface was referenced by `MessunsicherheitEngineAPICommonDefinitions`'s JSON-Schema
 * via the `definition` "domainWarning".
 */
export interface DomainWarning {
  code: string;
  severity: WarningSeverity;
  message: string;
}
/**
 * This interface was referenced by `MessunsicherheitEngineAPICommonDefinitions`'s JSON-Schema
 * via the `definition` "stringMap".
 */
export interface StringMap {}
/**
 * This interface was referenced by `MessunsicherheitEngineAPICommonDefinitions`'s JSON-Schema
 * via the `definition` "calculationTraceEntry".
 */
export interface CalculationTraceEntry {
  stepId: string;
  formulaId: string;
  formulaName?: string;
  sourceReference?: string;
  inputs?: StringMap;
  intermediateResults?: StringMap;
  output: string;
  unit?: string;
  rounding?: string;
  conditions?: string[];
  warnings?: DomainWarning[];
}
/**
 * This interface was referenced by `MessunsicherheitEngineAPICommonDefinitions`'s JSON-Schema
 * via the `definition` "uncertaintyResult".
 */
export interface UncertaintyResult {
  calculationProfileId: string;
  methodKind?: MethodKind;
  precisionStandardUncertainty: number;
  biasStandardUncertainty: number;
  biasResidualStandardUncertainty: number;
  combinedStandardUncertainty: number;
  expandedUncertainty: number;
  residualCombinedStandardUncertainty?: NullableNumber;
  residualExpandedUncertainty?: NullableNumber;
  reportedStandardUncertainty: number;
  reportedExpandedUncertainty: number;
  absoluteUncertainty: number;
  relativeUncertaintyPercent?: NullableNumber;
  selectedPresentation: UncertaintyPresentation;
  reportedValue: number;
  correctedResult?: NullableNumber;
  coverageFactor: number;
  unit: string;
  rounding: string;
  warnings: DomainWarning[];
  trace: CalculationTraceEntry[];
}
/**
 * This interface was referenced by `MessunsicherheitEngineAPICommonDefinitions`'s JSON-Schema
 * via the `definition` "profileHeader".
 */
export interface ProfileHeader {
  id: string;
  displayName: string;
  basis: string;
}
/**
 * This interface was referenced by `MessunsicherheitEngineAPICommonDefinitions`'s JSON-Schema
 * via the `definition` "uncertaintyContribution".
 */
export interface UncertaintyContribution {
  id: string;
  label: string;
  category: string;
  standardUncertainty: number;
  varianceContribution: number;
  relativeContributionPercent: number;
}
/**
 * This interface was referenced by `MessunsicherheitEngineAPICommonDefinitions`'s JSON-Schema
 * via the `definition` "exportMethodMetadata".
 */
export interface ExportMethodMetadata {
  projectName: string;
  laboratory: string;
  analyst: string;
  methodName: string;
  parameter: string;
  matrix: string;
  unit: string;
  profileId: string;
  profileDisplayName: string;
  profileBasis: string;
  methodKind?: MethodKind;
}
/**
 * This interface was referenced by `MessunsicherheitEngineAPICommonDefinitions`'s JSON-Schema
 * via the `definition` "exportValidationSummary".
 */
export interface ExportValidationSummary {
  status: string;
  totalCount: number;
  passedCount: number;
  failedCount: number;
  invalidCount: number;
}
/**
 * This interface was referenced by `MessunsicherheitEngineAPICommonDefinitions`'s JSON-Schema
 * via the `definition` "exportMetadata".
 */
export interface ExportMetadata {
  budgetData: UncertaintyContribution[];
  method: ExportMethodMetadata;
  validationSummary: ExportValidationSummary | null;
}
/**
 * This interface was referenced by `MessunsicherheitEngineAPICommonDefinitions`'s JSON-Schema
 * via the `definition` "reportPreviewRow".
 */
export interface ReportPreviewRow {
  label: string;
  value: string;
  unit: string | null;
}
/**
 * This interface was referenced by `MessunsicherheitEngineAPICommonDefinitions`'s JSON-Schema
 * via the `definition` "reportPreviewSection".
 */
export interface ReportPreviewSection {
  id: string;
  title: string;
  kind: string;
  rows: ReportPreviewRow[];
  text: string | null;
}
/**
 * This interface was referenced by `MessunsicherheitEngineAPICommonDefinitions`'s JSON-Schema
 * via the `definition` "variableExplanation".
 */
export interface VariableExplanation {
  name?: string;
  symbol?: string;
  meaning?: string;
  unitRole?: string;
  direction?: string;
}
/**
 * This interface was referenced by `MessunsicherheitEngineAPICommonDefinitions`'s JSON-Schema
 * via the `definition` "explanationValue".
 */
export interface ExplanationValue {
  name?: string;
  value?: string;
}
/**
 * This interface was referenced by `MessunsicherheitEngineAPICommonDefinitions`'s JSON-Schema
 * via the `definition` "calculationExplanationItem".
 */
export interface CalculationExplanationItem {
  resultName: string;
  formulaId: string;
  formulaVersion?: string;
  formulaName?: string;
  mathematicalNotation?: string;
  variables?: VariableExplanation[];
  insertedValues?: ExplanationValue[];
  intermediateResults?: ExplanationValue[];
  finalResult: string;
  unit?: string;
  rounding?: string;
  sourceReference?: string;
  plausibilityWarnings?: DomainWarning[];
}
/**
 * This interface was referenced by `MessunsicherheitEngineAPICommonDefinitions`'s JSON-Schema
 * via the `definition` "calculationExplanationDocument".
 */
export interface CalculationExplanationDocument {
  title: string;
  calculationProfileId: string;
  items: CalculationExplanationItem[];
}
/**
 * This interface was referenced by `MessunsicherheitEngineAPICommonDefinitions`'s JSON-Schema
 * via the `definition` "metricComparison".
 */
export interface MetricComparison {
  name?: string;
  expected?: number;
  actual?: number;
  actualText?: string;
  tolerance?: number;
  difference?: number;
  unit?: string;
  sourceReference?: string;
  passed?: boolean;
}
/**
 * This interface was referenced by `MessunsicherheitEngineAPICommonDefinitions`'s JSON-Schema
 * via the `definition` "validationRunResult".
 */
export interface ValidationRunResult {
  caseId: string;
  caseName?: string;
  sourceReference?: string;
  status: ValidationStatus;
  passed: boolean;
  invalidReason?: string;
  metrics?: MetricComparison[];
  finalResults?: MetricComparison[];
  intermediateResults?: MetricComparison[];
  missingWarningCodes?: string[];
}
/**
 * This interface was referenced by `MessunsicherheitEngineAPICommonDefinitions`'s JSON-Schema
 * via the `definition` "validationReport".
 */
export interface ValidationReport {
  reportId: string;
  generatedAt: string;
  suiteId?: string;
  suiteName?: string;
  sourceReference?: string;
  status: ValidationStatus;
  passed: boolean;
  schemaErrors?: string[];
  results: ValidationRunResult[];
}
/**
 * This interface was referenced by `MessunsicherheitEngineAPICommonDefinitions`'s JSON-Schema
 * via the `definition` "referenceValidationReportLite".
 */
export interface ReferenceValidationReportLite {
  status: string;
  passed: boolean;
  suiteCount: number;
  caseCount: number;
}
/**
 * This interface was referenced by `MessunsicherheitEngineAPICommonDefinitions`'s JSON-Schema
 * via the `definition` "referenceMetricComparisonDetails".
 */
export interface ReferenceMetricComparisonDetails {
  metricName: string;
  expected: number;
  actual: number;
  tolerance: number;
  difference: number;
  passed: boolean;
}
/**
 * This interface was referenced by `MessunsicherheitEngineAPICommonDefinitions`'s JSON-Schema
 * via the `definition` "referenceValidationCaseDetails".
 */
export interface ReferenceValidationCaseDetails {
  caseId: string;
  caseName: string;
  status: ValidationStatus;
  metricComparisons: ReferenceMetricComparisonDetails[];
  expectedWarningCodes: string[];
  actualWarningCodes: string[];
  invalidReason: string;
}
/**
 * This interface was referenced by `MessunsicherheitEngineAPICommonDefinitions`'s JSON-Schema
 * via the `definition` "referenceValidationSuiteDetails".
 */
export interface ReferenceValidationSuiteDetails {
  suiteId: string;
  suiteName: string;
  dataStatus: "dummy" | "reference" | "hand-calculated";
  status: ValidationStatus;
  cases: ReferenceValidationCaseDetails[];
  schemaErrors: string[];
}
/**
 * Schluessel/Wert-Karte mit String-Werten (additiv). Wird fuer feldbezogene Hilfetexte und Warncode-Bedeutungen verwendet.
 *
 * This interface was referenced by `MessunsicherheitEngineAPICommonDefinitions`'s JSON-Schema
 * via the `definition` "stringStringMap".
 */
export interface StringStringMap {
  [k: string]: string;
}
/**
 * This interface was referenced by `MessunsicherheitEngineAPICommonDefinitions`'s JSON-Schema
 * via the `definition` "profileFieldDescriptor".
 */
export interface ProfileFieldDescriptor {
  key: string;
  label: string;
  description: string;
  unitRole?: string;
}
/**
 * This interface was referenced by `MessunsicherheitEngineAPICommonDefinitions`'s JSON-Schema
 * via the `definition` "profileFormulaParameter".
 */
export interface ProfileFormulaParameter {
  name: string;
  symbol: string;
  unitRole: string;
  description: string;
}
/**
 * Rein beschreibende Formel-Metadaten aus dem Profil. Enthaelt KEINE auswertbare Logik; das Frontend darf den Ausdruck nicht parsen.
 *
 * This interface was referenced by `MessunsicherheitEngineAPICommonDefinitions`'s JSON-Schema
 * via the `definition` "profileFormulaMetadata".
 */
export interface ProfileFormulaMetadata {
  id: string;
  version: string;
  name: string;
  expression: string;
  description: string;
  inputs: ProfileFormulaParameter[];
  intermediates: ProfileFormulaParameter[];
  outputs: ProfileFormulaParameter[];
  source: string;
  conditions: string[];
  rounding: string;
}
/**
 * Rein beschreibende Profil-Metadaten (Endpunkt profiles:describe), abgeleitet aus den vorhandenen Profil-/Formelquellen. Keine Berechnung, keine Formelinterpretation. Additiv; die Engine bleibt alleinige Quelle. Die GUM-Felder (supportedMethodKinds ... measurementModelFieldDescriptions) sind statische Vorbereitungs-Metadaten (Welle 1) und beschreiben, was das Datenmodell erfassen kann — sie loesen KEINE GUF-/Monte-Carlo-Berechnung aus.
 *
 * This interface was referenced by `MessunsicherheitEngineAPICommonDefinitions`'s JSON-Schema
 * via the `definition` "describeProfileResponse".
 */
export interface DescribeProfileResponse {
  profileId: string;
  profileName: string;
  version: string;
  methodKind: MethodKind;
  supportedPrecisionModes: PrecisionDataMode[];
  supportedBiasModes: BiasDataMode[];
  supportedCorrectionModes: BiasCorrectionMode[];
  requiredInputs: ProfileFieldDescriptor[];
  optionalInputs: ProfileFieldDescriptor[];
  fieldDescriptions: StringStringMap;
  warningCodeDescriptions: StringStringMap;
  formulaMetadata: ProfileFormulaMetadata[];
  /**
   * Methodenarten, die das Datenmodell/die UI erfassen kann (GUM-Welle 1: Auswahl/Erfassung, keine Berechnung ausser TopDown).
   */
  supportedMethodKinds: MethodKind[];
  /**
   * Verteilungskatalog, den das Messmodell erfassen kann (rein deklarativ; in Welle 1 wird daraus nicht gerechnet).
   */
  supportedDistributions: string[];
  supportsMeasurementModel: boolean;
  supportsCorrelations: boolean;
  supportsMonteCarlo: boolean;
  defaultMonteCarloSettings: MonteCarloSettings;
  distributionDescriptions: StringStringMap;
  measurementModelFieldDescriptions: StringStringMap;
}
/**
 * This interface was referenced by `MessunsicherheitEngineAPICommonDefinitions`'s JSON-Schema
 * via the `definition` "calculateResponse".
 */
export interface CalculateResponse {
  result: UncertaintyResult;
  profile: ProfileHeader;
  warnings: DomainWarning[];
  contributions: UncertaintyContribution[];
}
/**
 * This interface was referenced by `MessunsicherheitEngineAPICommonDefinitions`'s JSON-Schema
 * via the `definition` "explainResponse".
 */
export interface ExplainResponse {
  explanation: CalculationExplanationDocument;
  profile: ProfileHeader;
}
/**
 * This interface was referenced by `MessunsicherheitEngineAPICommonDefinitions`'s JSON-Schema
 * via the `definition` "validateResponse".
 */
export interface ValidateResponse {
  report: ValidationReport | null;
  referenceReport: ReferenceValidationReportLite | null;
  referenceSuites: ReferenceValidationSuiteDetails[];
}
/**
 * This interface was referenced by `MessunsicherheitEngineAPICommonDefinitions`'s JSON-Schema
 * via the `definition` "exportReportResponse".
 */
export interface ExportReportResponse {
  path: string;
  format: string;
  bytes: number;
  metadata?: ExportMetadata;
}
/**
 * This interface was referenced by `MessunsicherheitEngineAPICommonDefinitions`'s JSON-Schema
 * via the `definition` "renderReportResponse".
 */
export interface RenderReportResponse {
  format: string;
  variant: ReportVariant;
  contentType: string;
  contentEncoding: "utf-8" | "base64";
  content: string;
  bytes: number;
  sections: ReportPreviewSection[];
  metadata: ExportMetadata | null;
}
/**
 * This interface was referenced by `MessunsicherheitEngineAPICommonDefinitions`'s JSON-Schema
 * via the `definition` "loadResponse".
 */
export interface LoadResponse {
  project: UncertaintyProject;
  path: string;
  uiMetadata?: UiMetadata;
}
/**
 * This interface was referenced by `MessunsicherheitEngineAPICommonDefinitions`'s JSON-Schema
 * via the `definition` "saveResponse".
 */
export interface SaveResponse {
  path: string;
  bytes: number;
}
/**
 * Konzentrations-/Messbereich fuer die u(c)-Kurve (additiv). Die Stuetzstellen werden zwischen min und max (inklusive) gleichmaessig verteilt; points ist die Anzahl der Stuetzstellen.
 *
 * This interface was referenced by `MessunsicherheitEngineAPICommonDefinitions`'s JSON-Schema
 * via the `definition` "evaluateCurveRange".
 */
export interface EvaluateCurveRange {
  min: number;
  max: number;
  points: number;
}
/**
 * Eine Stuetzstelle der u(c)-Kurve. Alle Werte stammen aus der Top-down-Auswertung der Engine an der Stuetzstelle x (= measuredValue). Keine GUM-/Monte-Carlo-Auswertung.
 *
 * This interface was referenced by `MessunsicherheitEngineAPICommonDefinitions`'s JSON-Schema
 * via the `definition` "uncertaintyCurvePoint".
 */
export interface UncertaintyCurvePoint {
  x: number;
  combinedStandardUncertainty: number;
  expandedUncertainty: number;
  relativeUncertaintyPercent: NullableNumber;
}
/**
 * Fachlich bestimmter Umschaltpunkt (Crossover) der Darstellung absolut/relativ, abgeleitet aus dem konfigurierten switchConcentration des aktiven Konzentrationsbereichs. Wird nur geliefert, wenn fachlich eindeutig bestimmbar.
 *
 * This interface was referenced by `MessunsicherheitEngineAPICommonDefinitions`'s JSON-Schema
 * via the `definition` "uncertaintyCurveCrossover".
 */
export interface UncertaintyCurveCrossover {
  x: number;
  absoluteValue: number;
  relativeValue: number;
}
/**
 * Funktionsansatz der u(c)-Kurve, von der Engine aus den berechneten Stuetzstellen abgeleitet. Dient der Anzeige von absoluter und relativer Messunsicherheitsfunktion; die UI berechnet keine Kurvenlogik nach.
 *
 * This interface was referenced by `MessunsicherheitEngineAPICommonDefinitions`'s JSON-Schema
 * via the `definition` "uncertaintyCurveFunctionSummary".
 */
export interface UncertaintyCurveFunctionSummary {
  absoluteExpression: string;
  relativeExpression: string;
  absoluteConstantAcrossRange: boolean;
  absoluteConstant: NullableNumber;
  relativeNumeratorPercent: NullableNumber;
}
/**
 * Antwort von uncertainty:evaluate-curve. Reine Top-down-Auswertung ueber Stuetzstellen; die Engine berechnet, die UI visualisiert nur. crossoverPoint ist additiv/optional und fehlt, wenn kein fachlich eindeutiger Crossover bestimmbar ist (transparent via warnings).
 *
 * This interface was referenced by `MessunsicherheitEngineAPICommonDefinitions`'s JSON-Schema
 * via the `definition` "evaluateCurveResponse".
 */
export interface EvaluateCurveResponse {
  profileId: string;
  profileVersion: string;
  unit: string;
  points: UncertaintyCurvePoint[];
  crossoverPoint?: UncertaintyCurveCrossover;
  functionSummary?: UncertaintyCurveFunctionSummary;
  warnings: DomainWarning[];
}
/**
 * Ergebnisgroesse Y der GUF-Auswertung (Schaetzwert am Evaluierungspunkt).
 *
 * This interface was referenced by `MessunsicherheitEngineAPICommonDefinitions`'s JSON-Schema
 * via the `definition` "gumMeasurand".
 */
export interface GumMeasurand {
  symbol: string;
  name: string;
  unit: string;
  value: number;
}
/**
 * Numerischer Sensitivitaetskoeffizient c_i = ∂f/∂x_i (zentrale Differenz) samt benutztem Evaluierungspunkt x_i (Audit-Trace).
 *
 * This interface was referenced by `MessunsicherheitEngineAPICommonDefinitions`'s JSON-Schema
 * via the `definition` "gumSensitivityCoefficient".
 */
export interface GumSensitivityCoefficient {
  symbol: string;
  name: string;
  sensitivityCoefficient: number;
  evaluationPoint: number;
}
/**
 * Eine Zeile des Unsicherheitsbudgets (GUF, Welle 2). varianceSharePercent ist der prozentuale Varianzanteil; ueber alle Zeilen summieren sich die Anteile zu 100 % (u_c > 0).
 *
 * This interface was referenced by `MessunsicherheitEngineAPICommonDefinitions`'s JSON-Schema
 * via the `definition` "gumBudgetEntry".
 */
export interface GumBudgetEntry {
  symbol: string;
  name: string;
  standardUncertainty: number;
  sensitivityCoefficient: number;
  contribution: number;
  varianceContribution: number;
  varianceSharePercent: number;
}
/**
 * Antwort von gum:evaluate (Welle 2): erste echte GUF-Berechnung (JCGM 100, lineare Unsicherheitsfortpflanzung). methodKind ist immer GumGuf. effectiveDegreesOfFreedom ist additiv/optional und fehlt, wenn ueber Welch-Satterthwaite nicht bestimmbar. KEIN Monte-Carlo, KEINE Korrelations-/Hybrid-Rechnung; die Top-down-Berechnung bleibt unveraendert.
 *
 * This interface was referenced by `MessunsicherheitEngineAPICommonDefinitions`'s JSON-Schema
 * via the `definition` "gumEvaluationResponse".
 */
export interface GumEvaluationResponse {
  methodKind: "GumGuf";
  measurand: GumMeasurand;
  standardUncertainty: number;
  expandedUncertainty: number;
  coverageFactor: number;
  effectiveDegreesOfFreedom?: NullableNumber;
  equation: string;
  sensitivityCoefficients: GumSensitivityCoefficient[];
  uncertaintyBudget: GumBudgetEntry[];
  warnings: DomainWarning[];
}
/**
 * Ein Histogramm-Balken [lowerBound, upperBound) der Monte-Carlo-Ausgabeverteilung. Vollstaendig serverseitig erzeugt; keine UI-Aggregation.
 *
 * This interface was referenced by `MessunsicherheitEngineAPICommonDefinitions`'s JSON-Schema
 * via the `definition` "monteCarloHistogramBin".
 */
export interface MonteCarloHistogramBin {
  lowerBound: number;
  upperBound: number;
  frequency: number;
}
/**
 * 95-%-Ueberdeckungsintervall (probabilistisch symmetrisch: Quantile 2,5 % / 97,5 %).
 *
 * This interface was referenced by `MessunsicherheitEngineAPICommonDefinitions`'s JSON-Schema
 * via the `definition` "monteCarloCoverageInterval".
 */
export interface MonteCarloCoverageInterval {
  lower: number;
  upper: number;
}
/**
 * Antwort von montecarlo:run (Welle 3, JCGM 101): Verteilungspropagation durch das Messmodell. methodKind ist immer GumMonteCarlo. expandedUncertainty = halbe Breite des 95-%-Intervalls. Das Histogramm wird vollstaendig von der Engine geliefert (Default 50 Bins). Feste Stichprobenzahl, keine adaptive Konvergenz, keine Async-Jobs; Top-down- und GUF-Berechnung bleiben unveraendert.
 *
 * This interface was referenced by `MessunsicherheitEngineAPICommonDefinitions`'s JSON-Schema
 * via the `definition` "monteCarloRunResponse".
 */
export interface MonteCarloRunResponse {
  methodKind: "GumMonteCarlo";
  measurand: GumMeasurand;
  mean: number;
  standardUncertainty: number;
  expandedUncertainty: number;
  coverageInterval95: MonteCarloCoverageInterval;
  quantile2_5: number;
  quantile97_5: number;
  sampleCount: number;
  seed: number;
  equation: string;
  histogram: MonteCarloHistogramBin[];
  warnings: DomainWarning[];
}
