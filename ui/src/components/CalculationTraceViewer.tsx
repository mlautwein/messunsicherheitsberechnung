import { GitBranch } from "lucide-react";
import type { CalculationExplanationDocument, CalculationExplanationItem } from "@/schemas";
import { EmptyState } from "@/components/EmptyState";
import { WarningPanel } from "@/components/WarningPanel";

/**
 * Rechenweg-/Audit-Trail-Ansicht auf Basis des Explain-Dokuments der Engine.
 *
 * KERNREGEL (docs/15, Abschnitt 8.2): Alle Werte stammen aus der Engine und
 * werden VERBATIM gerendert — keine Neuberechnung, keine Umformatierung, keine
 * Locale-Umwandlung. Insbesondere enthaelt `finalResult` bereits die Einheit;
 * sie wird NICHT erneut angehaengt.
 */
interface CalculationTraceViewerProps {
  explanation?: CalculationExplanationDocument | null;
}

export function CalculationTraceViewer({ explanation }: CalculationTraceViewerProps) {
  const items = explanation?.items ?? [];
  if (items.length === 0) {
    return (
      <EmptyState
        icon={GitBranch}
        title="Kein Rechenweg vorhanden"
        description="Der Rechenweg erscheint nach einer Berechnung."
      />
    );
  }

  return (
    <ol className="space-y-2">
      {items.map((item, index) => (
        <li key={item.resultName} className="rounded-md border border-border bg-card">
          <details open={index === 0}>
            <summary className="flex cursor-pointer items-center justify-between gap-3 px-3 py-2">
              <span className="flex items-center gap-2 text-sm font-medium">
                <span className="text-muted-foreground">{index + 1}</span>
                {item.formulaName ?? item.formulaId}
              </span>
              {/* finalResult ist ein Engine-String (inkl. Einheit) → verbatim */}
              <span className="font-mono text-sm tabular-nums">{item.finalResult}</span>
            </summary>
            <Step item={item} />
          </details>
        </li>
      ))}
    </ol>
  );
}

function Step({ item }: { item: CalculationExplanationItem }) {
  return (
    <div className="space-y-3 border-t border-border px-3 py-3 text-sm">
      {/* Formel oben */}
      {item.mathematicalNotation ? (
        <pre className="overflow-x-auto rounded bg-muted px-2 py-1 font-mono text-xs">
          {item.mathematicalNotation}
        </pre>
      ) : null}

      {/* Quelle / Metadaten */}
      <dl className="grid grid-cols-[7rem_1fr] gap-x-4 gap-y-0.5 text-xs text-muted-foreground">
        <dt>Formel-ID</dt>
        <dd className="font-mono">
          {item.formulaId}
          {item.formulaVersion ? ` · v${item.formulaVersion}` : ""}
        </dd>
        {item.sourceReference ? (
          <>
            <dt>Quelle</dt>
            <dd>{item.sourceReference}</dd>
          </>
        ) : null}
        {item.rounding ? (
          <>
            <dt>Rundung</dt>
            <dd>{item.rounding}</dd>
          </>
        ) : null}
      </dl>

      <ValueTable label="Eingaben" values={item.insertedValues} />
      <ValueTable label="Zwischenergebnisse" values={item.intermediateResults} />

      {/* Ergebnis hervorgehoben — verbatim, inkl. Einheit aus der Engine */}
      <div className="rounded-md border border-l-4 border-l-primary bg-muted/40 px-3 py-2">
        <span className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
          Ergebnis
        </span>
        <p className="font-mono text-base tabular-nums">{item.finalResult}</p>
      </div>

      {item.plausibilityWarnings && item.plausibilityWarnings.length > 0 ? (
        <WarningPanel warnings={item.plausibilityWarnings} />
      ) : null}
    </div>
  );
}

function ValueTable({
  label,
  values,
}: {
  label: string;
  values?: CalculationExplanationItem["insertedValues"];
}) {
  if (!values || values.length === 0) return null;
  return (
    <div>
      <p className="mb-1 text-xs font-medium text-muted-foreground">{label}</p>
      <dl className="grid grid-cols-[minmax(8rem,auto)_1fr] gap-x-4 gap-y-0.5 font-mono text-xs">
        {values.map((v, i) => (
          <div key={`${v.name ?? ""}-${i}`} className="contents">
            <dt className="text-muted-foreground">{v.name ?? ""}</dt>
            <dd className="tabular-nums">{v.value ?? ""}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}
