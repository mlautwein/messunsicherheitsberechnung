import type {
  ReferenceMetricComparisonDetails,
  ReferenceValidationCaseDetails,
  ReferenceValidationSuiteDetails,
} from "@/schemas";
import { Badge, type BadgeProps } from "@/components/ui/badge";
import { cn } from "@/shared/lib/utils";

interface ReferenceValidationSuitesViewProps {
  suites?: ReferenceValidationSuiteDetails[] | null;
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

function hasCode(codes: string[], code: string): boolean {
  return codes.some((item) => item.toLowerCase() === code.toLowerCase());
}

function sameCodes(expected: string[], actual: string[]): boolean {
  return (
    expected.length === actual.length &&
    expected.every((code) => hasCode(actual, code)) &&
    actual.every((code) => hasCode(expected, code))
  );
}

export function ReferenceValidationSuitesView({ suites }: ReferenceValidationSuitesViewProps) {
  const items = suites ?? [];
  if (items.length === 0) return null;

  return (
    <div className="space-y-3" aria-label="Referenzsuiten">
      {items.map((suite) => (
        <ReferenceSuite key={suite.suiteId} suite={suite} />
      ))}
    </div>
  );
}

function ReferenceSuite({ suite }: { suite: ReferenceValidationSuiteDetails }) {
  const schemaErrors = suite.schemaErrors ?? [];

  return (
    <section className="rounded-md border border-border bg-card">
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
        <div className="border-b border-danger/30 bg-danger/10 p-3 text-xs">
          <p className="font-medium text-danger">Schema-Fehler</p>
          <ul className="mt-1 list-disc pl-4 text-danger">
            {schemaErrors.map((error, index) => (
              <li key={`${suite.suiteId}-schema-${index}`}>{error}</li>
            ))}
          </ul>
        </div>
      ) : null}

      {suite.cases.length > 0 ? (
        <ul className="divide-y divide-border">
          {suite.cases.map((validationCase) => (
            <li key={validationCase.caseId}>
              <ReferenceCase validationCase={validationCase} />
            </li>
          ))}
        </ul>
      ) : null}
    </section>
  );
}

function ReferenceCase({ validationCase }: { validationCase: ReferenceValidationCaseDetails }) {
  return (
    <details open>
      <summary className="flex cursor-pointer flex-wrap items-center gap-2 px-3 py-2">
        <Badge variant={statusVariant(validationCase.status)}>{validationCase.status}</Badge>
        <span className="text-sm font-medium">{validationCase.caseName}</span>
        <code className="break-all text-xs text-muted-foreground">{validationCase.caseId}</code>
      </summary>

      <div className="space-y-3 border-t border-border px-3 py-3">
        {validationCase.invalidReason ? (
          <p className="rounded-md border border-danger/40 bg-danger/10 p-2 text-xs text-danger">
            {validationCase.invalidReason}
          </p>
        ) : null}

        <MetricComparisonTable metrics={validationCase.metricComparisons} />
        <WarningCodes
          expected={validationCase.expectedWarningCodes}
          actual={validationCase.actualWarningCodes}
        />
      </div>
    </details>
  );
}

function MetricComparisonTable({ metrics }: { metrics: ReferenceMetricComparisonDetails[] }) {
  if (metrics.length === 0) {
    return <p className="text-xs text-muted-foreground">Keine Soll/Ist-Vergleiche.</p>;
  }

  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[42rem] text-xs" aria-label="Soll-Ist-Vergleiche">
        <thead>
          <tr className="border-b border-border text-left text-muted-foreground">
            <th className="py-1 pr-3 font-medium">metricName</th>
            <th className="py-1 pr-3 font-medium">expected</th>
            <th className="py-1 pr-3 font-medium">actual</th>
            <th className="py-1 pr-3 font-medium">tolerance</th>
            <th className="py-1 pr-3 font-medium">difference</th>
            <th className="py-1 font-medium">passed</th>
          </tr>
        </thead>
        <tbody className="font-mono tabular-nums">
          {metrics.map((metric, index) => (
            <tr key={`${metric.metricName}-${index}`} className="border-b border-border/60 last:border-0">
              <td className="max-w-[15rem] break-all py-1 pr-3">{metric.metricName}</td>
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
  const mismatch = !sameCodes(expected, actual);

  return (
    <div
      className={cn(
        "grid gap-2 rounded-md border p-2 text-xs sm:grid-cols-2",
        mismatch ? "border-danger/40 bg-danger/10" : "border-border bg-muted/30",
      )}
    >
      <WarningCodeList
        label="expectedWarningCodes"
        codes={expected}
        compareWith={actual}
        mismatchVariant="danger"
      />
      <WarningCodeList
        label="actualWarningCodes"
        codes={actual}
        compareWith={expected}
        mismatchVariant="danger"
      />
      {mismatch ? <p className="text-danger sm:col-span-2">Warncode-Abweichung</p> : null}
    </div>
  );
}

function WarningCodeList({
  label,
  codes,
  compareWith,
  mismatchVariant,
}: {
  label: string;
  codes: string[];
  compareWith: string[];
  mismatchVariant: NonNullable<BadgeProps["variant"]>;
}) {
  return (
    <div className="space-y-1">
      <p className="font-medium text-muted-foreground">{label}</p>
      {codes.length > 0 ? (
        <div className="flex flex-wrap gap-1">
          {codes.map((code) => {
            const mismatched = !hasCode(compareWith, code);
            return (
              <Badge key={code} variant={mismatched ? mismatchVariant : "secondary"}>
                {code}
              </Badge>
            );
          })}
        </div>
      ) : (
        <span className="text-muted-foreground">keine</span>
      )}
    </div>
  );
}
