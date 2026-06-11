/**
 * Projekt-IO gegen die echte Engine (TanStack Query Mutations).
 * load → schreibt project-store; save → markiert sauber.
 */
import { useMutation } from "@tanstack/react-query";
import type { UncertaintyProject } from "@/schemas";
import { loadProject, saveProject } from "@/api";
import { useProjectStore } from "@/stores/project-store";
import { useCalculationStore } from "@/stores/calculation-store";

export function useLoadProject() {
  const setProject = useProjectStore((s) => s.setProject);
  const clearResult = useCalculationStore((s) => s.clear);
  return useMutation({
    mutationFn: (path: string) => loadProject(path),
    onSuccess: (res) => {
      setProject(res.project, res.path);
      // Neues Projekt geladen → altes Ergebnis ist nicht mehr gueltig.
      clearResult();
    },
  });
}

export function useSaveProject() {
  const markSaved = useProjectStore((s) => s.markSaved);
  return useMutation({
    mutationFn: ({ project, path }: { project: UncertaintyProject; path: string }) =>
      saveProject(project, path),
    onSuccess: (res) => markSaved(res.path),
  });
}
