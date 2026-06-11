import type {
  BiasCorrectionMode,
  BiasDataMode,
  PrecisionDataMode,
  UncertaintyProject,
} from "@/schemas";
import type { ProjectUiMetadata } from "@/stores/project-store";

export type ProjectTemplateId =
  | "iso-11352-standard"
  | "nordtest-single-reference"
  | "multiple-reference"
  | "empty";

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

export const PROJECT_TEMPLATES: ProjectTemplate[] = [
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
      description: "Standardentwurf fuer ISO 11352.",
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
      description: "Projektentwurf fuer eine einzelne Referenz.",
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
      description: "Projektentwurf fuer mehrere Referenzen.",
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
