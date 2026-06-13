/**
 * Projektstatus-System (docs/17 §3.1, Teil B1).
 *
 * REINE Zustandsableitung aus dem Projektobjekt und Sitzungs-Flags:
 *  - prüft nur Vorhandensein/Anzahl von Eingaben,
 *  - bewertet NIE fachliche Gültigkeit (Mindestanzahlen, Plausibilität sind
 *    Engine-Warnungen — docs/17 §10.4),
 *  - rechnet nichts.
 */
import type { UncertaintyProject, PrecisionDataSet, BiasDataSet } from "@/schemas";

export type ProjectStepId =
  | "stammdaten"
  | "praezision"
  | "bias"
  | "zusatzkomponenten"
  | "berechnung"
  | "validierung"
  | "export";

export type StepState = "complete" | "incomplete" | "optional-empty" | "not-required" | "stale";

export interface ProjectStepStatus {
  id: ProjectStepId;
  state: StepState;
  /** Anzeige-Zusatz (z. B. erfasste Anzahl). Reine Zählung, keine Bewertung. */
  count?: number;
}

export interface SessionSignals {
  hasResult: boolean;
  resultStale: boolean;
  validationRan: boolean;
  exportedThisSession: boolean;
}

export const PROJECT_STEP_ORDER: ProjectStepId[] = [
  "stammdaten",
  "praezision",
  "bias",
  "zusatzkomponenten",
  "berechnung",
  "validierung",
  "export",
];

/** Fehlende Pflichtfelder der Stammdaten (nur Leer-Prüfung). */
export function getMissingMasterDataFields(project: UncertaintyProject): string[] {
  return [
    [(project.name ?? "").trim(), "name"],
    [project.method.parameter.trim(), "parameter"],
    [project.method.matrix.trim(), "matrix"],
    [project.method.unit.trim(), "unit"],
    [project.method.methodName.trim(), "methodName"],
    [project.calculationProfileId.trim(), "profileId"],
  ]
    .filter(([value]) => value === "")
    .map(([, field]) => field);
}

export function countPrecisionEntries(data: PrecisionDataSet): number {
  if (data.mode === "PooledGroups") return (data.groups ?? []).length;
  if (data.mode === "Ranges") return (data.ranges ?? []).length;
  return (data.replicates ?? []).length;
}

export function countReferences(data: BiasDataSet): number {
  return (data.references ?? []).length;
}

export function getProjectStatus(
  project: UncertaintyProject | null,
  signals: SessionSignals,
): ProjectStepStatus[] {
  if (!project) {
    return PROJECT_STEP_ORDER.map((id) => ({ id, state: "incomplete" as const }));
  }

  const precisionCount = countPrecisionEntries(project.precisionData);
  const referenceCount = countReferences(project.biasData);
  const componentCount = (project.additionalComponents ?? []).length;
  const biasRequired = project.biasData.mode !== "None";

  const berechnung: StepState = signals.hasResult
    ? signals.resultStale
      ? "stale"
      : "complete"
    : "incomplete";

  return [
    {
      id: "stammdaten",
      state: getMissingMasterDataFields(project).length === 0 ? "complete" : "incomplete",
    },
    {
      id: "praezision",
      state: precisionCount > 0 ? "complete" : "incomplete",
      count: precisionCount,
    },
    {
      id: "bias",
      state: !biasRequired ? "not-required" : referenceCount > 0 ? "complete" : "incomplete",
      count: referenceCount,
    },
    {
      id: "zusatzkomponenten",
      state: componentCount > 0 ? "complete" : "optional-empty",
      count: componentCount,
    },
    { id: "berechnung", state: berechnung },
    {
      id: "validierung",
      state: signals.validationRan ? "complete" : "optional-empty",
    },
    {
      id: "export",
      state: signals.exportedThisSession ? "complete" : "incomplete",
    },
  ];
}

/**
 * Erster offener Schritt des Workflows (docs/17 §3.2). Optionale Schritte
 * (`optional-empty`, `not-required`) blockieren den Fluss nicht; ein
 * veraltetes Ergebnis (`stale`) zählt als offener Berechnungsschritt.
 */
export function getNextProjectStep(status: ProjectStepStatus[]): ProjectStepStatus | null {
  for (const step of status) {
    if (step.state === "incomplete" || step.state === "stale") return step;
  }
  return null;
}
