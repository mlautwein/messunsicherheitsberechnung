import { ShieldCheck } from "lucide-react";
import type { ValidationReport } from "@/schemas";
import { Badge } from "@/components/ui/badge";
import { EmptyState } from "@/components/EmptyState";

/**
 * Validierungslauf-Ansicht. Phase 2.1: Statuskopf + Leerzustand.
 * Pass/Fail kommt ausschliesslich aus dem Engine-Report; die UI bewertet nichts.
 */
interface ValidationRunViewProps {
  report?: ValidationReport | null;
}

const statusVariant = {
  Passed: "success" as const,
  Failed: "danger" as const,
  Invalid: "warning" as const,
};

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

  return (
    <div className="space-y-2">
      <div className="flex items-center gap-2">
        <Badge variant={statusVariant[report.status] ?? "warning"}>{report.status}</Badge>
        {report.suiteName ? <span className="text-sm text-muted-foreground">{report.suiteName}</span> : null}
      </div>
      <p className="text-sm text-muted-foreground">
        {report.results.length} Faelle geprueft.
      </p>
    </div>
  );
}
