/**
 * Berechnung gegen die echte Engine (POST /v1/calculate).
 * Das Ergebnis (reine Engine-Antwort) wird im calculation-store abgelegt und
 * zusaetzlich als lokaler Historieneintrag gespeichert (Komfortfunktion, kein
 * Audit). Es wird im Frontend NICHTS gerechnet — der Historieneintrag besteht
 * ausschliesslich aus Werten, die die Engine geliefert hat.
 */
import { useMutation, useQueryClient } from "@tanstack/react-query";
import type { DescribeProfileResponse, UncertaintyProject } from "@/schemas";
import { calculate, queryKeys } from "@/api";
import { useCalculationStore } from "@/stores/calculation-store";
import { useGumStore } from "@/stores/gum-store";
import { useMonteCarloStore } from "@/stores/mc-store";
import { useHistoryStore } from "@/stores/history-store";
import { useProjectStore } from "@/stores/project-store";

export function useCalculate() {
  const setResult = useCalculationStore((s) => s.setResult);
  const clearGum = useGumStore((s) => s.clear);
  const clearMonteCarlo = useMonteCarloStore((s) => s.clear);
  const record = useHistoryStore((s) => s.record);
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (project: UncertaintyProject) => calculate(project),
    onSuccess: (res, project) => {
      setResult(res);
      // Top-down ist jetzt die aktive Methode → evtl. GUF-/Monte-Carlo-Ergebnis
      // raeumen, damit die Ergebnis-Rail nicht mehrere Methoden vermischt.
      clearGum();
      clearMonteCarlo();
      // Profil-Version best effort aus dem profiles:describe-Cache (rein
      // beschreibend; kein zusaetzlicher Engine-Aufruf im Erfolgspfad).
      const profileId = res.result.calculationProfileId;
      const describe = queryClient.getQueryData<DescribeProfileResponse>(
        queryKeys.describeProfile(profileId),
      );
      const dataProvenance = useProjectStore.getState().uiMetadata.dataProvenance;
      record(project, res, {
        profileVersion: describe?.version ?? null,
        dataProvenance: dataProvenance ?? null,
      });
    },
  });
}
