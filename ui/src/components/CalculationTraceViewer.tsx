import { lazy, Suspense, useEffect, useMemo, useRef, useState } from "react";
import { GitBranch } from "lucide-react";
import type {
  CalculationExplanationDocument,
  CalculationExplanationItem,
  CalculationTraceEntry,
  DomainWarning,
} from "@/schemas";
import { EmptyState } from "@/components/EmptyState";
import { WarningPanel } from "@/components/WarningPanel";
import { useT } from "@/shared/i18n";
import { traceFlowStepId } from "@/shared/lib/trace-flow-id";
import { cn } from "@/shared/lib/utils";

const LazyTraceFlow = lazy(() =>
  import("@/components/TraceFlow").then((module) => ({ default: module.TraceFlow })),
);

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
  trace?: CalculationTraceEntry[];
}

export function CalculationTraceViewer({ explanation, trace }: CalculationTraceViewerProps) {
  const t = useT();
  const items = explanation?.items ?? [];
  const flowEntries = useMemo(
    () => (trace && trace.length > 0 ? trace : traceEntriesFromExplanation(items)),
    [items, trace],
  );
  const stepIds = useMemo(
    () => flowEntries.map((entry, index) => traceFlowStepId(entry, index)),
    [flowEntries],
  );
  const [selectedStepId, setSelectedStepId] = useState<string | null>(() => stepIds[0] ?? null);
  const selectionSource = useRef<"graph" | "trace" | null>(null);
  const entryRefs = useRef(new Map<string, HTMLLIElement>());

  useEffect(() => {
    if (stepIds.length === 0) {
      setSelectedStepId(null);
      return;
    }

    setSelectedStepId((current) => (current && stepIds.includes(current) ? current : stepIds[0]));
  }, [stepIds]);

  useEffect(() => {
    if (!selectedStepId || selectionSource.current !== "graph") return;
    entryRefs.current.get(selectedStepId)?.scrollIntoView?.({ block: "nearest", behavior: "smooth" });
    selectionSource.current = null;
  }, [selectedStepId]);

  if (items.length === 0) {
    return <EmptyState icon={GitBranch} title={t.trace.emptyTitle} description={t.trace.emptyHint} />;
  }

  return (
    <div className="grid gap-4 xl:grid-cols-[minmax(0,1.25fr)_minmax(25rem,0.85fr)]">
      <Suspense fallback={<TraceFlowFallback />}>
        <LazyTraceFlow
          entries={flowEntries}
          selectedStepId={selectedStepId}
          onSelectStep={(stepId) => {
            selectionSource.current = "graph";
            setSelectedStepId(stepId);
          }}
        />
      </Suspense>

      <ol className="space-y-2" aria-label={t.trace.textTrace} data-testid="trace-text">
        {items.map((item, index) => {
          const stepId = stepIds[index] ?? `trace-step-${index}`;
          const selected = selectedStepId === stepId;

          return (
            <li
              key={`${stepId}:${item.resultName}`}
              ref={(element) => {
                if (element) entryRefs.current.set(stepId, element);
                else entryRefs.current.delete(stepId);
              }}
              className={cn(
                "rounded-md border bg-card",
                selected ? "border-ring shadow-sm" : "border-border",
              )}
              data-testid={`trace-entry-${flowEntries[index]?.stepId ?? index}`}
              data-selected={selected ? "true" : "false"}
            >
              <details open={selected || index === 0}>
                <summary
                  className="flex cursor-pointer items-center justify-between gap-3 px-3 py-2"
                  onClick={() => {
                    selectionSource.current = "trace";
                    setSelectedStepId(stepId);
                  }}
                >
                  <span className="flex items-center gap-2 text-sm font-medium">
                    <span className="text-muted-foreground">{index + 1}</span>
                    {item.formulaName ?? item.formulaId}
                  </span>
                  {/* finalResult ist ein Engine-String (inkl. Einheit) -> verbatim */}
                  <span className="font-mono text-sm tabular-nums">{item.finalResult}</span>
                </summary>
                <Step item={item} />
              </details>
            </li>
          );
        })}
      </ol>
    </div>
  );
}

function TraceFlowFallback() {
  return (
    <div
      className="h-[28rem] min-h-[22rem] animate-pulse rounded-md border border-border bg-muted/50"
      aria-hidden
    />
  );
}

function Step({ item }: { item: CalculationExplanationItem }) {
  const t = useT();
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
        <dt>{t.trace.formulaId}</dt>
        <dd className="font-mono">
          {item.formulaId}
          {item.formulaVersion ? ` · v${item.formulaVersion}` : ""}
        </dd>
        {item.sourceReference ? (
          <>
            <dt>{t.trace.source}</dt>
            <dd>{item.sourceReference}</dd>
          </>
        ) : null}
        {item.rounding ? (
          <>
            <dt>{t.trace.rounding}</dt>
            <dd>{item.rounding}</dd>
          </>
        ) : null}
      </dl>

      <ValueTable label={t.trace.inputs} values={item.insertedValues} />
      <ValueTable label={t.trace.intermediates} values={item.intermediateResults} />

      {/* Ergebnis hervorgehoben — verbatim, inkl. Einheit aus der Engine */}
      <div className="rounded-md border border-l-4 border-l-primary bg-muted/40 px-3 py-2">
        <span className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
          {t.trace.result}
        </span>
        <p className="font-mono text-base tabular-nums">{item.finalResult}</p>
      </div>

      {item.plausibilityWarnings && item.plausibilityWarnings.length > 0 ? (
        <WarningPanel warnings={item.plausibilityWarnings} />
      ) : null}
    </div>
  );
}

function traceEntriesFromExplanation(items: CalculationExplanationItem[]): CalculationTraceEntry[] {
  return items.map((item, index) => ({
    stepId: item.resultName || item.formulaId || `step-${index + 1}`,
    formulaId: item.formulaId,
    formulaName: item.formulaName ?? item.formulaId,
    sourceReference: item.sourceReference ?? "",
    inputs: valuesToMap(item.insertedValues),
    intermediateResults: valuesToMap(item.intermediateResults),
    output: item.finalResult,
    unit: item.unit,
    rounding: item.rounding,
    conditions: [],
    warnings: item.plausibilityWarnings as DomainWarning[] | undefined,
  }));
}

function valuesToMap(values: CalculationExplanationItem["insertedValues"]) {
  return Object.fromEntries((values ?? []).map((value) => [value.name ?? "", value.value ?? ""]));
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
