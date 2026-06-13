/**
 * Projekt-IO gegen die echte Engine (TanStack Query Mutations).
 * load → schreibt project-store; save → markiert sauber.
 */
import { useMutation } from "@tanstack/react-query";
import type { UncertaintyProject } from "@/schemas";
import { EngineError, loadProject, saveProject } from "@/api";
import { useProjectStore } from "@/stores/project-store";
import { useCalculationStore } from "@/stores/calculation-store";
import { useRecentProjectsStore } from "@/stores/mru-store";

export function useLoadProject() {
  const setProject = useProjectStore((s) => s.setProject);
  const clearResult = useCalculationStore((s) => s.clear);
  const upsertProject = useRecentProjectsStore((s) => s.upsertProject);
  const markMissing = useRecentProjectsStore((s) => s.markMissing);
  return useMutation({
    mutationFn: (path: string) => loadProject(path),
    onSuccess: (res) => {
      // uiMetadata (Beschreibung/Bemerkungen/Datenherkunft) aus der Datei
      // wiederherstellen; aeltere Dateien ohne das Feld -> leere Stammdaten.
      const provenance = res.uiMetadata?.dataProvenance;
      const uiMetadata = res.uiMetadata
        ? {
            description: res.uiMetadata.description ?? "",
            remarks: res.uiMetadata.remarks ?? "",
            dataProvenance:
              provenance === "synthetic" || provenance === "real" ? provenance : undefined,
          }
        : null;
      setProject(res.project, res.path, uiMetadata);
      // Neues Projekt geladen → altes Ergebnis ist nicht mehr gueltig.
      clearResult();
      upsertProject(res.path, res.project, "opened");
    },
    onError: (error, path) => {
      if (isMissingProjectError(error)) {
        markMissing(path);
      }
    },
  });
}

export function useSaveProject() {
  const markSaved = useProjectStore((s) => s.markSaved);
  const upsertProject = useRecentProjectsStore((s) => s.upsertProject);
  return useMutation({
    mutationFn: ({ project, path }: { project: UncertaintyProject; path: string }) =>
      // uiMetadata zum Zeitpunkt des Speicherns aus dem Store lesen und mitschreiben.
      saveProject(project, path, useProjectStore.getState().uiMetadata),
    onSuccess: (res, variables) => {
      markSaved(res.path);
      upsertProject(res.path, variables.project, "saved");
    },
  });
}

function isMissingProjectError(error: unknown): boolean {
  return (
    error instanceof EngineError &&
    (error.code === "project.not_found" || (error.code === "profile.unknown" && error.endpoint === "load"))
  );
}
