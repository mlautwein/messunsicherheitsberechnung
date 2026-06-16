/**
 * Typisierte Endpunkt-Funktionen ueber dem Low-Level-Client.
 * Eine Funktion je Engine-Methode, Rueckgabetypen aus dem Vertrag.
 * KEINE Fachlogik — nur Request-Aufbau und Typisierung.
 */
import type {
  DescribeProfileResponse,
  CalculateResponse,
  EvaluateCurveRange,
  EvaluateCurveResponse,
  GumEvaluationResponse,
  MonteCarloRunResponse,
  ExplainResponse,
  ValidateResponse,
  ExportReportResponse,
  RenderReportResponse,
  LoadResponse,
  SaveResponse,
  UncertaintyProject,
  UiMetadata,
  EngineInfo,
  ReportVariant,
} from "@/schemas";
import { request, type RequestOptions } from "./engine-client";

/** GET /health — nicht im Umschlag. */
export interface HealthInfo {
  status: string;
  uptimeMs: number;
}

/** GET /version — nicht im Umschlag. */
export interface VersionInfo {
  schemaVersion: string;
  engine: EngineInfo;
  api?: string;
}

export type ReportFormat = "json" | "pdf" | "csv";
export type { ReportVariant };

export function getHealth(opts?: RequestOptions): Promise<HealthInfo> {
  return request<HealthInfo>("health", undefined, opts);
}

export function getVersion(opts?: RequestOptions): Promise<VersionInfo> {
  return request<VersionInfo>("version", undefined, opts);
}

/**
 * profiles:describe — rein beschreibende Profil-Metadaten (additiv).
 * Ohne profileId beschreibt die Engine das Default-Profil. Liefert NUR
 * beschreibende Daten; es wird nichts berechnet und keine Formel geparst.
 */
export function describeProfile(
  profileId?: string,
  opts?: RequestOptions,
): Promise<DescribeProfileResponse> {
  // profileId ist additiv/optional; bei undefined bleibt der Body leer ({}).
  return request<DescribeProfileResponse>(
    "describe-profile",
    profileId ? { profileId } : {},
    opts,
  );
}

export function calculate(project: UncertaintyProject, opts?: RequestOptions): Promise<CalculateResponse> {
  return request<CalculateResponse>("calculate", { project }, opts);
}

/**
 * uncertainty:evaluate-curve — u(c)-Kurve ueber einen Konzentrations-/Messbereich.
 * Reine Top-down-Auswertung der Engine; die UI baut nur den Request und
 * visualisiert die Antwort. Es wird im Frontend NICHTS berechnet und kein
 * Crossover bestimmt.
 */
export function evaluateCurve(
  project: UncertaintyProject,
  range: EvaluateCurveRange,
  opts?: RequestOptions,
): Promise<EvaluateCurveResponse> {
  return request<EvaluateCurveResponse>("evaluate-curve", { project, range }, opts);
}

/**
 * gum:evaluate — GUM/GUF-Auswertung (lineare Unsicherheitsfortpflanzung, JCGM 100).
 * Das Messmodell entstammt dem Projekt (project.measurementModel). Die UI baut nur
 * den Request und visualisiert die Antwort; es wird im Frontend NICHTS gerechnet,
 * keine Sensitivitaet, keine Kombination, kein Parsen der Gleichung. Getrennt von
 * der Top-down-Berechnung (calculate), die unveraendert bleibt.
 */
export function evaluateGum(
  project: UncertaintyProject,
  opts?: RequestOptions,
): Promise<GumEvaluationResponse> {
  return request<GumEvaluationResponse>("evaluate-gum", { project }, opts);
}

/**
 * montecarlo:run — Monte-Carlo-Auswertung (Verteilungspropagation, JCGM 101).
 * Das Messmodell inkl. monteCarloSettings entstammt dem Projekt. Die Simulation
 * laeuft vollstaendig serverseitig; die UI baut nur den Request und visualisiert
 * die Antwort (inkl. fertigem Histogramm). Getrennt von TopDown und GUF.
 */
export function runMonteCarlo(
  project: UncertaintyProject,
  opts?: RequestOptions,
): Promise<MonteCarloRunResponse> {
  return request<MonteCarloRunResponse>("run-montecarlo", { project }, opts);
}

export function explain(
  project: UncertaintyProject,
  formulaIds?: string[] | null,
  opts?: RequestOptions,
): Promise<ExplainResponse> {
  return request<ExplainResponse>("explain", { project, formulaIds: formulaIds ?? null }, opts);
}

export function validate(
  project: UncertaintyProject,
  referenceDir?: string | null,
  opts?: RequestOptions,
): Promise<ValidateResponse> {
  return request<ValidateResponse>("validate", { project, referenceDir: referenceDir ?? null }, opts);
}

export function exportReport(
  project: UncertaintyProject,
  format: ReportFormat,
  path: string,
  opts?: RequestOptions,
): Promise<ExportReportResponse> {
  return request<ExportReportResponse>("export-report", { project, format, path }, opts);
}

export function renderReport(
  project: UncertaintyProject,
  format: ReportFormat,
  variant: ReportVariant,
  opts?: RequestOptions,
): Promise<RenderReportResponse> {
  return request<RenderReportResponse>("render-report", { project, format, variant }, opts);
}

export function loadProject(path: string, opts?: RequestOptions): Promise<LoadResponse> {
  return request<LoadResponse>("load", { path }, opts);
}

export function saveProject(
  project: UncertaintyProject,
  path: string,
  uiMetadata?: UiMetadata,
  opts?: RequestOptions,
): Promise<SaveResponse> {
  // uiMetadata ist additiv/optional; bei undefined bleibt der Vertrag unveraendert.
  return request<SaveResponse>("save", { project, path, uiMetadata }, opts);
}
