/**
 * Berichts-Vorschau gegen die echte Engine (POST /v1/reports:render).
 *
 * Designregel (docs/15, Abschnitt 7.2 / 8.2): Der Berichtsinhalt (strukturierte
 * Abschnitte + Rohinhalt) wird AUSSCHLIESSLICH von der Engine erzeugt. Die UI
 * sendet nur Projekt, Format und Variante und zeigt das Resultat an. Es wird im
 * Frontend nichts gerendert, gerechnet oder serialisiert — auch kein PDF/CSV/JSON.
 *
 * Inhaltsadressierte Query (projectHash + format + variant): deterministische
 * Engine-Antwort → staleTime Infinity. Ein Wechsel von Format oder Variante
 * erzeugt einen neuen Key (automatisches Nachladen, gecachte Kombinationen
 * erscheinen sofort). Aktiv erst, wenn der Nutzer die Vorschau angefordert hat
 * UND ein Projekt mit Ergebnis vorliegt.
 */
import { useQuery } from "@tanstack/react-query";
import { renderReport, queryKeys, type ReportFormat, type ReportVariant } from "@/api";
import { projectHash } from "@/shared/lib/project-hash";
import { useProjectStore } from "@/stores/project-store";
import { useCalculationStore } from "@/stores/calculation-store";

export function useRenderReport(format: ReportFormat, variant: ReportVariant, enabled: boolean) {
  const project = useProjectStore((s) => s.project);
  const hasResult = useCalculationStore((s) => s.result !== null);
  const hash = project ? projectHash(project) : "none";

  return useQuery({
    queryKey: queryKeys.render(hash, format, variant),
    queryFn: ({ signal }) => renderReport(project!, format, variant, { signal }),
    enabled: enabled && Boolean(project) && hasResult,
    staleTime: Infinity,
  });
}
