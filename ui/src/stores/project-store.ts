/**
 * Der EINE In-Memory-Projektentwurf (Zustand).
 *
 * Einziger Schreibpfad fuer Projektdaten (docs/15, Abschnitt 2/4.2). Die
 * Eingabe-Features (project/precision/bias) schreiben hier; `calculation` liest
 * nur. Phase 2.1: kein Projekt vorbelegt (`project = null`) — es gibt KEINE
 * erfundenen oder mock-berechneten Daten.
 */
import { create } from "zustand";
import type { UncertaintyProject } from "@/schemas";
import { useCalculationStore } from "@/stores/calculation-store";
import { useSessionStore } from "@/stores/session-store";

/** Datenherkunft (docs/17 §4.5): synthetisch = Demo-/Beispielwerte. */
export type DataProvenance = "synthetic" | "real";

export interface ProjectUiMetadata {
  description: string;
  remarks: string;
  /** Optional; fehlt bei realen Projekten (Default „real"). */
  dataProvenance?: DataProvenance;
}

const emptyUiMetadata: ProjectUiMetadata = {
  description: "",
  remarks: "",
};

interface ProjectState {
  project: UncertaintyProject | null;
  uiMetadata: ProjectUiMetadata;
  path: string | null;
  isDirty: boolean;
  /** Neuen lokalen Projektentwurf beginnen. Markiert als geaendert. */
  createProject: (project: UncertaintyProject, uiMetadata?: Partial<ProjectUiMetadata>) => void;
  /** Komplett ersetzen (z. B. nach projects:load). Markiert als sauber. */
  setProject: (
    project: UncertaintyProject,
    path?: string | null,
    uiMetadata?: ProjectUiMetadata | null,
  ) => void;
  /** Teil-Update des Entwurfs; markiert als geaendert. */
  patchProject: (patch: Partial<UncertaintyProject>) => void;
  /** UI-only Stammdaten, die aktuell nicht im Engine-Vertrag existieren. */
  patchUiMetadata: (patch: Partial<ProjectUiMetadata>) => void;
  setPath: (path: string | null) => void;
  markSaved: (path?: string | null) => void;
  clear: () => void;
}

export const useProjectStore = create<ProjectState>((set) => ({
  project: null,
  uiMetadata: emptyUiMetadata,
  path: null,
  isDirty: false,
  createProject: (project, uiMetadata = {}) => {
    set({
      project,
      uiMetadata: { ...emptyUiMetadata, ...uiMetadata },
      path: null,
      isDirty: true,
    });
    useCalculationStore.getState().clear();
    // Projektwechsel: Sitzungs-Status (Validierung/Export) gilt pro Projekt.
    useSessionStore.getState().reset();
  },
  setProject: (project, path = null, uiMetadata = null) => {
    set({ project, uiMetadata: uiMetadata ?? emptyUiMetadata, path, isDirty: false });
    // Projektwechsel: Sitzungs-Status (Validierung/Export) gilt pro Projekt.
    useSessionStore.getState().reset();
  },
  patchProject: (patch) => {
    set((s) => (s.project ? { project: { ...s.project, ...patch }, isDirty: true } : s));
    useCalculationStore.getState().clear();
  },
  patchUiMetadata: (patch) => {
    set((s) => ({ uiMetadata: { ...s.uiMetadata, ...patch }, isDirty: true }));
    useCalculationStore.getState().clear();
  },
  setPath: (path) => set({ path }),
  markSaved: (path) => set((s) => ({ isDirty: false, path: path ?? s.path })),
  clear: () => {
    set({ project: null, uiMetadata: emptyUiMetadata, path: null, isDirty: false });
    // Kein Projekt mehr → Sitzungs-Status (Validierung/Export) zuruecksetzen.
    useSessionStore.getState().reset();
  },
}));
