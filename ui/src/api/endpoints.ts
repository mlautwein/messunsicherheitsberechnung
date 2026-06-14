/**
 * Typisierte Endpunkt-Funktionen ueber dem Low-Level-Client.
 * Eine Funktion je Engine-Methode, Rueckgabetypen aus dem Vertrag.
 * KEINE Fachlogik — nur Request-Aufbau und Typisierung.
 */
import type {
  DescribeProfileResponse,
  CalculateResponse,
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
