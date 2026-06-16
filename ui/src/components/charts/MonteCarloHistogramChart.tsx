/**
 * Monte-Carlo-Histogramm (Welle 3).
 *
 * Datenquelle ist ausschliesslich das von der Engine gelieferte Histogramm
 * (MonteCarloRunResponse.histogram). Die UI formatiert/visualisiert nur; es
 * werden keine Bins im Frontend gebildet und nichts aggregiert.
 */
import { memo, useId, useMemo } from "react";
import { Bar, BarChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import type { MonteCarloHistogramBin } from "@/schemas";
import { useSettingsStore } from "@/stores/settings-store";
import { formatNumber } from "@/shared/lib/number-format";
import { useT } from "@/shared/i18n";

export const MonteCarloHistogramChart = memo(function MonteCarloHistogramChart({
  bins,
  unit,
  height = 240,
}: {
  bins: MonteCarloHistogramBin[];
  unit: string;
  height?: number;
}) {
  const t = useT();
  const locale = useSettingsStore((s) => s.locale);
  const fmt = (n: number, digits = 4) => formatNumber(n, locale, { maximumFractionDigits: digits });

  const data = useMemo(
    () =>
      bins.map((b, i) => ({
        key: i,
        midpoint: (b.lowerBound + b.upperBound) / 2,
        midpointLabel: fmt((b.lowerBound + b.upperBound) / 2, 3),
        frequency: b.frequency,
        lower: b.lowerBound,
        upper: b.upperBound,
      })),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [bins, locale],
  );
  const descriptionId = useId();

  if (bins.length === 0) {
    return <p className="text-sm text-muted-foreground">{t.gum.mc.histogram.empty}</p>;
  }

  return (
    <div className="space-y-2">
      <p id={descriptionId} className="sr-only">
        {t.gum.mc.histogram.title}: {bins.length} {t.gum.mc.histogram.binsLabel}
      </p>
      <div aria-hidden aria-describedby={descriptionId} className="w-full" style={{ height }}>
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data} margin={{ top: 4, right: 12, bottom: 4, left: 8 }}>
            <XAxis
              dataKey="midpointLabel"
              tick={{ fontSize: 10 }}
              tickLine={false}
              axisLine={false}
              interval="preserveStartEnd"
              minTickGap={24}
            />
            <YAxis tick={{ fontSize: 10 }} tickLine={false} axisLine={false} width={48} />
            <Tooltip content={<HistogramTooltip unit={unit} fmt={fmt} />} cursor={{ fill: "hsl(var(--muted))" }} />
            <Bar dataKey="frequency" fill="hsl(var(--primary))" isAnimationActive={false} />
          </BarChart>
        </ResponsiveContainer>
      </div>
      <p className="text-[0.7rem] leading-snug text-muted-foreground">{t.gum.mc.histogram.note}</p>
    </div>
  );
});

function HistogramTooltip({
  active,
  payload,
  unit,
  fmt,
}: {
  active?: boolean;
  payload?: Array<{ payload?: { lower: number; upper: number; frequency: number } }>;
  unit: string;
  fmt: (n: number, digits?: number) => string;
}) {
  const t = useT();
  if (!active || !payload || payload.length === 0) return null;
  const bin = payload[0]?.payload;
  if (!bin) return null;
  return (
    <div className="space-y-1 rounded-md border border-border bg-card px-2.5 py-1.5 text-xs shadow-sm">
      <p className="font-mono">
        [{fmt(bin.lower, 3)}, {fmt(bin.upper, 3)}) {unit}
      </p>
      <p className="text-muted-foreground">
        {t.gum.mc.histogram.frequency}:{" "}
        <span className="font-mono tabular-nums text-foreground">{bin.frequency}</span>
      </p>
    </div>
  );
}
