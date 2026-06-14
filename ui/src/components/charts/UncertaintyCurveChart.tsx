/**
 * u(c)-Kurve (Top-down).
 *
 * Datenquelle ist ausschliesslich die Engine-Antwort von
 * `uncertainty:evaluate-curve` (points[], crossoverPoint?). Die UI sortiert und
 * formatiert nur fuer die Anzeige; es wird NICHTS gerechnet und kein Crossover
 * im Frontend bestimmt.
 */
import { memo, useId, useMemo } from "react";
import {
  CartesianGrid,
  Line,
  LineChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { useT } from "@/shared/i18n";
import { formatNumber } from "@/shared/lib/number-format";
import type { UncertaintyCurveCrossover, UncertaintyCurvePoint } from "@/schemas";

interface CurveChartProps {
  points: UncertaintyCurvePoint[];
  crossover?: UncertaintyCurveCrossover | null;
  unit: string;
  locale: string;
  height?: number;
}

const ABSOLUTE_COLOR = "hsl(var(--primary))";
const RELATIVE_COLOR = "hsl(var(--warning))";

export const UncertaintyCurveChart = memo(function UncertaintyCurveChart({
  points,
  crossover,
  unit,
  locale,
  height = 280,
}: CurveChartProps) {
  const t = useT();
  const descriptionId = useId();

  const data = useMemo(
    () =>
      points.map((p) => ({
        x: p.x,
        expanded: p.expandedUncertainty,
        relative: p.relativeUncertaintyPercent,
        combined: p.combinedStandardUncertainty,
      })),
    [points],
  );

  const description = useMemo(
    () =>
      points
        .map(
          (p) =>
            `${t.analysis.curve.axisX} ${formatNumber(p.x, locale, { maximumFractionDigits: 4 })} ${unit}: ` +
            `${t.analysis.curve.axisAbsolute} ${formatNumber(p.expandedUncertainty, locale, { maximumFractionDigits: 4 })} ${unit}, ` +
            `${t.analysis.curve.axisRelative} ${
              p.relativeUncertaintyPercent === null
                ? t.common.dash
                : formatNumber(p.relativeUncertaintyPercent, locale, { maximumFractionDigits: 2 })
            } %`,
        )
        .join("; "),
    [locale, points, t, unit],
  );

  if (points.length === 0) {
    return <p className="text-sm text-muted-foreground">{t.analysis.curve.emptyHint}</p>;
  }

  return (
    <div className="space-y-2">
      <p id={descriptionId} className="sr-only">
        {t.analysis.curve.title}: {description}
      </p>
      <div aria-hidden aria-describedby={descriptionId} className="w-full" style={{ height }}>
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={data} margin={{ top: 8, right: 16, bottom: 16, left: 8 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
            <XAxis
              dataKey="x"
              type="number"
              domain={["dataMin", "dataMax"]}
              tick={{ fontSize: 11 }}
              tickFormatter={(value: number) => formatNumber(value, locale, { maximumFractionDigits: 2 })}
              tickLine={false}
            />
            <YAxis
              yAxisId="left"
              tick={{ fontSize: 11, fill: ABSOLUTE_COLOR }}
              tickFormatter={(value: number) => formatNumber(value, locale, { maximumFractionDigits: 3 })}
              tickLine={false}
              axisLine={false}
              width={56}
            />
            <YAxis
              yAxisId="right"
              orientation="right"
              tick={{ fontSize: 11, fill: RELATIVE_COLOR }}
              tickFormatter={(value: number) => `${formatNumber(value, locale, { maximumFractionDigits: 1 })}`}
              tickLine={false}
              axisLine={false}
              width={48}
            />
            <Tooltip content={<CurveTooltip unit={unit} locale={locale} />} />
            {crossover ? (
              <ReferenceLine
                yAxisId="left"
                x={crossover.x}
                stroke="hsl(var(--info))"
                strokeDasharray="4 2"
                ifOverflow="extendDomain"
                label={{ value: t.analysis.curve.crossoverShort, fontSize: 10, position: "top", fill: "hsl(var(--info))" }}
              />
            ) : null}
            <Line
              yAxisId="left"
              type="monotone"
              dataKey="expanded"
              name={t.analysis.curve.axisAbsolute}
              stroke={ABSOLUTE_COLOR}
              dot={false}
              isAnimationActive={false}
            />
            <Line
              yAxisId="right"
              type="monotone"
              dataKey="relative"
              name={t.analysis.curve.axisRelative}
              stroke={RELATIVE_COLOR}
              dot={false}
              connectNulls={false}
              isAnimationActive={false}
            />
          </LineChart>
        </ResponsiveContainer>
      </div>

      <div className="flex flex-wrap gap-x-3 gap-y-1 text-xs text-muted-foreground">
        <span className="inline-flex items-center gap-1">
          <span className="size-2 rounded-sm" style={{ backgroundColor: ABSOLUTE_COLOR }} aria-hidden />
          {t.analysis.curve.axisAbsolute} ({unit})
        </span>
        <span className="inline-flex items-center gap-1">
          <span className="size-2 rounded-sm" style={{ backgroundColor: RELATIVE_COLOR }} aria-hidden />
          {t.analysis.curve.axisRelative} (%)
        </span>
      </div>
    </div>
  );
});

function CurveTooltip({
  active,
  payload,
  unit,
  locale,
}: {
  active?: boolean;
  payload?: Array<{ payload?: { x: number; expanded: number; relative: number | null; combined: number } }>;
  unit: string;
  locale: string;
}) {
  const t = useT();
  if (!active || !payload || payload.length === 0) return null;
  const entry = payload[0]?.payload;
  if (!entry) return null;

  return (
    <div className="space-y-1 rounded-md border border-border bg-card px-2.5 py-1.5 text-xs shadow-sm">
      <p className="font-medium">
        {t.analysis.curve.axisX}: <span className="font-mono tabular-nums">{formatNumber(entry.x, locale, { maximumFractionDigits: 4 })} {unit}</span>
      </p>
      <p className="text-muted-foreground">
        {t.analysis.curve.combined}:{" "}
        <span className="font-mono tabular-nums text-foreground">
          {formatNumber(entry.combined, locale, { maximumFractionDigits: 4 })} {unit}
        </span>
      </p>
      <p className="text-muted-foreground">
        {t.analysis.curve.axisAbsolute}:{" "}
        <span className="font-mono tabular-nums text-foreground">
          {formatNumber(entry.expanded, locale, { maximumFractionDigits: 4 })} {unit}
        </span>
      </p>
      <p className="text-muted-foreground">
        {t.analysis.curve.axisRelative}:{" "}
        <span className="font-mono tabular-nums text-foreground">
          {entry.relative === null ? t.common.dash : `${formatNumber(entry.relative, locale, { maximumFractionDigits: 2 })} %`}
        </span>
      </p>
    </div>
  );
}
