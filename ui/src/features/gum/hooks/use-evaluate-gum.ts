/**
 * GUM/GUF-Auswertung gegen die echte Engine (POST /v1/gum:evaluate).
 *
 * Das Ergebnis (reine Engine-Antwort) wird im gum-store abgelegt. Da GUF und
 * Top-down zwei explizit gewaehlte Methoden sind, wird bei Erfolg das
 * Top-down-Ergebnis geleert, damit die Ergebnis-Rail genau eine aktive Methode
 * zeigt (keine stille Vermischung). Es wird im Frontend NICHTS gerechnet.
 */
import { useMutation } from "@tanstack/react-query";
import type { UncertaintyProject } from "@/schemas";
import { evaluateGum } from "@/api";
import { useGumStore } from "@/stores/gum-store";
import { useCalculationStore } from "@/stores/calculation-store";
import { useMonteCarloStore } from "@/stores/mc-store";

export function useEvaluateGum() {
  const setResult = useGumStore((s) => s.setResult);
  const clearTopDown = useCalculationStore((s) => s.clear);
  const clearMonteCarlo = useMonteCarloStore((s) => s.clear);
  return useMutation({
    mutationFn: (project: UncertaintyProject) => evaluateGum(project),
    onSuccess: (res) => {
      setResult(res);
      clearTopDown();
      clearMonteCarlo();
    },
  });
}
