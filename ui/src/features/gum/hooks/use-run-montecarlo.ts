/**
 * Monte-Carlo-Auswertung gegen die echte Engine (POST /v1/montecarlo:run).
 *
 * Das Ergebnis (reine Engine-Antwort inkl. Histogramm) wird im mc-store
 * abgelegt. Da Top-down, GUF und Monte-Carlo drei explizit gewaehlte Methoden
 * sind, werden bei Erfolg die anderen Ergebnisse geleert, damit die Ergebnis-Rail
 * genau eine aktive Methode zeigt (keine stille Vermischung). Es wird im Frontend
 * NICHTS gerechnet.
 */
import { useMutation } from "@tanstack/react-query";
import type { UncertaintyProject } from "@/schemas";
import { runMonteCarlo } from "@/api";
import { useMonteCarloStore } from "@/stores/mc-store";
import { useCalculationStore } from "@/stores/calculation-store";
import { useGumStore } from "@/stores/gum-store";

export function useRunMonteCarlo() {
  const setResult = useMonteCarloStore((s) => s.setResult);
  const clearTopDown = useCalculationStore((s) => s.clear);
  const clearGum = useGumStore((s) => s.clear);
  return useMutation({
    mutationFn: (project: UncertaintyProject) => runMonteCarlo(project),
    onSuccess: (res) => {
      setResult(res);
      clearTopDown();
      clearGum();
    },
  });
}
