import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { cn } from "@/shared/lib/utils";

export type MetricTone = "default" | "info" | "warning" | "danger" | "success";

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
}

const toneRing: Record<MetricTone, string> = {
  default: "",
  info: "border-l-4 border-l-info",
  warning: "border-l-4 border-l-warning",
  danger: "border-l-4 border-l-danger",
  success: "border-l-4 border-l-success",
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
}: MetricCardProps) {
  return (
    <Card className={cn(toneRing[tone], className)}>
      <CardHeader className="pb-1">
        <CardTitle className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
          {label}
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="flex items-baseline gap-1.5">
          <span className="min-w-0 break-words font-mono text-2xl font-semibold tabular-nums">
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
