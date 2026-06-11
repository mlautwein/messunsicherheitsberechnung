import { Info } from "lucide-react";
import type { ReferenceValidationReportLite, ReferenceValidationSuiteDetails } from "@/schemas";
import { Badge, type BadgeProps } from "@/components/ui/badge";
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
    return (
      <p className="text-sm text-muted-foreground">
        Keine Referenzvalidierung ausgefuehrt (kein Referenzverzeichnis angegeben).
      </p>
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

      <div className="flex items-start gap-2 rounded-md border border-info/40 bg-info/10 p-2 text-xs">
        <Info className="mt-0.5 size-3.5 shrink-0 text-info" aria-hidden />
        <div className="space-y-1">
          <p className="font-medium">Zusammensetzung des Referenzsatzes</p>
          <p>
            Der Referenzsatz umfasst <strong>oeffentliche Referenzfaelle</strong> (Nordtest
            TR 537), <strong>hand-berechnete</strong> Faelle und <strong>Dummy</strong>-Suiten.
          </p>
        </div>
      </div>

      <ReferenceValidationSuitesView suites={suiteDetails} />
    </div>
  );
}
