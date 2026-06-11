/**
 * Berechnung gegen die echte Engine (POST /v1/calculate).
 * Das Ergebnis (reine Engine-Antwort) wird im calculation-store abgelegt.
 * Es wird im Frontend NICHTS gerechnet.
 */
import { useMutation } from "@tanstack/react-query";
import type { UncertaintyProject } from "@/schemas";
import { calculate } from "@/api";
import { useCalculationStore } from "@/stores/calculation-store";

export function useCalculate() {
  const setResult = useCalculationStore((s) => s.setResult);
  return useMutation({
    mutationFn: (project: UncertaintyProject) => calculate(project),
    onSuccess: (res) => setResult(res),
  });
}
