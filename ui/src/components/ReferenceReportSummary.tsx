import { FolderOpen, PlayCircle } from "lucide-react";
import type { ReferenceValidationReportLite, ReferenceValidationSuiteDetails } from "@/schemas";
import { Badge, type BadgeProps } from "@/components/ui/badge";
import { EmptyState } from "@/components/EmptyState";
import { ReferenceValidationSuitesView } from "@/components/ReferenceValidationSuitesView";
import { useT, tokenLabel } from "@/shared/i18n";

/**
 * Zeigt Aggregat und Detaildaten der Referenzvalidierung aus der Engine-Antwort.
 * Alle Suiten, Fälle, Soll/Ist-Werte und Warncodes werden unverändert gerendert.
 * Status-Tokens werden nur als Anzeige-Label lokalisiert; der Originaltoken
 * bleibt im title-Attribut sichtbar (docs/17 §5.4).
 */
interface ReferenceReportSummaryProps {
  report?: ReferenceValidationReportLite | null;
  suites?: ReferenceValidationSuiteDetails[] | null;
  referenceDir?: string | null;
}

const STATUS_VARIANT: Record<string, NonNullable<BadgeProps["variant"]>> = {
  Passed: "success",
  Failed: "danger",
  Invalid: "warning",
};

export function ReferenceReportSummary({ report, suites, referenceDir }: ReferenceReportSummaryProps) {
  const t = useT();

  if (!report) {
    if (!referenceDir) {
      return (
        <EmptyState
          icon={FolderOpen}
          title={t.validation.noReferenceDirTitle}
          description={t.validation.noReferenceDirHint}
          className="p-6"
        />
      );
    }

    return (
      <EmptyState
        icon={PlayCircle}
        title={t.validation.notRunTitle}
        description={t.validation.notRunHint}
        className="p-6"
      />
    );
  }

  const suiteDetails = suites ?? [];

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-3">
        <Badge variant={STATUS_VARIANT[report.status] ?? "secondary"} title={report.status}>
          {tokenLabel(t, report.status)}
        </Badge>
        <span className="text-sm">
          <span className="font-semibold">{report.suiteCount}</span> {t.validation.suites} ·{" "}
          <span className="font-semibold">{report.caseCount}</span> {t.validation.cases}
        </span>
      </div>

      {referenceDir ? (
        <p className="break-all text-xs text-muted-foreground">
          {t.validation.directory}: <span className="font-mono">{referenceDir}</span>
        </p>
      ) : null}

      <ReferenceValidationSuitesView suites={suiteDetails} reportedSuiteCount={report.suiteCount} />
    </div>
  );
}
