/**
 * Referenzvalidierung gegen die echte Engine (POST /v1/validate).
 *
 * Designregel: Es wird im Frontend NICHTS validiert oder nachgerechnet. Die UI
 * sendet Projekt + optionales Referenzverzeichnis und zeigt die Engine-Antwort.
 * Fachlich nicht bestandene Validierung ist KEIN Transportfehler (HTTP 200,
 * report.status = Failed/Invalid) und wird normal angezeigt.
 */
import { useMutation } from "@tanstack/react-query";
import { validate } from "@/api";
import { useProjectStore } from "@/stores/project-store";

export function useRunValidation() {
  const project = useProjectStore((s) => s.project);
  return useMutation({
    mutationFn: (referenceDir: string | null) => {
      if (!project) return Promise.reject(new Error("Kein Projekt geladen."));
      return validate(project, referenceDir);
    },
  });
}
