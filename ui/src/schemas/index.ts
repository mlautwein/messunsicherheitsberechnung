/**
 * Oeffentlicher Einstieg fuer alle Vertragstypen.
 *
 * Domain-Typen stammen aus der GENERIERTEN Datei (`generated/engine.types.ts`,
 * Quelle: schemas/engine-api/common.schema.json). Der generische Umschlag aus
 * `engine-envelope.ts`. Anwendungscode importiert NUR ueber diesen Pfad
 * (`@/schemas`), nie direkt aus `generated/`.
 */
export type {
  UncertaintyProject,
  UncertaintyResult,
  CalculationTraceEntry,
  DomainWarning,
  ProfileHeader,
  MeasurementMethod,
  PrecisionDataMode,
  PrecisionDataSet,
  PrecisionGroup,
  RangeObservation,
  BiasDataMode,
  BiasCorrectionMode,
  MethodKind,
  BiasDataSet,
  AdditionalComponent,
  ResultContext,
  ConcentrationRange,
  NumericRange,
  ReferenceMeasurement,
  CalculateResponse,
  ExplainResponse,
  ValidateResponse,
  ExportReportResponse,
  RenderReportResponse,
  LoadResponse,
  SaveResponse,
  UiMetadata,
  CalculationExplanationDocument,
  CalculationExplanationItem,
  ValidationReport,
  ValidationRunResult,
  ReferenceValidationReportLite,
  ReferenceValidationSuiteDetails,
  ReferenceValidationCaseDetails,
  ReferenceMetricComparisonDetails,
  MetricComparison,
  UncertaintyContribution,
  ExportMetadata,
  ExportMethodMetadata,
  ExportValidationSummary,
  ReportVariant,
  ReportPreviewSection,
  ReportPreviewRow,
  ValidationStatus,
} from "./generated/engine.types";

export type {
  EngineResponse,
  EngineSchemaVersion,
  EngineErrorCode,
  EngineErrorPayload,
  EngineInfo,
} from "./engine-envelope";
