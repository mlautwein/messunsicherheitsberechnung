/**
 * Rechenweg/Explain gegen die echte Engine (POST /v1/calculate:explain).
 *
 * Inhaltsadressierte Query (projectHash): deterministische Engine-Antwort →
 * staleTime Infinity. Aktiv nur, wenn ein Projekt geladen UND bereits berechnet
 * wurde. Es wird im Frontend nichts gerechnet.
 */
import { useQuery } from "@tanstack/react-query";
import { explain, queryKeys } from "@/api";
import { projectHash } from "@/shared/lib/project-hash";
import { useProjectStore } from "@/stores/project-store";
import { useCalculationStore } from "@/stores/calculation-store";

export function useExplainCalculation() {
  const project = useProjectStore((s) => s.project);
  const hasResult = useCalculationStore((s) => s.result !== null);
  const hash = project ? projectHash(project) : "none";

  return useQuery({
    queryKey: queryKeys.explain(hash, null),
    queryFn: ({ signal }) => explain(project!, null, { signal }),
    enabled: Boolean(project) && hasResult,
    staleTime: Infinity,
  });
}
