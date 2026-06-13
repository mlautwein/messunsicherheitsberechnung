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
import { useSessionStore } from "@/stores/session-store";
import type { ValidateResponse, ValidationStatus } from "@/schemas";

function validationStatus(response: ValidateResponse): ValidationStatus | null {
  const statuses = [response.report?.status, response.referenceReport?.status].filter(
    Boolean,
  ) as ValidationStatus[];
  if (statuses.includes("Invalid")) return "Invalid";
  if (statuses.includes("Failed")) return "Failed";
  return statuses.length > 0 ? "Passed" : null;
}

export function useRunValidation() {
  const project = useProjectStore((s) => s.project);
  return useMutation({
    mutationFn: (referenceDir: string | null) => {
      if (!project) return Promise.reject(new Error("Kein Projekt geladen."));
      return validate(project, referenceDir);
    },
    // Sitzungssignal für die Projekt-Checkliste (docs/17 §3.1).
    onSuccess: (response) => useSessionStore.getState().markValidationRan(validationStatus(response)),
  });
}
