import { Sigma } from "lucide-react";
import { MetricCard } from "@/components/MetricCard";
import { EmptyState } from "@/components/EmptyState";
import { useCalculationStore } from "@/stores/calculation-store";
import { useSettingsStore } from "@/stores/settings-store";
import { formatNumber } from "@/shared/lib/number-format";
import { strings } from "@/shared/i18n/strings";

/**
 * Rechte Ergebnis-Rail. Zeigt AUSSCHLIESSLICH Werte aus der Engine-Antwort
 * (calculation-store). Zahlen werden nur fuer die Anzeige lokalisiert (volle
 * Stellen, keine Rundung) — es wird nichts berechnet (docs/15, Abschnitt 8).
 */
export function ResultRail() {
  const result = useCalculationStore((s) => s.result);
  const locale = useSettingsStore((s) => s.locale);

  // Volle Stellen erhalten, nur das Trennzeichen lokalisieren.
  const show = (n: number) => formatNumber(n, locale, { maximumFractionDigits: 20 });

  return (
    <aside
      aria-label="Ergebnisuebersicht"
      className="hidden h-full w-80 shrink-0 flex-col gap-3 overflow-y-auto border-l border-border bg-background p-4 lg:flex"
    >
      <h2 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
        Ergebnis
      </h2>

      {result ? (
        <div className="flex flex-col gap-3">
          <MetricCard
            label="Kombinierte Standardunsicherheit"
            value={show(result.result.combinedStandardUncertainty)}
            unit={result.result.unit}
          />
          <MetricCard
            label="Erweiterte Unsicherheit"
            value={show(result.result.expandedUncertainty)}
            unit={result.result.unit}
            hint={`k = ${show(result.result.coverageFactor)}`}
            tone="info"
          />
          <MetricCard
            label="Relative Unsicherheit"
            value={
              result.result.relativeUncertaintyPercent == null
                ? "—"
                : show(result.result.relativeUncertaintyPercent)
            }
            unit="%"
          />
          <MetricCard
            label="Warnungen"
            value={String(result.warnings.length)}
            tone={result.warnings.length > 0 ? "warning" : "success"}
          />
        </div>
      ) : (
        <EmptyState
          icon={Sigma}
          title={strings.shell.resultRailEmpty}
          description={strings.shell.resultRailHint}
        />
      )}
    </aside>
  );
}
