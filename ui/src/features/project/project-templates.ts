import type {
  BiasCorrectionMode,
  BiasDataMode,
  PrecisionDataMode,
  UncertaintyProject,
} from "@/schemas";
import type { ProjectUiMetadata } from "@/stores/project-store";

export type ProjectTemplateId =
  | "demo-synthetic"
  | "iso-11352-standard"
  | "nordtest-single-reference"
  | "multiple-reference"
  | "empty";

export const DEMO_TEMPLATE_ID: ProjectTemplateId = "demo-synthetic";

export interface ProjectTemplate {
  id: ProjectTemplateId;
  name: string;
  summary: string;
  precisionMode: PrecisionDataMode;
  biasMode: BiasDataMode;
  project: UncertaintyProject;
  uiMetadata: ProjectUiMetadata;
}

const profileId = "iso-11352-2025";

function projectBase({
  name,
  methodName,
  parameter,
  matrix,
  unit,
  precisionMode,
  biasMode,
  correctionMode = "NoCorrection",
}: {
  name: string;
  methodName: string;
  parameter: string;
  matrix: string;
  unit: string;
  precisionMode: PrecisionDataMode;
  biasMode: BiasDataMode;
  correctionMode?: BiasCorrectionMode;
}): UncertaintyProject {
  return {
    name,
    calculationProfileId: profileId,
    methodKind: "TopDown",
    analyst: "",
    method: {
      methodName,
      parameter,
      matrix,
      unit,
      uncertaintyMode: "Auto",
      concentrationRanges: [],
    },
    precisionData:
      precisionMode === "PooledGroups"
        ? { mode: precisionMode, groups: [], coversWholeAnalyticalProcess: true, unit }
        : precisionMode === "Ranges"
          ? { mode: precisionMode, ranges: [], coversWholeAnalyticalProcess: true, unit }
          : { mode: precisionMode, replicates: [], coversWholeAnalyticalProcess: true, unit },
    biasData:
      biasMode === "None"
        ? { mode: biasMode, correctionMode, references: [], unit }
        : { mode: biasMode, correctionMode, references: [], unit },
    additionalComponents: [],
    resultContext: {
      measuredValue: 0,
      unit,
      decimalPlaces: 4,
    },
  };
}

/**
 * Vollständiges synthetisches Demoprojekt (docs/17 §4.2, Teil C1).
 *
 * Alle Werte sind ERFUNDEN und dienen nur der Produktdemonstration; die
 * Berechnung läuft trotzdem echt über die Engine (keine Fake-Ergebnisse).
 * Bewusst 12 Replikate (unter der Profil-Mindestanzahl), damit die Engine
 * die Warnung `precision.too-few-values` erzeugt — ein gewollter Lernmoment
 * (docs/17 §4.3).
 */
function createDemoProject(): UncertaintyProject {
  const unit = "mg/L";
  return {
    name: "Demoprojekt (synthetisch) — Nitrat in Trinkwasser",
    calculationProfileId: profileId,
    methodKind: "TopDown",
    analyst: "Demo",
    method: {
      methodName: "Ionenchromatographie (Demo)",
      parameter: "Nitrat (NO3-)",
      matrix: "Trinkwasser",
      unit,
      uncertaintyMode: "Auto",
      // Arbeitsbereich deckt den Messwert ab — sonst meldet die Engine
      // zusätzlich range.no-concentration-range; die Demo soll genau EINE
      // gewollte Warnung zeigen (docs/17 §4.3).
      concentrationRanges: [
        {
          name: "Arbeitsbereich",
          lower: 0.5,
          upper: 50.0,
          unit,
          uncertaintyPresentation: "Relative",
        },
      ],
    },
    precisionData: {
      mode: "Replicates",
      replicates: [8.42, 8.39, 8.47, 8.35, 8.44, 8.31, 8.52, 8.4, 8.38, 8.46, 8.43, 8.36],
      coversWholeAnalyticalProcess: true,
      unit,
    },
    biasData: {
      mode: "SingleReference",
      correctionMode: "CorrectedResult",
      references: [
        {
          name: "CRM Trinkwasser (synthetisch)",
          observedValues: [8.21, 8.15, 8.19, 8.23, 8.12, 8.18],
          referenceValue: 8.0,
          referenceStandardUncertainty: 0.08,
          unit,
        },
      ],
      unit,
    },
    additionalComponents: [
      { name: "Volumenmessung Probenahme", standardUncertainty: 0.04, unit },
      { name: "Kalibrierstandard-Reinheit", standardUncertainty: 0.03, unit },
    ],
    resultContext: {
      measuredValue: 8.4,
      unit,
      decimalPlaces: 4,
    },
  };
}

export const PROJECT_TEMPLATES: ProjectTemplate[] = [
  {
    id: "demo-synthetic",
    name: "Demoprojekt (synthetisch)",
    summary: "Vollständig befülltes Beispiel: Präzision, Bias mit Korrektur, Zusatzkomponenten.",
    precisionMode: "Replicates",
    biasMode: "SingleReference",
    project: createDemoProject(),
    uiMetadata: {
      description:
        "Synthetisches Demoprojekt. Alle Werte sind erfunden und dienen nur der Produktdemonstration.",
      remarks: "",
      dataProvenance: "synthetic",
    },
  },
  {
    id: "iso-11352-standard",
    name: "ISO 11352 Standard",
    summary: "Replikate, keine Biasdaten, Profil iso-11352-2025.",
    precisionMode: "Replicates",
    biasMode: "None",
    project: projectBase({
      name: "ISO 11352 Standardprojekt",
      methodName: "ISO-11352-Verfahren",
      parameter: "Analyt",
      matrix: "Matrix",
      unit: "mg/L",
      precisionMode: "Replicates",
      biasMode: "None",
    }),
    uiMetadata: {
      description: "Standardentwurf für ISO 11352.",
      remarks: "",
    },
  },
  {
    id: "nordtest-single-reference",
    name: "Nordtest Single Reference",
    summary: "Replikate und eine Referenzmessung.",
    precisionMode: "Replicates",
    biasMode: "SingleReference",
    project: projectBase({
      name: "Nordtest Single Reference Projekt",
      methodName: "Nordtest TR 537",
      parameter: "Analyt",
      matrix: "Wasser",
      unit: "mg/L",
      precisionMode: "Replicates",
      biasMode: "SingleReference",
    }),
    uiMetadata: {
      description: "Projektentwurf für eine einzelne Referenz.",
      remarks: "",
    },
  },
  {
    id: "multiple-reference",
    name: "Multiple Reference",
    summary: "Replikate und mehrere Referenzniveaus.",
    precisionMode: "Replicates",
    biasMode: "MultipleReferences",
    project: projectBase({
      name: "Multiple Reference Projekt",
      methodName: "Mehrfachreferenz-Verfahren",
      parameter: "Analyt",
      matrix: "Matrix",
      unit: "mg/L",
      precisionMode: "Replicates",
      biasMode: "MultipleReferences",
    }),
    uiMetadata: {
      description: "Projektentwurf für mehrere Referenzen.",
      remarks: "",
    },
  },
  {
    id: "empty",
    name: "Leeres Projekt",
    summary: "Nur die Engine-Pflichtstruktur, ohne fachliche Werte.",
    precisionMode: "Replicates",
    biasMode: "None",
    project: projectBase({
      name: "",
      methodName: "",
      parameter: "",
      matrix: "",
      unit: "",
      precisionMode: "Replicates",
      biasMode: "None",
    }),
    uiMetadata: {
      description: "",
      remarks: "",
    },
  },
];

export function getProjectTemplate(id: ProjectTemplateId): ProjectTemplate {
  return PROJECT_TEMPLATES.find((template) => template.id === id) ?? PROJECT_TEMPLATES[0];
}

export function createProjectFromTemplate(id: ProjectTemplateId): {
  project: UncertaintyProject;
  uiMetadata: ProjectUiMetadata;
} {
  const template = getProjectTemplate(id);
  return {
    project: structuredClone(template.project),
    uiMetadata: structuredClone(template.uiMetadata),
  };
}
