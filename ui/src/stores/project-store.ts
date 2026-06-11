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

interface ProjectState {
  project: UncertaintyProject | null;
  path: string | null;
  isDirty: boolean;
  /** Komplett ersetzen (z. B. nach projects:load). Markiert als sauber. */
  setProject: (project: UncertaintyProject, path?: string | null) => void;
  /** Teil-Update des Entwurfs; markiert als geaendert. */
  patchProject: (patch: Partial<UncertaintyProject>) => void;
  setPath: (path: string | null) => void;
  markSaved: (path?: string | null) => void;
  clear: () => void;
}

export const useProjectStore = create<ProjectState>((set) => ({
  project: null,
  path: null,
  isDirty: false,
  setProject: (project, path = null) => set({ project, path, isDirty: false }),
  patchProject: (patch) => {
    set((s) => (s.project ? { project: { ...s.project, ...patch }, isDirty: true } : s));
    useCalculationStore.getState().clear();
  },
  setPath: (path) => set({ path }),
  markSaved: (path) => set((s) => ({ isDirty: false, path: path ?? s.path })),
  clear: () => set({ project: null, path: null, isDirty: false }),
}));
