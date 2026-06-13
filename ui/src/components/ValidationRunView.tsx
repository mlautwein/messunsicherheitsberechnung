import { ShieldCheck } from "lucide-react";
import type { ValidationReport, ValidationRunResult, MetricComparison } from "@/schemas";
import { Badge, type BadgeProps } from "@/components/ui/badge";
import { EmptyState } from "@/components/EmptyState";
import { useT, tokenLabel } from "@/shared/i18n";

/**
 * Zeigt einen Validierungsbericht der Engine (Suite + Fälle).
 * Pass/Fail/Invalid stammen ausschließlich aus dem Engine-Report; die UI
 * bewertet nichts und rechnet nichts nach. Zahlen werden verbatim gerendert.
 * Status-Tokens werden nur als Anzeige-Label lokalisiert; der Originaltoken
 * bleibt im title-Attribut sichtbar (docs/17 §5.4).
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
  const t = useT();
  if (!report) {
    return (
      <EmptyState icon={ShieldCheck} title={t.validation.emptyRunTitle} description={t.validation.emptyRunHint} />
    );
  }

  const counts = countStatuses(report.results);
  const schemaErrors = report.schemaErrors ?? [];

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-2">
        <Badge variant={statusVariant(report.status)} title={report.status}>
          {tokenLabel(t, report.status)}
        </Badge>
        {report.suiteName ? (
          <span className="text-sm text-muted-foreground">{report.suiteName}</span>
        ) : null}
        <span className="text-xs text-muted-foreground">
          {t.validation.casesCount(report.results.length)} · {counts.passed}{" "}
          {tokenLabel(t, "Passed")} · {counts.failed} {tokenLabel(t, "Failed")} · {counts.invalid}{" "}
          {tokenLabel(t, "Invalid")}
        </span>
      </div>

      {schemaErrors.length > 0 ? (
        <div role="alert" className="rounded-md border border-danger/40 bg-danger/10 p-2 text-xs">
          <p className="font-medium">{t.validation.schemaErrors}</p>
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
      <p className="font-mono text-xs text-muted-foreground">
        {t.validation.reportIdLine(report.reportId, report.generatedAt)}
      </p>
    </div>
  );
}

function CaseRow({ c }: { c: ValidationRunResult }) {
  const t = useT();
  return (
    <li className="space-y-2 p-3">
      <div className="flex flex-wrap items-center gap-2">
        <Badge variant={statusVariant(c.status)} title={c.status}>
          {tokenLabel(t, c.status)}
        </Badge>
        <span className="text-sm font-medium">{c.caseName ?? c.caseId}</span>
        {c.sourceReference ? (
          <code className="text-xs text-muted-foreground">{c.sourceReference}</code>
        ) : null}
      </div>
      {c.invalidReason ? <p role="alert" className="text-xs text-danger">{c.invalidReason}</p> : null}
      {c.missingWarningCodes && c.missingWarningCodes.length > 0 ? (
        <p className="text-xs text-muted-foreground">
          {t.validation.missingWarnings}: {c.missingWarningCodes.join(", ")}
        </p>
      ) : null}
      <MetricTable title={t.validation.finalResults} metrics={c.finalResults} />
      <MetricTable title={t.validation.intermediateResults} metrics={c.intermediateResults} />
      <MetricTable title={t.validation.metrics} metrics={c.metrics} />
    </li>
  );
}

function MetricTable({ title, metrics }: { title: string; metrics?: MetricComparison[] }) {
  const t = useT();
  if (!metrics || metrics.length === 0) return null;
  return (
    <div>
      <p className="mb-1 text-xs font-medium text-muted-foreground">{title}</p>
      <table className="w-full text-xs" aria-label={title}>
        <thead>
          <tr className="text-left text-muted-foreground">
            <th scope="col" className="font-medium">{t.validation.colName}</th>
            <th scope="col" className="font-medium">{t.validation.colExpected}</th>
            <th scope="col" className="font-medium">{t.validation.colActual}</th>
            <th scope="col" className="font-medium">{t.validation.colUnit}</th>
            <th scope="col" className="font-medium">{t.validation.colStatus}</th>
          </tr>
        </thead>
        <tbody className="font-mono tabular-nums">
          {metrics.map((m, i) => (
            <tr key={`${m.name ?? ""}-${i}`}>
              <th scope="row" className="text-left font-normal">{m.name ?? ""}</th>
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
