import { useEffect } from "react";
import { Calculator } from "lucide-react";
import { Link } from "react-router-dom";
import { EmptyState } from "@/components/EmptyState";
import { EngineErrorAlert } from "@/components/EngineErrorAlert";
import { CalculationTraceViewer } from "@/components/CalculationTraceViewer";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useExplainCalculation } from "@/features/calculation/hooks/use-explain-calculation";
import { useCalculationStore } from "@/stores/calculation-store";
import { routes } from "@/app/routes";

/**
 * Rechenweg-Seite: laedt den Explain-Trace der Engine fuer das aktuelle Projekt
 * und zeigt ihn schrittweise. Leerzustand, solange noch keine Berechnung vorliegt.
 */
export function RechenwegPanel() {
  const result = useCalculationStore((s) => s.result);
  const setExplanation = useCalculationStore((s) => s.setExplanation);
  const query = useExplainCalculation();

  // Explain-Dokument der Engine im Store ablegen (reine Anzeige-Daten).
  useEffect(() => {
    if (query.data) setExplanation(query.data.explanation);
  }, [query.data, setExplanation]);

  if (!result) {
    return (
      <EmptyState
        icon={Calculator}
        title="Noch keine Berechnung"
        description="Berechne zuerst auf der Berechnung-Seite, dann erscheint hier der Rechenweg."
        action={
          <Button asChild variant="outline">
            <Link to={routes.berechnung}>Zur Berechnung</Link>
          </Button>
        }
      />
    );
  }

  if (query.isError) {
    return <EngineErrorAlert error={query.error} />;
  }

  if (query.isLoading || !query.data) {
    return (
      <div className="space-y-2" aria-busy>
        <Skeleton className="h-10 w-full" />
        <Skeleton className="h-10 w-full" />
        <Skeleton className="h-10 w-full" />
      </div>
    );
  }

  return <CalculationTraceViewer explanation={query.data.explanation} trace={result.result.trace} />;
}
