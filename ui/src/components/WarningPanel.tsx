import { AlertTriangle, Info, Lightbulb, OctagonAlert } from "lucide-react";
import type { DomainWarning } from "@/schemas";
import { Badge } from "@/components/ui/badge";
import { EmptyState } from "@/components/EmptyState";
import { useT } from "@/shared/i18n";

/**
 * Zeigt fachliche Domain-Warnungen der Engine, nach Severity gestaffelt.
 * Die Warnungen kommen ausschließlich aus `result.warnings` — die UI ERZEUGT
 * keine Warnungen und kennt keine Schwellenwerte (docs/15, Abschnitt 8.3).
 *
 * Der Engine-Text bleibt VERBATIM sichtbar; bekannte Warncodes erhalten
 * zusätzlich eine klar abgesetzte UI-Empfehlung (docs/17 §3.5 — Zusatz,
 * nie Ersatz).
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
  const t = useT();

  if (warnings.length === 0) {
    return <EmptyState title={t.shell.warningsEmpty} />;
  }

  return (
    <ul className="divide-y divide-border">
      {warnings.map((w, i) => {
        const meta = severityMeta[w.severity] ?? severityMeta.Info;
        const Icon = meta.Icon;
        const recommendation = warningRecommendation(t, w.code);
        return (
          <li
            key={`${w.code}-${i}`}
            role={w.severity === "Error" ? "alert" : undefined}
            className="flex items-start gap-3 py-2.5"
          >
            <Icon className="mt-0.5 size-4 shrink-0 text-muted-foreground" aria-hidden />
            <div className="min-w-0 space-y-1">
              <div className="flex items-center gap-2">
                <Badge variant={meta.variant}>{w.severity}</Badge>
                <code className="text-xs text-muted-foreground">{w.code}</code>
              </div>
              {/* Engine-Text verbatim (docs/15 §8.2). */}
              <p className="text-sm text-foreground">{w.message}</p>
              {recommendation ? (
                <p className="flex items-start gap-1.5 text-xs text-muted-foreground">
                  <Lightbulb className="mt-0.5 size-3.5 shrink-0 text-info" aria-hidden />
                  <span>
                    <span className="font-medium">{`${t.common.recommendation}: `}</span>
                    {recommendation}
                  </span>
                </p>
              ) : null}
            </div>
          </li>
        );
      })}
    </ul>
  );
}

function warningRecommendation(t: ReturnType<typeof useT>, code: string): string | undefined {
  const exact = t.warnings.recommendations[code];
  if (exact) return exact;
  const prefix = code.split(".")[0];
  const prefixRecommendations: Record<string, string> = t.warnings.prefixRecommendations;
  return prefixRecommendations[prefix];
}
