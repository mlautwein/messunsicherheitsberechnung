import { ShieldCheck } from "lucide-react";
import type { ValidationReport, ValidationRunResult, MetricComparison } from "@/schemas";
import { Badge, type BadgeProps } from "@/components/ui/badge";
import { EmptyState } from "@/components/EmptyState";

/**
 * Zeigt einen Validierungsbericht der Engine (Suite + Faelle).
 * Pass/Fail/Invalid stammen ausschliesslich aus dem Engine-Report; die UI
 * bewertet nichts und rechnet nichts nach. Zahlen werden verbatim gerendert.
 */
interface ValidationRunViewProps {
  report?: ValidationReport | null;
}

const STATUS_VARIANT: Record<string, NonNullable<BadgeProps["variant"]>> = {
  Passed: "success",
  Failed: "danger",
  Invalid: "warning",
};

function statusVariant(status: string): NonNullable<BadgeProps["variant"]> {
  return STATUS_VARIANT[status] ?? "secondary";
}

function countStatuses(results: ValidationRunResult[]) {
  return results.reduce(
    (acc, r) => {
      if (r.status === "Passed") acc.passed += 1;
      else if (r.status === "Failed") acc.failed += 1;
      else if (r.status === "Invalid") acc.invalid += 1;
      return acc;
    },
    { passed: 0, failed: 0, invalid: 0 },
  );
}

export function ValidationRunView({ report }: ValidationRunViewProps) {
  if (!report) {
    return (
      <EmptyState
        icon={ShieldCheck}
        title="Noch keine Validierung"
        description="Validierung ausfuehren, um Ergebnisse zu sehen."
      />
    );
  }

  const counts = countStatuses(report.results);
  const schemaErrors = report.schemaErrors ?? [];

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-2">
        <Badge variant={statusVariant(report.status)}>{report.status}</Badge>
        {report.suiteName ? (
          <span className="text-sm text-muted-foreground">{report.suiteName}</span>
        ) : null}
        <span className="text-xs text-muted-foreground">
          {report.results.length} Faelle · {counts.passed} Passed · {counts.failed} Failed ·{" "}
          {counts.invalid} Invalid
        </span>
      </div>

      {schemaErrors.length > 0 ? (
        <div className="rounded-md border border-danger/40 bg-danger/10 p-2 text-xs">
          <p className="font-medium">Schema-Fehler</p>
          <ul className="list-disc pl-4">
            {schemaErrors.map((e, i) => (
              <li key={i}>{e}</li>
            ))}
          </ul>
        </div>
      ) : null}

      <ul className="divide-y divide-border rounded-md border border-border">
        {report.results.map((c) => (
          <CaseRow key={c.caseId} c={c} />
        ))}
      </ul>

      {/* Exporthinweis: Report ist vorhanden (reportId); Bericht-Erzeugung via Engine. */}
      <p className="text-xs text-muted-foreground">
        Report-ID: <span className="font-mono">{report.reportId}</span> · erzeugt {report.generatedAt}
      </p>
    </div>
  );
}

function CaseRow({ c }: { c: ValidationRunResult }) {
  return (
    <li className="space-y-2 p-3">
      <div className="flex flex-wrap items-center gap-2">
        <Badge variant={statusVariant(c.status)}>{c.status}</Badge>
        <span className="text-sm font-medium">{c.caseName ?? c.caseId}</span>
        {c.sourceReference ? (
          <code className="text-xs text-muted-foreground">{c.sourceReference}</code>
        ) : null}
      </div>
      {c.invalidReason ? <p className="text-xs text-danger">{c.invalidReason}</p> : null}
      {c.missingWarningCodes && c.missingWarningCodes.length > 0 ? (
        <p className="text-xs text-muted-foreground">
          Fehlende Warnungen: {c.missingWarningCodes.join(", ")}
        </p>
      ) : null}
      <MetricTable title="Endergebnisse (Soll/Ist)" metrics={c.finalResults} />
      <MetricTable title="Zwischenergebnisse (Soll/Ist)" metrics={c.intermediateResults} />
      <MetricTable title="Metriken (Soll/Ist)" metrics={c.metrics} />
    </li>
  );
}

function MetricTable({ title, metrics }: { title: string; metrics?: MetricComparison[] }) {
  if (!metrics || metrics.length === 0) return null;
  return (
    <div>
      <p className="mb-1 text-xs font-medium text-muted-foreground">{title}</p>
      <table className="w-full text-xs">
        <thead>
          <tr className="text-left text-muted-foreground">
            <th className="font-medium">Name</th>
            <th className="font-medium">Soll</th>
            <th className="font-medium">Ist</th>
            <th className="font-medium">Einheit</th>
            <th className="font-medium">Status</th>
          </tr>
        </thead>
        <tbody className="font-mono tabular-nums">
          {metrics.map((m, i) => (
            <tr key={`${m.name ?? ""}-${i}`}>
              <td>{m.name ?? ""}</td>
              <td>{m.expected ?? ""}</td>
              <td>{m.actualText ?? m.actual ?? ""}</td>
              <td>{m.unit ?? ""}</td>
              <td>
                {m.passed === undefined ? (
                  ""
                ) : (
                  <Badge variant={m.passed ? "success" : "danger"}>{m.passed ? "ok" : "x"}</Badge>
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
