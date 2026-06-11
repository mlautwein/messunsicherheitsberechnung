import { AlertTriangle, Info, OctagonAlert } from "lucide-react";
import type { DomainWarning } from "@/schemas";
import { Badge } from "@/components/ui/badge";
import { EmptyState } from "@/components/EmptyState";
import { strings } from "@/shared/i18n/strings";

/**
 * Zeigt fachliche Domain-Warnungen der Engine, nach Severity gestaffelt.
 * Die Warnungen kommen ausschliesslich aus `result.warnings` — die UI ERZEUGT
 * keine Warnungen und kennt keine Schwellenwerte (docs/15, Abschnitt 8.3).
 */
interface WarningPanelProps {
  warnings: DomainWarning[];
}

const severityMeta = {
  Error: { variant: "danger" as const, Icon: OctagonAlert },
  Warning: { variant: "warning" as const, Icon: AlertTriangle },
  Info: { variant: "info" as const, Icon: Info },
};

export function WarningPanel({ warnings }: WarningPanelProps) {
  if (warnings.length === 0) {
    return <EmptyState title={strings.shell.warningsEmpty} />;
  }

  return (
    <ul className="divide-y divide-border">
      {warnings.map((w, i) => {
        const meta = severityMeta[w.severity] ?? severityMeta.Info;
        const Icon = meta.Icon;
        return (
          <li key={`${w.code}-${i}`} className="flex items-start gap-3 py-2.5">
            <Icon className="mt-0.5 size-4 shrink-0 text-muted-foreground" aria-hidden />
            <div className="min-w-0 space-y-1">
              <div className="flex items-center gap-2">
                <Badge variant={meta.variant}>{w.severity}</Badge>
                <code className="text-xs text-muted-foreground">{w.code}</code>
              </div>
              <p className="text-sm text-foreground">{w.message}</p>
            </div>
          </li>
        );
      })}
    </ul>
  );
}
