import { useEffect, useId, useMemo, useState } from "react";
import {
  Bar,
  BarChart,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
  ListFilter,
  Search,
  Target,
} from "lucide-react";
import type {
  ReferenceMetricComparisonDetails,
  ReferenceValidationCaseDetails,
  ReferenceValidationSuiteDetails,
  ValidationReport,
} from "@/schemas";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useT, tokenLabel } from "@/shared/i18n";
import { cn } from "@/shared/lib/utils";
import {
  focusValidationTarget,
  type ValidationNavigationTarget,
  validationMetricTargetId,
} from "@/shared/lib/validation-navigation";

const STATUS_COLOR: Record<string, string> = {
  Passed: "hsl(var(--success))",
  Failed: "hsl(var(--danger))",
  Invalid: "hsl(var(--warning))",
};

const MATRIX_SUITE_WINDOW = 30;
const MATRIX_CASE_WINDOW = 160;

type MatrixStatusFilter = "all" | "failed-invalid" | "failed" | "invalid" | "passed";

interface MatrixCaseEntry {
  suite: ReferenceValidationSuiteDetails;
  validationCase: ReferenceValidationCaseDetails;
  caseIndex: number;
}

interface MatrixRow {
  suite: ReferenceValidationSuiteDetails;
  cases: MatrixCaseEntry[];
  suiteOnlyMatch: boolean;
}

export interface ValidationFailureEvent {
  id: string;
  category: string;
  label: string;
  suiteId: string;
  suiteName: string;
  target: ValidationNavigationTarget;
}

interface FailureGroup {
  key: string;
  label: string;
  count: number;
  target?: ValidationNavigationTarget;
}

function normalizeText(value: string): string {
  return value.trim().toLowerCase();
}

function containsSearch(value: string | undefined, query: string): boolean {
  return query.length === 0 || normalizeText(value ?? "").includes(query);
}

function isFaultyStatus(status: string): boolean {
  return status === "Failed" || status === "Invalid";
}

function caseMatchesStatus(validationCase: ReferenceValidationCaseDetails, filter: MatrixStatusFilter): boolean {
  if (filter === "failed-invalid") return isFaultyStatus(validationCase.status);
  if (filter === "failed") return validationCase.status === "Failed";
  if (filter === "invalid") return validationCase.status === "Invalid";
  if (filter === "passed") return validationCase.status === "Passed";
  return true;
}

function suiteMatchesStatus(suite: ReferenceValidationSuiteDetails, filter: MatrixStatusFilter): boolean {
  if (filter === "failed-invalid") return isFaultyStatus(suite.status);
  if (filter === "failed") return suite.status === "Failed";
  if (filter === "invalid") return suite.status === "Invalid";
  if (filter === "passed") return suite.status === "Passed";
  return true;
}

function warningCodeDiff(expected: string[], actual: string[]) {
  const countCodes = (codes: string[]) =>
    codes.reduce((counts, code) => {
      const key = normalizeText(code);
      counts.set(key, (counts.get(key) ?? 0) + 1);
      return counts;
    }, new Map<string, number>());

  const unmatchedFrom = (source: string[], compareWith: string[]) => {
    const remaining = countCodes(compareWith);
    return source.filter((code) => {
      const key = normalizeText(code);
      const count = remaining.get(key) ?? 0;
      if (count > 0) {
        remaining.set(key, count - 1);
        return false;
      }
      return true;
    });
  };

  return {
    missingExpected: unmatchedFrom(expected, actual),
    unexpectedActual: unmatchedFrom(actual, expected),
  };
}

function caseHasDeviation(validationCase: ReferenceValidationCaseDetails): boolean {
  const warningDiff = warningCodeDiff(
    validationCase.expectedWarningCodes,
    validationCase.actualWarningCodes,
  );
  return (
    isFaultyStatus(validationCase.status) ||
    validationCase.invalidReason.trim().length > 0 ||
    validationCase.metricComparisons.some((metric) => !metric.passed) ||
    warningDiff.missingExpected.length > 0 ||
    warningDiff.unexpectedActual.length > 0
  );
}

function suiteHasDeviation(suite: ReferenceValidationSuiteDetails): boolean {
  return (
    isFaultyStatus(suite.status) ||
    suite.schemaErrors.length > 0 ||
    suite.cases.some((validationCase) => caseHasDeviation(validationCase))
  );
}

function suiteMatchesSearch(suite: ReferenceValidationSuiteDetails, query: string): boolean {
  return (
    containsSearch(suite.suiteName, query) ||
    containsSearch(suite.suiteId, query) ||
    containsSearch(suite.dataStatus, query) ||
    containsSearch(suite.status, query) ||
    suite.schemaErrors.some((error) => containsSearch(error, query))
  );
}

function caseMatchesSearch(validationCase: ReferenceValidationCaseDetails, query: string): boolean {
  return (
    containsSearch(validationCase.caseName, query) ||
    containsSearch(validationCase.caseId, query) ||
    containsSearch(validationCase.status, query) ||
    containsSearch(validationCase.invalidReason, query) ||
    validationCase.metricComparisons.some((metric) => containsSearch(metric.metricName, query)) ||
    validationCase.expectedWarningCodes.some((code) => containsSearch(code, query)) ||
    validationCase.actualWarningCodes.some((code) => containsSearch(code, query))
  );
}

export function buildValidationMatrixRows(
  suites: ReferenceValidationSuiteDetails[],
  options: { query?: string; statusFilter?: MatrixStatusFilter } = {},
): MatrixRow[] {
  const query = normalizeText(options.query ?? "");
  const statusFilter = options.statusFilter ?? "all";

  return suites
    .map((suite) => {
      const suiteSearchMatch = suiteMatchesSearch(suite, query);
      const suiteStatusMatch = suiteMatchesStatus(suite, statusFilter);
      const cases = suite.cases
        .map((validationCase, caseIndex) => ({ suite, validationCase, caseIndex }))
        .filter(({ validationCase }) => caseMatchesStatus(validationCase, statusFilter))
        .filter(({ validationCase }) => suiteSearchMatch || caseMatchesSearch(validationCase, query));

      return {
        suite,
        cases,
        suiteOnlyMatch: suiteSearchMatch && suiteStatusMatch && cases.length === 0,
      };
    })
    .filter((row) => row.cases.length > 0 || row.suiteOnlyMatch);
}

function addFailureEvent(
  events: ValidationFailureEvent[],
  event: Omit<ValidationFailureEvent, "id">,
) {
  events.push({
    ...event,
    id: `${event.category}:${event.suiteId}:${events.length}`,
  });
}

export function buildValidationFailureEvents(
  suites: ReferenceValidationSuiteDetails[],
): ValidationFailureEvent[] {
  const events: ValidationFailureEvent[] = [];

  suites.forEach((suite) => {
    if (isFaultyStatus(suite.status)) {
      addFailureEvent(events, {
        category: "suite-status",
        label: `Suite ${suite.status}`,
        suiteId: suite.suiteId,
        suiteName: suite.suiteName,
        target: { suiteId: suite.suiteId },
      });
    }

    suite.schemaErrors.forEach((error, index) => {
      addFailureEvent(events, {
        category: "schema",
        label: error,
        suiteId: suite.suiteId,
        suiteName: suite.suiteName,
        target: { suiteId: suite.suiteId },
      });
      events[events.length - 1].id = `schema:${suite.suiteId}:${index}`;
    });

    suite.cases.forEach((validationCase) => {
      if (isFaultyStatus(validationCase.status)) {
        addFailureEvent(events, {
          category: "case-status",
          label: `Case ${validationCase.status}`,
          suiteId: suite.suiteId,
          suiteName: suite.suiteName,
          target: { suiteId: suite.suiteId, caseId: validationCase.caseId },
        });
      }

      if (validationCase.invalidReason.trim().length > 0) {
        addFailureEvent(events, {
          category: "invalid-reason",
          label: validationCase.invalidReason,
          suiteId: suite.suiteId,
          suiteName: suite.suiteName,
          target: { suiteId: suite.suiteId, caseId: validationCase.caseId },
        });
      }

      validationCase.metricComparisons.forEach((metric, metricIndex) => {
        if (metric.passed) return;
        const metricId = validationMetricTargetId(
          suite.suiteId,
          validationCase.caseId,
          metric.metricName,
          metricIndex,
        );
        addFailureEvent(events, {
          category: "failed-metric",
          label: metric.metricName,
          suiteId: suite.suiteId,
          suiteName: suite.suiteName,
          target: { suiteId: suite.suiteId, caseId: validationCase.caseId, metricId },
        });
      });

      const warningDiff = warningCodeDiff(
        validationCase.expectedWarningCodes,
        validationCase.actualWarningCodes,
      );
      warningDiff.missingExpected.forEach((code) => {
        addFailureEvent(events, {
          category: "warning",
          label: `Missing warning: ${code}`,
          suiteId: suite.suiteId,
          suiteName: suite.suiteName,
          target: { suiteId: suite.suiteId, caseId: validationCase.caseId },
        });
      });
      warningDiff.unexpectedActual.forEach((code) => {
        addFailureEvent(events, {
          category: "warning",
          label: `Unexpected warning: ${code}`,
          suiteId: suite.suiteId,
          suiteName: suite.suiteName,
          target: { suiteId: suite.suiteId, caseId: validationCase.caseId },
        });
      });
    });
  });

  return events;
}

function groupFailures(
  events: ValidationFailureEvent[],
  getKey: (event: ValidationFailureEvent) => string,
  getLabel: (event: ValidationFailureEvent) => string = getKey,
): FailureGroup[] {
  const groups = new Map<string, FailureGroup>();

  events.forEach((event) => {
    const key = getKey(event);
    const group = groups.get(key);
    if (group) {
      group.count += 1;
      return;
    }
    groups.set(key, {
      key,
      label: getLabel(event),
      count: 1,
      target: event.target,
    });
  });

  return Array.from(groups.values()).sort(
    (left, right) => right.count - left.count || left.label.localeCompare(right.label),
  );
}

export function summarizeValidationFailures(suites: ReferenceValidationSuiteDetails[]) {
  const events = buildValidationFailureEvents(suites);
  return {
    events,
    topErrors: groupFailures(
      events.filter((event) => event.category !== "failed-metric"),
      (event) => `${event.category}:${event.label}`,
      (event) => event.label,
    ),
    failedMetrics: groupFailures(
      events.filter((event) => event.category === "failed-metric"),
      (event) => event.label,
    ),
    bySuite: groupFailures(events, (event) => event.suiteId, (event) => event.suiteName),
    byCategory: groupFailures(events, (event) => event.category),
  };
}

export function summarizeValidation(
  report: ValidationReport | null | undefined,
  suites: ReferenceValidationSuiteDetails[] = [],
) {
  const cases = [
    ...(report?.results.map((item) => ({ status: item.status })) ?? []),
    ...suites.flatMap((suite) => suite.cases.map((item) => ({ status: item.status }))),
  ];
  const total = cases.length;
  const passed = cases.filter((item) => item.status === "Passed").length;
  const failed = cases.filter((item) => item.status === "Failed").length;
  const invalid = cases.filter((item) => item.status === "Invalid").length;
  return {
    total,
    passed,
    failed,
    invalid,
    passRatePercent: total > 0 ? (passed / total) * 100 : 0,
  };
}

export function ValidationSummaryChart({
  report,
  suites = [],
}: {
  report?: ValidationReport | null;
  suites?: ReferenceValidationSuiteDetails[];
}) {
  const t = useT();
  const summary = summarizeValidation(report, suites);
  const data = [
    { label: tokenLabel(t, "Passed"), value: summary.passed, status: "Passed" },
    { label: tokenLabel(t, "Failed"), value: summary.failed, status: "Failed" },
    { label: tokenLabel(t, "Invalid"), value: summary.invalid, status: "Invalid" },
  ];
  const descriptionId = useId();

  if (summary.total === 0) {
    return <p className="text-sm text-muted-foreground">{t.charts.noData}</p>;
  }

  return (
    <div className="space-y-3">
      <p id={descriptionId} className="sr-only">
        {t.charts.validationSummaryTitle}: {summary.total} {t.validation.cases},{" "}
        {summary.passed} {tokenLabel(t, "Passed")}, {summary.failed} {tokenLabel(t, "Failed")},{" "}
        {summary.invalid} {tokenLabel(t, "Invalid")}.
      </p>
      <dl className="grid gap-2 text-xs sm:grid-cols-4">
        <SummaryItem label={t.validation.cases} value={summary.total} />
        <SummaryItem label={t.charts.passRate} value={`${summary.passRatePercent.toFixed(1)} %`} />
        <SummaryItem label={t.charts.failedCount} value={summary.failed} />
        <SummaryItem label={t.charts.invalidCount} value={summary.invalid} />
      </dl>
      <div aria-hidden aria-describedby={descriptionId} className="h-32">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data} margin={{ top: 4, right: 8, bottom: 4, left: 8 }}>
            <XAxis dataKey="label" tickLine={false} axisLine={false} />
            <YAxis allowDecimals={false} tickLine={false} axisLine={false} />
            <Tooltip />
            <Bar dataKey="value" radius={[3, 3, 0, 0]} isAnimationActive={false}>
              {data.map((item) => (
                <Cell key={item.status} fill={STATUS_COLOR[item.status]} />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>
      {/* sr-only auf einem Block-Wrapper, nicht direkt auf <table> — sonst
          ignoriert das Tabellen-Layout die Klippung und erzeugt Overflow. */}
      <div className="sr-only">
        <table>
          <caption>
            {t.charts.valueTable}: {t.charts.validationSummaryTitle}
          </caption>
          <thead>
            <tr>
              <th scope="col">{t.validation.colStatus}</th>
              <th scope="col">{t.validation.cases}</th>
            </tr>
          </thead>
          <tbody>
            {data.map((item) => (
              <tr key={item.status}>
                <th scope="row">{item.label}</th>
                <td>{item.value}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function SummaryItem({ label, value }: { label: string; value: number | string }) {
  return (
    <div className="rounded-md border border-border bg-muted/20 p-2">
      <dt className="text-muted-foreground">{label}</dt>
      <dd className="font-mono text-lg font-semibold tabular-nums">{value}</dd>
    </div>
  );
}

export function ValidationMatrix({ suites = [] }: { suites?: ReferenceValidationSuiteDetails[] }) {
  const t = useT();
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<MatrixStatusFilter>("all");
  const [suiteOffset, setSuiteOffset] = useState(0);
  const [caseOffset, setCaseOffset] = useState(0);
  const rows = useMemo(
    () => buildValidationMatrixRows(suites, { query, statusFilter }),
    [query, statusFilter, suites],
  );

  useEffect(() => {
    setSuiteOffset(0);
    setCaseOffset(0);
  }, [query, statusFilter]);

  if (suites.length === 0) {
    return <p className="text-sm text-muted-foreground">{t.charts.noData}</p>;
  }

  const maxCaseCount = rows.reduce((max, row) => Math.max(max, row.cases.length), 0);
  const safeSuiteOffset = Math.min(suiteOffset, Math.max(0, rows.length - 1));
  const safeCaseOffset = Math.min(caseOffset, Math.max(0, maxCaseCount - 1));
  const visibleRows = rows.slice(safeSuiteOffset, safeSuiteOffset + MATRIX_SUITE_WINDOW);
  const visibleCaseEnd = Math.min(safeCaseOffset + MATRIX_CASE_WINDOW, maxCaseCount);
  const virtualized = rows.length > MATRIX_SUITE_WINDOW || maxCaseCount > MATRIX_CASE_WINDOW;
  const totalCases = rows.reduce((sum, row) => sum + row.cases.length, 0);
  const visibleCases = visibleRows.reduce(
    (sum, row) => sum + row.cases.slice(safeCaseOffset, visibleCaseEnd).length,
    0,
  );
  const filterOptions: Array<{ id: MatrixStatusFilter; label: string }> = [
    { id: "all", label: t.charts.validationFilterAll },
    { id: "failed-invalid", label: t.charts.validationFilterFailedInvalid },
    { id: "failed", label: tokenLabel(t, "Failed") },
    { id: "invalid", label: tokenLabel(t, "Invalid") },
    { id: "passed", label: tokenLabel(t, "Passed") },
  ];

  return (
    <div className="space-y-3">
      <div className="flex flex-col gap-2 lg:flex-row lg:items-center lg:justify-between">
        <label className="relative block min-w-56 flex-1">
          <span className="sr-only">{t.charts.validationMatrixSearch}</span>
          <Search className="pointer-events-none absolute left-2.5 top-2.5 size-4 text-muted-foreground" />
          <Input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder={t.charts.validationMatrixSearch}
            className="pl-8"
          />
        </label>
        <div className="flex flex-wrap items-center gap-1" role="group" aria-label={t.charts.validationStatusFilter}>
          <ListFilter className="mr-1 size-4 text-muted-foreground" aria-hidden />
          {filterOptions.map((option) => (
            <Button
              key={option.id}
              type="button"
              size="sm"
              variant={statusFilter === option.id ? "default" : "outline"}
              aria-pressed={statusFilter === option.id}
              onClick={() => setStatusFilter(option.id)}
            >
              {option.label}
            </Button>
          ))}
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
        <span>
          {t.charts.validationMatrixShowing(
            visibleRows.length,
            rows.length,
            visibleCases,
            totalCases,
          )}
        </span>
        {virtualized ? (
          <div className="flex flex-wrap items-center gap-2">
            <MatrixWindowControls
              label={t.charts.validationSuiteWindow}
              offset={safeSuiteOffset}
              windowSize={MATRIX_SUITE_WINDOW}
              total={rows.length}
              onOffsetChange={setSuiteOffset}
            />
            <MatrixWindowControls
              label={t.charts.validationCaseWindow}
              offset={safeCaseOffset}
              windowSize={MATRIX_CASE_WINDOW}
              total={maxCaseCount}
              onOffsetChange={setCaseOffset}
            />
          </div>
        ) : null}
      </div>

      {rows.length > 0 ? (
        <div className="overflow-x-auto">
          <table className="min-w-full text-xs" aria-label={t.charts.validationMatrixTitle}>
            <thead>
              <tr className="border-b border-border text-left text-muted-foreground">
                <th className="sticky left-0 z-10 bg-card py-1 pr-3 font-medium">
                  {t.validation.suites}
                </th>
                <th className="py-1 font-medium">{t.validation.cases}</th>
              </tr>
            </thead>
            <tbody>
              {visibleRows.map((row) => (
                <tr key={row.suite.suiteId} className="border-b border-border/60">
                  <th className="sticky left-0 z-10 max-w-64 bg-card py-2 pr-3 text-left font-medium">
                    <button
                      type="button"
                      className="block max-w-64 truncate text-left hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                      title={row.suite.suiteName}
                      onClick={() => focusValidationTarget({ suiteId: row.suite.suiteId })}
                    >
                      {row.suite.suiteName}
                    </button>
                  </th>
                  <td className="py-2">
                    {row.cases.length > 0 ? (
                      <div className="flex flex-wrap gap-1">
                        {row.cases.slice(safeCaseOffset, visibleCaseEnd).map(({ validationCase }) => (
                          <button
                            key={validationCase.caseId}
                            type="button"
                            className={cn(
                              "size-7 rounded-sm border text-[0.65rem] font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                              validationCase.status === "Passed" &&
                                "border-success/40 bg-success/15 text-success hover:bg-success/25",
                              validationCase.status === "Failed" &&
                                "border-danger/40 bg-danger/15 text-danger hover:bg-danger/25",
                              validationCase.status === "Invalid" &&
                                "border-warning/40 bg-warning/20 text-warning-foreground hover:bg-warning/30",
                            )}
                            title={`${row.suite.suiteName} / ${validationCase.caseName}: ${tokenLabel(t, validationCase.status)} (${validationCase.status})`}
                            aria-label={`${row.suite.suiteName} / ${validationCase.caseName}: ${tokenLabel(t, validationCase.status)} (${validationCase.status})`}
                            onClick={() => focusValidationTarget({ suiteId: row.suite.suiteId, caseId: validationCase.caseId })}
                          >
                            {validationCase.status === "Passed"
                              ? "P"
                              : validationCase.status === "Failed"
                                ? "F"
                                : "I"}
                          </button>
                        ))}
                      </div>
                    ) : (
                      <span className="text-muted-foreground">-</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <p className="rounded-md border border-dashed border-border p-3 text-sm text-muted-foreground">
          {t.charts.validationMatrixNoMatches}
        </p>
      )}
    </div>
  );
}

function MatrixWindowControls({
  label,
  offset,
  windowSize,
  total,
  onOffsetChange,
}: {
  label: string;
  offset: number;
  windowSize: number;
  total: number;
  onOffsetChange: (offset: number) => void;
}) {
  const hasPrevious = offset > 0;
  const hasNext = offset + windowSize < total;
  const nextOffset = Math.min(Math.max(0, total - 1), offset + windowSize);
  const previousOffset = Math.max(0, offset - windowSize);

  return (
    <div className="flex items-center gap-1">
      <span className="font-medium">{label}</span>
      <Button
        type="button"
        variant="outline"
        size="icon"
        className="size-7"
        title="Start"
        aria-label={`${label}: Start`}
        disabled={!hasPrevious}
        onClick={() => onOffsetChange(0)}
      >
        <ChevronsLeft className="size-3.5" />
      </Button>
      <Button
        type="button"
        variant="outline"
        size="icon"
        className="size-7"
        title="Zurueck"
        aria-label={`${label}: Zurueck`}
        disabled={!hasPrevious}
        onClick={() => onOffsetChange(previousOffset)}
      >
        <ChevronLeft className="size-3.5" />
      </Button>
      <span className="min-w-24 text-center tabular-nums">
        {total === 0 ? "0-0 / 0" : `${offset + 1}-${Math.min(offset + windowSize, total)} / ${total}`}
      </span>
      <Button
        type="button"
        variant="outline"
        size="icon"
        className="size-7"
        title="Weiter"
        aria-label={`${label}: Weiter`}
        disabled={!hasNext}
        onClick={() => onOffsetChange(nextOffset)}
      >
        <ChevronRight className="size-3.5" />
      </Button>
      <Button
        type="button"
        variant="outline"
        size="icon"
        className="size-7"
        title="Ende"
        aria-label={`${label}: Ende`}
        disabled={!hasNext}
        onClick={() => onOffsetChange(Math.max(0, total - windowSize))}
      >
        <ChevronsRight className="size-3.5" />
      </Button>
    </div>
  );
}

export function ValidationErrorNavigator({
  suites = [],
}: {
  suites?: ReferenceValidationSuiteDetails[];
}) {
  const t = useT();
  const [activeIndex, setActiveIndex] = useState(-1);
  const events = useMemo(() => buildValidationFailureEvents(suites), [suites]);
  const firstFaultySuite = suites.find((suite) => suiteHasDeviation(suite));
  const firstFaultyMetric = events.find((event) => event.category === "failed-metric");

  if (suites.length === 0) {
    return <p className="text-sm text-muted-foreground">{t.charts.noData}</p>;
  }

  if (events.length === 0) {
    return <p className="text-sm text-muted-foreground">{t.charts.validationNoFailures}</p>;
  }

  const navigateTo = (event: ValidationFailureEvent, index?: number) => {
    focusValidationTarget(event.target);
    if (typeof index === "number") setActiveIndex(index);
  };
  const navigateRelative = (direction: -1 | 1) => {
    const nextIndex =
      activeIndex < 0
        ? direction > 0
          ? 0
          : events.length - 1
        : (activeIndex + direction + events.length) % events.length;
    navigateTo(events[nextIndex], nextIndex);
  };

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap gap-2">
        <Button
          type="button"
          size="sm"
          variant="outline"
          disabled={!firstFaultySuite}
          onClick={() => {
            if (firstFaultySuite) focusValidationTarget({ suiteId: firstFaultySuite.suiteId });
          }}
        >
          <Target className="size-4" />
          {t.charts.validationFirstFaultySuite}
        </Button>
        <Button
          type="button"
          size="sm"
          variant="outline"
          disabled={!firstFaultyMetric}
          onClick={() => {
            if (firstFaultyMetric) navigateTo(firstFaultyMetric, events.indexOf(firstFaultyMetric));
          }}
        >
          <Target className="size-4" />
          {t.charts.validationFirstFaultyMetric}
        </Button>
        <Button type="button" size="sm" variant="outline" onClick={() => navigateRelative(-1)}>
          <ChevronLeft className="size-4" />
          {t.charts.validationPreviousError}
        </Button>
        <Button type="button" size="sm" variant="outline" onClick={() => navigateRelative(1)}>
          <ChevronRight className="size-4" />
          {t.charts.validationNextError}
        </Button>
      </div>
      <p className="text-xs text-muted-foreground">
        {activeIndex >= 0
          ? t.charts.validationActiveError(activeIndex + 1, events.length, events[activeIndex].label)
          : t.charts.validationErrorCount(events.length)}
      </p>
    </div>
  );
}

export function ValidationFailureHotspots({
  suites = [],
}: {
  suites?: ReferenceValidationSuiteDetails[];
}) {
  const t = useT();
  const summary = useMemo(() => summarizeValidationFailures(suites), [suites]);

  if (suites.length === 0) {
    return <p className="text-sm text-muted-foreground">{t.charts.noData}</p>;
  }

  if (summary.events.length === 0) {
    return <p className="text-sm text-muted-foreground">{t.charts.validationNoFailures}</p>;
  }

  return (
    <div className="grid gap-3 lg:grid-cols-2">
      <FailureGroupList title={t.charts.validationTopErrors} groups={summary.topErrors.slice(0, 6)} />
      <FailureGroupList
        title={t.charts.validationTopFailedMetrics}
        groups={summary.failedMetrics.slice(0, 6)}
        emptyLabel={t.charts.validationNoFailedMetrics}
      />
      <FailureGroupList title={t.charts.validationFrequencyBySuite} groups={summary.bySuite.slice(0, 8)} />
      <FailureGroupList
        title={t.charts.validationFrequencyByCategory}
        groups={summary.byCategory.slice(0, 8).map((group) => ({
          ...group,
          label: t.charts.validationFailureCategories[group.key] ?? group.label,
        }))}
      />
    </div>
  );
}

function FailureGroupList({
  title,
  groups,
  emptyLabel,
}: {
  title: string;
  groups: FailureGroup[];
  emptyLabel?: string;
}) {
  const max = Math.max(1, ...groups.map((group) => group.count));

  return (
    <section className="space-y-2 rounded-md border border-border bg-muted/20 p-3">
      <h3 className="text-xs font-semibold text-muted-foreground">{title}</h3>
      {groups.length > 0 ? (
        <ul className="space-y-2">
          {groups.map((group) => (
            <li key={group.key} className="space-y-1">
              <button
                type="button"
                className="flex w-full items-center justify-between gap-2 text-left text-xs hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                onClick={() => {
                  if (group.target) focusValidationTarget(group.target);
                }}
              >
                <span className="min-w-0 truncate" title={group.label}>
                  {group.label}
                </span>
                <Badge variant="secondary">{group.count}</Badge>
              </button>
              <div className="h-1.5 rounded-full bg-background">
                <div
                  className="h-1.5 rounded-full bg-primary"
                  style={{ width: `${Math.max(6, (group.count / max) * 100)}%` }}
                  aria-hidden
                />
              </div>
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-xs text-muted-foreground">{emptyLabel ?? "-"}</p>
      )}
    </section>
  );
}

export function ValidationToleranceChart({
  suites = [],
}: {
  suites?: ReferenceValidationSuiteDetails[];
}) {
  const t = useT();
  const metrics = suites.flatMap((suite) =>
    suite.cases.flatMap((validationCase) =>
      validationCase.metricComparisons.map((metric, metricIndex) => ({
        suiteId: suite.suiteId,
        caseId: validationCase.caseId,
        suiteName: suite.suiteName,
        caseName: validationCase.caseName,
        metricIndex,
        metricId: validationMetricTargetId(
          suite.suiteId,
          validationCase.caseId,
          metric.metricName,
          metricIndex,
        ),
        ...metric,
      })),
    ),
  );

  if (metrics.length === 0) {
    return <p className="text-sm text-muted-foreground">{t.charts.noData}</p>;
  }

  return (
    <div className="space-y-3">
      <div className="max-h-[28rem] space-y-2 overflow-y-auto pr-1">
        {metrics.map((metric) => (
          <ToleranceBullet key={metric.metricId} metric={metric} />
        ))}
      </div>
      <table className="w-full text-xs">
        <caption className="sr-only">{t.charts.validationToleranceTitle}</caption>
        <thead>
          <tr className="text-left text-muted-foreground">
            <th className="py-1 pr-2 font-medium">metric</th>
            <th className="py-1 pr-2 font-medium">expected</th>
            <th className="py-1 pr-2 font-medium">actual</th>
            <th className="py-1 pr-2 font-medium">difference</th>
            <th className="py-1 font-medium">tolerance</th>
          </tr>
        </thead>
        <tbody className="font-mono tabular-nums">
          {metrics.map((metric) => (
            <tr key={`${metric.metricId}-table`} className="border-t border-border/60">
              <td className="py-1 pr-2">{metric.metricName}</td>
              <td className="py-1 pr-2">{metric.expected}</td>
              <td className="py-1 pr-2">{metric.actual}</td>
              <td className="py-1 pr-2">{metric.difference}</td>
              <td className="py-1">{metric.tolerance}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function ToleranceBullet({
  metric,
}: {
  metric: ReferenceMetricComparisonDetails & {
    suiteId: string;
    caseId: string;
    suiteName: string;
    caseName: string;
    metricId: string;
  };
}) {
  const tolerance = Math.abs(metric.tolerance);
  const difference = Math.abs(metric.difference);
  const ratio = tolerance === 0 ? (difference === 0 ? 0 : 1) : difference / tolerance;
  const width = Math.min(100, ratio * 100);
  const status = metric.passed ? (ratio >= 0.8 ? "warning" : "success") : "danger";
  const accessibleLabel = `${metric.suiteName} / ${metric.caseName} / ${metric.metricName}: ${
    metric.passed ? "Passed" : "Failed"
  }, expected ${metric.expected}, actual ${metric.actual}, difference ${metric.difference}, tolerance ${
    metric.tolerance
  }`;

  return (
    <button
      type="button"
      className="w-full rounded-md border border-border bg-muted/20 p-2 text-left text-xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
      onClick={() =>
        focusValidationTarget({
          suiteId: metric.suiteId,
          caseId: metric.caseId,
          metricId: metric.metricId,
        })
      }
      title={`${metric.suiteName} / ${metric.caseName} / ${metric.metricName}`}
      aria-label={accessibleLabel}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="min-w-0 truncate font-medium">{metric.metricName}</span>
        <Badge variant={metric.passed ? "success" : "danger"}>
          {metric.passed ? "Passed" : "Failed"}
        </Badge>
      </div>
      <div className="mt-2 h-3 rounded-full bg-background">
        <div
          className={cn(
            "h-3 rounded-full",
            status === "success" && "bg-success",
            status === "warning" && "bg-warning",
            status === "danger" && "bg-danger",
          )}
          style={{ width: `${width}%` }}
          aria-hidden
        />
      </div>
      <div className="mt-1 grid gap-1 font-mono tabular-nums text-muted-foreground sm:grid-cols-4">
        <span>expected {metric.expected}</span>
        <span>actual {metric.actual}</span>
        <span>tolerance {metric.tolerance}</span>
        <span>difference {metric.difference}</span>
      </div>
    </button>
  );
}
