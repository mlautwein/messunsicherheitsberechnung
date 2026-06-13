import { useMemo, useState } from "react";
import { Inbox } from "lucide-react";
import type {
  ReferenceMetricComparisonDetails,
  ReferenceValidationCaseDetails,
  ReferenceValidationSuiteDetails,
} from "@/schemas";
import { Badge, type BadgeProps } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/EmptyState";
import { cn } from "@/shared/lib/utils";
import { validationMetricTargetId } from "@/shared/lib/validation-navigation";

interface ReferenceValidationSuitesViewProps {
  suites?: ReferenceValidationSuiteDetails[] | null;
  reportedSuiteCount?: number;
}

const STATUS_VARIANT: Record<string, NonNullable<BadgeProps["variant"]>> = {
  Passed: "success",
  Failed: "danger",
  Invalid: "warning",
};

const DATA_STATUS_VARIANT: Record<string, NonNullable<BadgeProps["variant"]>> = {
  reference: "info",
  "hand-calculated": "warning",
  dummy: "secondary",
};

function statusVariant(status: string): NonNullable<BadgeProps["variant"]> {
  return STATUS_VARIANT[status] ?? "secondary";
}

function dataStatusVariant(dataStatus: string): NonNullable<BadgeProps["variant"]> {
  return DATA_STATUS_VARIANT[dataStatus] ?? "secondary";
}

function valueText(value: number): string {
  return String(value);
}

function normalizeCode(code: string): string {
  return code.toLowerCase();
}

function codeCounts(codes: string[]): Map<string, number> {
  return codes.reduce((counts, code) => {
    const key = normalizeCode(code);
    counts.set(key, (counts.get(key) ?? 0) + 1);
    return counts;
  }, new Map<string, number>());
}

function unmatchedCodeIndexes(source: string[], compareWith: string[]): Set<number> {
  const remaining = codeCounts(compareWith);
  const unmatched = new Set<number>();

  source.forEach((code, index) => {
    const key = normalizeCode(code);
    const count = remaining.get(key) ?? 0;
    if (count > 0) {
      remaining.set(key, count - 1);
      return;
    }
    unmatched.add(index);
  });

  return unmatched;
}

function warningCodeDiff(expected: string[], actual: string[]) {
  const missingExpectedIndexes = unmatchedCodeIndexes(expected, actual);
  const unexpectedActualIndexes = unmatchedCodeIndexes(actual, expected);
  const missingExpected = expected.filter((_, index) => missingExpectedIndexes.has(index));
  const unexpectedActual = actual.filter((_, index) => unexpectedActualIndexes.has(index));
  return {
    missingExpected,
    unexpectedActual,
    hasMismatch: missingExpected.length > 0 || unexpectedActual.length > 0,
  };
}

type ReferenceSuiteFilter = "all" | "failed-invalid" | "deviations";

const FILTER_OPTIONS: Array<{ id: ReferenceSuiteFilter; label: string }> = [
  { id: "all", label: "Alle" },
  { id: "failed-invalid", label: "Nur Failed/Invalid" },
  { id: "deviations", label: "Nur Abweichungen" },
];

function isFailedInvalid(status: string): boolean {
  return status === "Failed" || status === "Invalid";
}

function caseHasDeviation(validationCase: ReferenceValidationCaseDetails): boolean {
  return (
    validationCase.status !== "Passed" ||
    validationCase.invalidReason.trim().length > 0 ||
    validationCase.metricComparisons.some((metric) => !metric.passed) ||
    warningCodeDiff(validationCase.expectedWarningCodes, validationCase.actualWarningCodes)
      .hasMismatch
  );
}

function suiteHasDeviation(suite: ReferenceValidationSuiteDetails): boolean {
  return (
    suite.status !== "Passed" ||
    suite.schemaErrors.length > 0 ||
    suite.cases.some((validationCase) => caseHasDeviation(validationCase))
  );
}

function caseMatchesFilter(
  validationCase: ReferenceValidationCaseDetails,
  filter: ReferenceSuiteFilter,
): boolean {
  if (filter === "failed-invalid") return isFailedInvalid(validationCase.status);
  if (filter === "deviations") return caseHasDeviation(validationCase);
  return true;
}

function suiteMatchesFilter(
  suite: ReferenceValidationSuiteDetails,
  cases: ReferenceValidationCaseDetails[],
  filter: ReferenceSuiteFilter,
): boolean {
  if (filter === "failed-invalid") return isFailedInvalid(suite.status) || cases.length > 0;
  if (filter === "deviations") return suiteHasDeviation(suite);
  return true;
}

function statusSortRank(status: string): number {
  return isFailedInvalid(status) ? 0 : 1;
}

function sortSuites(suites: ReferenceValidationSuiteDetails[]): ReferenceValidationSuiteDetails[] {
  return suites
    .map((suite, index) => ({ suite, index }))
    .sort((left, right) => {
      const statusDelta = statusSortRank(left.suite.status) - statusSortRank(right.suite.status);
      return statusDelta || left.index - right.index;
    })
    .map(({ suite }) => suite);
}

function sortCases(cases: ReferenceValidationCaseDetails[]): ReferenceValidationCaseDetails[] {
  return cases
    .map((validationCase, index) => ({ validationCase, index }))
    .sort((left, right) => {
      const statusDelta =
        statusSortRank(left.validationCase.status) - statusSortRank(right.validationCase.status);
      return statusDelta || left.index - right.index;
    })
    .map(({ validationCase }) => validationCase);
}

function summarizeSuites(suites: ReferenceValidationSuiteDetails[]) {
  return suites.reduce(
    (summary, suite) => {
      summary.suites += 1;
      for (const validationCase of suite.cases) {
        summary.cases += 1;
        if (validationCase.status === "Passed") summary.passed += 1;
        else if (validationCase.status === "Failed") summary.failed += 1;
        else if (validationCase.status === "Invalid") summary.invalid += 1;
      }
      return summary;
    },
    { suites: 0, cases: 0, passed: 0, failed: 0, invalid: 0 },
  );
}

function emptyFilterTitle(filter: ReferenceSuiteFilter): string {
  if (filter === "failed-invalid") return "Keine Failed/Invalid-Ergebnisse";
  if (filter === "deviations") return "Keine Abweichungen";
  return "Keine Referenzsuiten gefunden";
}

function emptyFilterDescription(filter: ReferenceSuiteFilter): string {
  if (filter === "failed-invalid") {
    return "Der aktuelle Referenzlauf enthaelt keine Failed- oder Invalid-Suiten und -Cases.";
  }
  if (filter === "deviations") {
    return "Der aktuelle Referenzlauf enthaelt keine sichtbaren Abweichungen in Status, Metriken, Schemafehlern oder Warncodes.";
  }
  return "Der Referenzordner ist leer oder enthaelt keine Referenzsuiten.";
}

export function ReferenceValidationSuitesView({
  suites,
  reportedSuiteCount,
}: ReferenceValidationSuitesViewProps) {
  const items = suites ?? [];
  const [filter, setFilter] = useState<ReferenceSuiteFilter>("all");
  const summary = useMemo(() => summarizeSuites(items), [items]);
  const visibleSuites = useMemo(() => {
    return sortSuites(items)
      .map((suite) => {
        const cases = sortCases(suite.cases).filter((validationCase) =>
          caseMatchesFilter(validationCase, filter),
        );
        return { suite, cases };
      })
      .filter(({ suite, cases }) => suiteMatchesFilter(suite, cases, filter));
  }, [filter, items]);

  if (items.length === 0) {
    const engineReportedSuites =
      typeof reportedSuiteCount === "number" && reportedSuiteCount > 0;
    return (
      <EmptyState
        icon={Inbox}
        title={
          engineReportedSuites
            ? "Keine Suite-Details verfuegbar"
            : "Keine Referenzsuiten gefunden"
        }
        description={
          engineReportedSuites
            ? `Die Engine meldet ${reportedSuiteCount} Suiten, lieferte aber keine Detaildaten.`
            : emptyFilterDescription("all")
        }
        className="p-6"
      />
    );
  }

  return (
    <div className="space-y-3" aria-label="Referenzsuiten">
      <ReferenceSuitesSummary summary={summary} />

      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-xs text-muted-foreground">
          Anzeige: <span className="font-medium">{visibleSuites.length}</span> von{" "}
          <span className="font-medium">{summary.suites}</span> Suiten
        </p>
        <div className="flex flex-wrap gap-1" role="group" aria-label="Referenzsuite-Filter">
          {FILTER_OPTIONS.map((option) => (
            <Button
              key={option.id}
              type="button"
              size="sm"
              variant={filter === option.id ? "default" : "outline"}
              aria-pressed={filter === option.id}
              onClick={() => setFilter(option.id)}
            >
              {option.label}
            </Button>
          ))}
        </div>
      </div>

      {visibleSuites.length > 0 ? (
        <div className="space-y-3">
          {visibleSuites.map(({ suite, cases }) => (
            <ReferenceSuite key={suite.suiteId} suite={suite} cases={cases} filter={filter} />
          ))}
        </div>
      ) : (
        <EmptyState
          icon={Inbox}
          title={emptyFilterTitle(filter)}
          description={emptyFilterDescription(filter)}
          className="p-6"
        />
      )}
    </div>
  );
}

function ReferenceSuitesSummary({
  summary,
}: {
  summary: ReturnType<typeof summarizeSuites>;
}) {
  return (
    <dl
      className="grid gap-2 rounded-md border border-border bg-muted/30 p-3 text-xs sm:grid-cols-5"
      aria-label="Referenzvalidierung Zusammenfassung"
    >
      <SummaryItem label="Suites gesamt" value={summary.suites} />
      <SummaryItem label="Cases gesamt" value={summary.cases} />
      <SummaryItem label="Passed" value={summary.passed} variant="success" />
      <SummaryItem label="Failed" value={summary.failed} variant="danger" />
      <SummaryItem label="Invalid" value={summary.invalid} variant="warning" />
    </dl>
  );
}

function SummaryItem({
  label,
  value,
  variant,
}: {
  label: string;
  value: number;
  variant?: NonNullable<BadgeProps["variant"]>;
}) {
  return (
    <div className="flex items-center justify-between gap-2 rounded-md bg-background px-2 py-1">
      <dt className="text-muted-foreground">{label}</dt>
      <dd>
        {variant ? (
          <Badge variant={variant}>{value}</Badge>
        ) : (
          <span className="font-semibold">{value}</span>
        )}
      </dd>
    </div>
  );
}

function ReferenceSuite({
  suite,
  cases,
  filter,
}: {
  suite: ReferenceValidationSuiteDetails;
  cases: ReferenceValidationCaseDetails[];
  filter: ReferenceSuiteFilter;
}) {
  const schemaErrors = suite.schemaErrors ?? [];

  return (
    <section
      className="rounded-md border border-border bg-card"
      aria-label={suite.suiteName}
      data-validation-suite-id={suite.suiteId}
      tabIndex={-1}
    >
      <header className="space-y-2 border-b border-border p-3">
        <div className="flex flex-wrap items-center gap-2">
          <Badge variant={statusVariant(suite.status)}>{suite.status}</Badge>
          <Badge variant={dataStatusVariant(suite.dataStatus)}>{suite.dataStatus}</Badge>
          <span className="text-xs text-muted-foreground">{suite.cases.length} Faelle</span>
        </div>
        <div className="space-y-1">
          <h3 className="text-sm font-semibold">{suite.suiteName}</h3>
          <code className="block break-all text-xs text-muted-foreground">{suite.suiteId}</code>
        </div>
      </header>

      {schemaErrors.length > 0 ? (
        <div role="alert" className="border-b border-danger/30 bg-danger/10 p-3 text-xs">
          <p className="font-medium text-danger">Schema-Fehler</p>
          <ul className="mt-1 list-disc pl-4 text-danger">
            {schemaErrors.map((error, index) => (
              <li key={`${suite.suiteId}-schema-${index}`}>{error}</li>
            ))}
          </ul>
        </div>
      ) : null}

      {suite.cases.length === 0 ? (
        <SuiteEmptyState
          title={schemaErrors.length > 0 ? "Ungueltige Suite" : "Suite ohne Cases"}
          description={
            schemaErrors.length > 0
              ? "Die Suite enthaelt Schemafehler; aus der Engine-Antwort liegen keine auswertbaren Cases vor."
              : "Die Engine-Antwort enthaelt fuer diese Suite keine Cases."
          }
        />
      ) : cases.length > 0 ? (
        <ul className="divide-y divide-border">
          {cases.map((validationCase) => (
            <li key={validationCase.caseId}>
              <ReferenceCase suiteId={suite.suiteId} validationCase={validationCase} />
            </li>
          ))}
        </ul>
      ) : (
        <SuiteEmptyState
          title="Keine Cases im aktuellen Filter"
          description={
            filter === "failed-invalid"
              ? "Diese Suite bleibt wegen ihres Suite-Status sichtbar; sie enthaelt aber keine Failed- oder Invalid-Cases."
              : "Diese Suite bleibt wegen Suite-Abweichungen sichtbar; ihre Cases enthalten keine zusaetzlichen Abweichungen."
          }
        />
      )}
    </section>
  );
}

function SuiteEmptyState({ title, description }: { title: string; description: string }) {
  return (
    <div className="p-3">
      <div className="rounded-md border border-dashed border-border bg-muted/20 p-3 text-xs">
        <p className="font-medium">{title}</p>
        <p className="mt-1 text-muted-foreground">{description}</p>
      </div>
    </div>
  );
}

function ReferenceCase({
  suiteId,
  validationCase,
}: {
  suiteId: string;
  validationCase: ReferenceValidationCaseDetails;
}) {
  return (
    <details open={validationCase.status !== "Passed" ? true : undefined}>
      <summary
        id={`validation-case-${validationCase.caseId}`}
        data-validation-case-id={validationCase.caseId}
        aria-label={`${validationCase.caseName}: ${validationCase.status}`}
        className="flex cursor-pointer flex-wrap items-center gap-2 px-3 py-2"
      >
        <Badge variant={statusVariant(validationCase.status)}>{validationCase.status}</Badge>
        <span className="text-sm font-medium">{validationCase.caseName}</span>
        <code className="break-all text-xs text-muted-foreground">{validationCase.caseId}</code>
      </summary>

      <div className="space-y-3 border-t border-border px-3 py-3">
        {validationCase.invalidReason ? (
          <p role="alert" className="rounded-md border border-danger/40 bg-danger/10 p-2 text-xs text-danger">
            {validationCase.invalidReason}
          </p>
        ) : null}

        <MetricComparisonTable
          suiteId={suiteId}
          caseId={validationCase.caseId}
          metrics={validationCase.metricComparisons}
        />
        <WarningCodes
          expected={validationCase.expectedWarningCodes}
          actual={validationCase.actualWarningCodes}
        />
      </div>
    </details>
  );
}

function MetricComparisonTable({
  suiteId,
  caseId,
  metrics,
}: {
  suiteId: string;
  caseId: string;
  metrics: ReferenceMetricComparisonDetails[];
}) {
  if (metrics.length === 0) {
    return <p className="text-xs text-muted-foreground">Keine Soll/Ist-Vergleiche.</p>;
  }

  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[42rem] text-xs" aria-label="Soll-Ist-Vergleiche">
        <thead>
          <tr className="border-b border-border text-left text-muted-foreground">
            <th scope="col" className="py-1 pr-3 font-medium">metricName</th>
            <th scope="col" className="py-1 pr-3 font-medium">expected</th>
            <th scope="col" className="py-1 pr-3 font-medium">actual</th>
            <th scope="col" className="py-1 pr-3 font-medium">tolerance</th>
            <th scope="col" className="py-1 pr-3 font-medium">difference</th>
            <th scope="col" className="py-1 font-medium">passed</th>
          </tr>
        </thead>
        <tbody className="font-mono tabular-nums">
          {metrics.map((metric, index) => (
            <tr
              key={`${metric.metricName}-${index}`}
              className="border-b border-border/60 last:border-0"
              data-validation-metric-id={validationMetricTargetId(
                suiteId,
                caseId,
                metric.metricName,
                index,
              )}
              tabIndex={-1}
            >
              <th scope="row" className="max-w-[15rem] break-all py-1 pr-3 text-left font-normal">
                {metric.metricName}
              </th>
              <td className="py-1 pr-3">{valueText(metric.expected)}</td>
              <td className="py-1 pr-3">{valueText(metric.actual)}</td>
              <td className="py-1 pr-3">{valueText(metric.tolerance)}</td>
              <td className="py-1 pr-3">{valueText(metric.difference)}</td>
              <td className="py-1">
                <Badge variant={metric.passed ? "success" : "danger"}>
                  {metric.passed ? "true" : "false"}
                </Badge>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function WarningCodes({ expected, actual }: { expected: string[]; actual: string[] }) {
  const diff = warningCodeDiff(expected, actual);

  return (
    <div
      role={diff.hasMismatch ? "alert" : undefined}
      className={cn(
        "grid gap-2 rounded-md border p-2 text-xs sm:grid-cols-2",
        diff.hasMismatch ? "border-danger/40 bg-danger/10" : "border-border bg-muted/30",
      )}
    >
      <WarningCodeList
        label="expectedWarningCodes"
        codes={expected}
        compareWith={actual}
        missingLabel="Fehlt erwartet"
      />
      <WarningCodeList
        label="actualWarningCodes"
        codes={actual}
        compareWith={expected}
        missingLabel="Unerwartet zusätzlich"
      />
      {diff.hasMismatch ? (
        <p className="text-danger sm:col-span-2">
          Warncode-Abweichung · {diff.missingExpected.length} fehlt erwartet ·{" "}
          {diff.unexpectedActual.length} unerwartet zusätzlich
        </p>
      ) : null}
    </div>
  );
}

function WarningCodeList({
  label,
  codes,
  compareWith,
  missingLabel,
}: {
  label: string;
  codes: string[];
  compareWith: string[];
  missingLabel: string;
}) {
  const unmatched = unmatchedCodeIndexes(codes, compareWith);

  return (
    <div className="space-y-1">
      <p className="font-medium text-muted-foreground">{label}</p>
      {codes.length > 0 ? (
        <div className="flex flex-wrap gap-1">
          {codes.map((code, index) => {
            const mismatched = unmatched.has(index);
            return (
              <span
                key={`${code}-${index}`}
                className="inline-flex flex-wrap items-center gap-1 rounded-md bg-background/80 p-0.5"
              >
                <Badge variant={mismatched ? "danger" : "secondary"}>{code}</Badge>
                {mismatched ? (
                  <span className="pr-1 text-[0.68rem] font-medium text-danger">
                    {missingLabel}
                  </span>
                ) : null}
              </span>
            );
          })}
        </div>
      ) : (
        <span className="text-muted-foreground">keine</span>
      )}
    </div>
  );
}
