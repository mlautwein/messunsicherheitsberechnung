/**
 * Hook-Schicht über `project-status.ts`: sammelt die Sitzungssignale aus den
 * Stores und liefert Status + nächsten Schritt (docs/17 §3.1/3.2).
 */
import { useMemo } from "react";
import { useProjectStore } from "@/stores/project-store";
import { useCalculationStore } from "@/stores/calculation-store";
import { useSessionStore } from "@/stores/session-store";
import {
  getNextProjectStep,
  getProjectStatus,
  type ProjectStepStatus,
} from "./project-status";

export interface ProjectStatusView {
  steps: ProjectStepStatus[];
  nextStep: ProjectStepStatus | null;
  hasProject: boolean;
}

export function useProjectStatus(): ProjectStatusView {
  const project = useProjectStore((s) => s.project);
  const result = useCalculationStore((s) => s.result);
  const validationRan = useSessionStore((s) => s.validationRan);
  const exportedThisSession = useSessionStore((s) => s.exportedThisSession);

  return useMemo(() => {
    const steps = getProjectStatus(project, {
      hasResult: result !== null,
      // Eingabeänderungen leeren das Ergebnis im calculation-store sofort
      // (`clear()` in patchProject) — ein vorhandenes Ergebnis ist daher
      // immer aktuell. Die Datei-Dirty-Markierung (ungespeichert) ist KEIN
      // Veraltet-Signal; `stale` bleibt für künftige Quellen reserviert.
      resultStale: false,
      validationRan,
      exportedThisSession,
    });
    return {
      steps,
      nextStep: getNextProjectStep(steps),
      hasProject: project !== null,
    };
  }, [project, result, validationRan, exportedThisSession]);
}
