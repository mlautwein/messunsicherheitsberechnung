import { FileText } from "lucide-react";
import type { CalculationTraceEntry } from "@/schemas";
import { EmptyState } from "@/components/EmptyState";

/**
 * Rechenweg-/Audit-Trail-Ansicht.
 *
 * KERNREGEL (docs/15, Abschnitt 8.2): Alle Werte stammen aus dem Engine-Trace
 * und werden VERBATIM gerendert. Keine Neuberechnung, keine Umformatierung,
 * keine Locale-Umwandlung der Trace-Strings.
 */
interface CalculationTraceViewerProps {
  trace?: CalculationTraceEntry[];
}

function renderStringMap(map: unknown): Array<[string, string]> {
  if (map === null || typeof map !== "object") return [];
  // Werte sind bereits Engine-Strings; verbatim uebernehmen.
  return Object.entries(map as Record<string, unknown>).map(([k, v]) => [k, String(v)]);
}

export function CalculationTraceViewer({ trace }: CalculationTraceViewerProps) {
  if (!trace || trace.length === 0) {
    return (
      <EmptyState
        icon={FileText}
        title="Kein Rechenweg vorhanden"
        description="Der Rechenweg erscheint nach einer Berechnung."
      />
    );
  }

  return (
    <ol className="space-y-2">
      {trace.map((step, index) => (
        <li key={step.stepId} className="rounded-md border border-border bg-card">
          <details>
            <summary className="flex cursor-pointer items-center justify-between gap-3 px-3 py-2">
              <span className="flex items-center gap-2 text-sm font-medium">
                <span className="text-muted-foreground">{index + 1}</span>
                {step.formulaName ?? step.formulaId}
              </span>
              {/* output ist ein Engine-String → verbatim */}
              <span className="font-mono text-sm tabular-nums">{step.output}</span>
            </summary>
            <div className="space-y-3 border-t border-border px-3 py-3 text-sm">
              {step.sourceReference ? (
                <p className="text-xs text-muted-foreground">Quelle: {step.sourceReference}</p>
              ) : null}
              <TraceMap label="Eingaben" entries={renderStringMap(step.inputs)} />
              <TraceMap label="Zwischenergebnisse" entries={renderStringMap(step.intermediateResults)} />
              <div className="flex flex-wrap gap-x-6 gap-y-1 font-mono text-xs">
                <span>
                  Ausgabe: <span className="tabular-nums">{step.output}</span>
                  {step.unit ? ` ${step.unit}` : ""}
                </span>
                {step.rounding ? <span className="text-muted-foreground">{step.rounding}</span> : null}
              </div>
            </div>
          </details>
        </li>
      ))}
    </ol>
  );
}

function TraceMap({ label, entries }: { label: string; entries: Array<[string, string]> }) {
  if (entries.length === 0) return null;
  return (
    <div>
      <p className="mb-1 text-xs font-medium text-muted-foreground">{label}</p>
      <dl className="grid grid-cols-[minmax(8rem,auto)_1fr] gap-x-4 gap-y-0.5 font-mono text-xs">
        {entries.map(([k, v]) => (
          <div key={k} className="contents">
            <dt className="text-muted-foreground">{k}</dt>
            <dd className="tabular-nums">{v}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}
