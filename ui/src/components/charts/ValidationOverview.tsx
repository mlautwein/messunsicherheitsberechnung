/**
 * Validierungs-Matrix (docs/17 §6.3 V4): Suiten × Fälle als Statuszellen.
 * Datenbasis sind ausschließlich die vorhandenen Engine-Details; Status-Tokens
 * werden nur als Anzeige-Label lokalisiert, der Originaltoken bleibt im
 * Tooltip sichtbar (docs/17 §5.4).
 */
import type { ReferenceValidationSuiteDetails } from "@/schemas";
import { useT, tokenLabel } from "@/shared/i18n";
import { cn } from "@/shared/lib/utils";

const STATUS_CELL: Record<string, string> = {
  Passed: "bg-success",
  Failed: "bg-danger",
  Invalid: "bg-warning",
};

const STATUS_TEXT: Record<string, string> = {
  Passed: "text-success-foreground",
  Failed: "text-danger-foreground",
  Invalid: "text-warning-foreground",
};

function statusAbbreviation(status: string): string {
  if (status === "Passed") return "P";
  if (status === "Failed") return "F";
  if (status === "Invalid") return "I";
  return "?";
}

export function ValidationOverview({ suites }: { suites: ReferenceValidationSuiteDetails[] }) {
  const t = useT();

  if (suites.length === 0) {
    return <p className="text-sm text-muted-foreground">{t.charts.noData}</p>;
  }

  return (
    <div className="space-y-2">
      {suites.map((suite) => (
        <div key={suite.suiteId} className="flex items-center gap-2 text-sm">
          <span
            className={cn(
              "size-2.5 shrink-0 rounded-full",
              STATUS_CELL[suite.status] ?? "bg-muted-foreground",
            )}
            title={`${tokenLabel(t, suite.status)} (${suite.status})`}
            aria-hidden
          />
          <span className="min-w-0 flex-1 truncate" title={suite.suiteName}>
            {suite.suiteName}
          </span>
          <span className="shrink-0 text-xs text-muted-foreground">
            {tokenLabel(t, suite.status)}
          </span>
          <span className="flex shrink-0 items-center gap-1" role="img" aria-label={suite.cases
            .map((c) => `${c.caseName}: ${tokenLabel(t, c.status)}`)
            .join(", ")}>
            {suite.cases.map((caseDetails) => (
              <span
                key={caseDetails.caseId}
                className={cn(
                  "inline-flex size-5 items-center justify-center rounded-sm text-[0.65rem] font-semibold",
                  STATUS_CELL[caseDetails.status] ?? "bg-muted-foreground",
                  STATUS_TEXT[caseDetails.status] ?? "text-background",
                )}
                title={`${caseDetails.caseName}: ${tokenLabel(t, caseDetails.status)} (${caseDetails.status})`}
              >
                {statusAbbreviation(caseDetails.status)}
              </span>
            ))}
          </span>
        </div>
      ))}
    </div>
  );
}
