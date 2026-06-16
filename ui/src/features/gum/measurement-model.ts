/**
 * GUM-Messmodell: Factory-/Helfer-Funktionen (GUM-Welle 1, rein passiv).
 *
 * Erzeugt und mutiert ausschliesslich das Datenmodell (Vertragstypen aus
 * `@/schemas`). Es wird NICHTS gerechnet: keine GUF-Kombination, keine
 * Sensitivitaeten, keine Monte-Carlo-Simulation, kein Parsen der Gleichung.
 * Die Engine bleibt rechnerisch Top-down (siehe docs/11-roadmap-gum-modul.md).
 */
import type {
  Correlation,
  InputQuantity,
  MeasurementModel,
  MethodKind,
  MonteCarloSettings,
} from "@/schemas";

/** Methodenarten, die die UI zur Auswahl anbietet (Reihenfolge = Anzeige). */
export const METHOD_KINDS: readonly MethodKind[] = [
  "TopDown",
  "GumGuf",
  "GumMonteCarlo",
  "Hybrid",
];

/** GUM-Methoden, die ein Messmodell erfassen (alles ausser TopDown). */
export function isGumMethod(kind: MethodKind | null | undefined): boolean {
  return kind != null && kind !== "TopDown";
}

/**
 * GUF-Methode, deren Auswertung aktiv ist (lineare Fortpflanzung, Welle 2).
 */
export function isGufMethod(kind: MethodKind | null | undefined): boolean {
  return kind === "GumGuf";
}

/**
 * Monte-Carlo-Methode, deren Auswertung aktiv ist (Verteilungspropagation,
 * Welle 3).
 */
export function isMonteCarloMethod(kind: MethodKind | null | undefined): boolean {
  return kind === "GumMonteCarlo";
}

/**
 * Noch passive GUM-Methode: Hybrid wird weiterhin nur erfasst, nicht berechnet —
 * der Vorbereitungs-Badge/Hinweis bleibt dafuer gueltig. (GumGuf und
 * GumMonteCarlo sind ab Welle 2/3 aktiv.)
 */
export function isPassiveGumMethod(kind: MethodKind | null | undefined): boolean {
  return kind === "Hybrid";
}

/** Methoden, die Monte-Carlo-Einstellungen sinnvoll erfassen. */
export function usesMonteCarlo(kind: MethodKind | null | undefined): boolean {
  return kind === "GumMonteCarlo" || kind === "Hybrid";
}

/**
 * Statischer Fallback-Katalog der Verteilungen (wenn profiles:describe nicht
 * verfuegbar ist). Die Engine-Metadaten (supportedDistributions) haben Vorrang.
 */
export const DISTRIBUTION_FALLBACK: readonly string[] = [
  "Normal",
  "Rectangular",
  "Triangular",
  "UShaped",
  "StudentT",
  "Empirical",
];

/**
 * Statischer Fallback fuer Monte-Carlo-Startwerte (JCGM 101). Nur Vorbelegung
 * im Editor; es wird damit keine Simulation ausgefuehrt. defaultMonteCarloSettings
 * aus profiles:describe hat Vorrang.
 */
export const MONTE_CARLO_FALLBACK: MonteCarloSettings = {
  runs: 1_000_000,
  seed: 12345,
  coverageProbability: 0.95,
  intervalType: "Shortest",
  convergenceTolerance: null,
  maxRuns: 10_000_000,
};

let idSequence = 0;

/** Kollisionsarme, sitzungslokale ID (kein Krypto-Zwang fuer Testumgebungen). */
export function generateId(prefix: string): string {
  idSequence += 1;
  const rand = Math.random().toString(36).slice(2, 8);
  return `${prefix}-${Date.now().toString(36)}-${idSequence}-${rand}`;
}

/** Leere Eingangsgroesse mit sinnvollen, neutralen Defaults. */
export function createInputQuantity(unit = ""): InputQuantity {
  return {
    id: generateId("x"),
    symbol: "",
    name: "",
    unit,
    estimate: 0,
    standardUncertainty: 0,
    uncertaintyType: "TypeB",
    distribution: "Normal",
    divisor: null,
    degreesOfFreedom: null,
    sensitivityCoefficient: null,
    source: "",
    description: "",
  };
}

/**
 * Leeres Messmodell. Default: unkorreliert (keine Korrelationen), keine
 * Monte-Carlo-Einstellungen. outputUnit wird aus dem Projekt uebernommen.
 */
export function createEmptyMeasurementModel(outputUnit = ""): MeasurementModel {
  return {
    id: generateId("mm"),
    name: "",
    quantitySymbol: "",
    quantityName: "",
    outputUnit,
    equation: "",
    inputQuantities: [],
    correlations: [],
    monteCarloSettings: null,
  };
}

/** Korrelation zwischen zwei Eingangsgroessen-IDs (coefficient in [-1, 1]). */
export function createCorrelation(
  leftInputId = "",
  rightInputId = "",
): Correlation {
  return { leftInputId, rightInputId, coefficient: 0 };
}

/** Coefficient hart auf das fachlich zulaessige Intervall [-1, +1] begrenzen. */
export function clampCorrelation(value: number): number {
  if (Number.isNaN(value)) return 0;
  return Math.min(1, Math.max(-1, value));
}
