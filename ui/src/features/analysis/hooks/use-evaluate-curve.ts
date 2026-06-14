/**
 * u(c)-Kurve gegen die echte Engine (POST /v1/uncertainty:evaluate-curve).
 * Reine Anzeigefunktion: die UI baut nur den Request und haelt die Engine-
 * Antwort. Es wird im Frontend NICHTS gerechnet und kein Crossover bestimmt.
 */
import { useMutation } from "@tanstack/react-query";
import type { EvaluateCurveRange, EvaluateCurveResponse, UncertaintyProject } from "@/schemas";
import { evaluateCurve } from "@/api";

export interface EvaluateCurveVariables {
  project: UncertaintyProject;
  range: EvaluateCurveRange;
}

export function useEvaluateCurve() {
  return useMutation<EvaluateCurveResponse, unknown, EvaluateCurveVariables>({
    mutationFn: ({ project, range }) => evaluateCurve(project, range),
  });
}
