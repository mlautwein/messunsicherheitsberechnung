import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { statusClassNames } from "@/design-system/tokens";
import { cn } from "@/shared/lib/utils";

export type MetricTone =
  | "default"
  | "info"
  | "warning"
  | "danger"
  | "error"
  | "success"
  | "neutral"
  | "stale"
  | "disconnected"
  | "pending";

interface MetricCardProps {
  label: string;
  /**
   * Bereits darstellungsfertiger Wert als String. Die Karte FORMATIERT NICHT
   * neu — der Aufrufer liefert den Engine-Wert (lokalisiert oder verbatim).
   */
  value: string;
  unit?: string;
  hint?: string;
  secondary?: string;
  tone?: MetricTone;
  className?: string;
  /** Optionale Größenanpassung des Werts (z. B. text-lg für lange Texte). */
  valueClassName?: string;
}

const toneRing: Record<MetricTone, string> = {
  default: "",
  info: statusClassNames.info.metricBorder,
  warning: statusClassNames.warning.metricBorder,
  danger: statusClassNames.error.metricBorder,
  error: statusClassNames.error.metricBorder,
  success: statusClassNames.success.metricBorder,
  neutral: statusClassNames.neutral.metricBorder,
  stale: statusClassNames.stale.metricBorder,
  disconnected: statusClassNames.disconnected.metricBorder,
  pending: statusClassNames.pending.metricBorder,
};

/** Eine Kennzahl. Reine Anzeige — keine Berechnung, keine Umformatierung. */
export function MetricCard({
  label,
  value,
  unit,
  hint,
  secondary,
  tone = "default",
  className,
  valueClassName,
}: MetricCardProps) {
  return (
    <Card className={cn(tone !== "default" && "border-l-4", toneRing[tone], className)}>
      <CardHeader className="pb-1">
        <CardTitle className="break-words text-xs font-medium uppercase tracking-wide text-muted-foreground">
          {label}
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="flex items-baseline gap-1.5">
          <span
            className={cn(
              "min-w-0 break-words font-mono text-2xl font-semibold tabular-nums",
              valueClassName,
            )}
          >
            {value}
          </span>
          {unit ? <span className="text-sm text-muted-foreground">{unit}</span> : null}
        </div>
        {secondary ? <p className="mt-1 font-mono text-sm text-muted-foreground">{secondary}</p> : null}
        {hint ? <p className="mt-1 text-xs text-muted-foreground">{hint}</p> : null}
      </CardContent>
    </Card>
  );
}
