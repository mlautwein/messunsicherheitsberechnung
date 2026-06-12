import { FolderOpen, PlayCircle } from "lucide-react";
import type { ReferenceValidationReportLite, ReferenceValidationSuiteDetails } from "@/schemas";
import { Badge, type BadgeProps } from "@/components/ui/badge";
import { EmptyState } from "@/components/EmptyState";
import { ReferenceValidationSuitesView } from "@/components/ReferenceValidationSuitesView";

/**
 * Zeigt Aggregat und Detaildaten der Referenzvalidierung aus der Engine-Antwort.
 * Alle Suiten, Faelle, Soll/Ist-Werte und Warncodes werden unveraendert gerendert.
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
  if (!report) {
    if (!referenceDir) {
      return (
        <EmptyState
          icon={FolderOpen}
          title="Kein Referenzordner gewaehlt"
          description="Ohne Referenzordner laeuft nur die Inline-Validierung des geladenen Projekts."
          className="p-6"
        />
      );
    }

    return (
      <EmptyState
        icon={PlayCircle}
        title="Referenzvalidierung nicht ausgefuehrt"
        description="Starte die Validierung, um Ergebnisse aus dem gewaehlten Referenzordner zu sehen."
        className="p-6"
      />
    );
  }

  const suiteDetails = suites ?? [];

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-3">
        <Badge variant={STATUS_VARIANT[report.status] ?? "secondary"}>{report.status}</Badge>
        <span className="text-sm">
          <span className="font-semibold">{report.suiteCount}</span> Suiten ·{" "}
          <span className="font-semibold">{report.caseCount}</span> Faelle
        </span>
      </div>

      {referenceDir ? (
        <p className="break-all text-xs text-muted-foreground">
          Verzeichnis: <span className="font-mono">{referenceDir}</span>
        </p>
      ) : null}

      <ReferenceValidationSuitesView suites={suiteDetails} reportedSuiteCount={report.suiteCount} />
    </div>
  );
}
