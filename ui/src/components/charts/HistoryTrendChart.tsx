/**
 * Trenddiagramm der lokalen Berechnungshistorie.
 *
 * Datenquelle ist ausschliesslich die lokale Historie (history-store), die nur
 * Engine-Werte enthaelt. Die UI ordnet chronologisch und formatiert; es wird
 * nichts gerechnet. Reine Komfort-/Analyseansicht, kein Audit-Bestandteil.
 */
import { memo, useId, useMemo } from "react";
import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { useT } from "@/shared/i18n";
import { formatNumber } from "@/shared/lib/number-format";
import type { CalculationHistoryEntry } from "@/stores/history-store";

const EXPANDED_COLOR = "hsl(var(--primary))";
const RELATIVE_COLOR = "hsl(var(--warning))";

export const HistoryTrendChart = memo(function HistoryTrendChart({
  entries,
  locale,
  height = 200,
}: {
  /** Historieneintraege, neueste zuerst (wie im Store gehalten). */
  entries: CalculationHistoryEntry[];
  locale: string;
  height?: number;
}) {
  const t = useT();
  const descriptionId = useId();

  // Chronologisch (aelteste links) fuer einen lesbaren Trend.
  const data = useMemo(
    () =>
      [...entries].reverse().map((entry, index) => ({
        n: index + 1,
        timestamp: entry.timestamp,
        expanded: entry.expandedUncertainty,
        relative: entry.relativeUncertaintyPercent,
      })),
    [entries],
  );

  const description = useMemo(
    () =>
      data
        .map(
          (d) =>
            `#${d.n}: ${t.history.expanded} ${formatNumber(d.expanded, locale, { maximumFractionDigits: 4 })}, ` +
            `${t.history.relative} ${
              d.relative === null ? "—" : formatNumber(d.relative, locale, { maximumFractionDigits: 2 })
            } %`,
        )
        .join("; "),
    [data, locale, t],
  );

  if (entries.length === 0) {
    return <p className="text-sm text-muted-foreground">{t.history.emptyHint}</p>;
  }

  return (
    <div className="space-y-2">
      <p id={descriptionId} className="sr-only">
        {t.history.trendTitle}: {description}
      </p>
      <div aria-hidden aria-describedby={descriptionId} className="w-full" style={{ height }}>
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={data} margin={{ top: 8, right: 12, bottom: 4, left: 4 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
            <XAxis dataKey="n" tick={{ fontSize: 10 }} tickLine={false} />
            <YAxis
              yAxisId="left"
              tick={{ fontSize: 10, fill: EXPANDED_COLOR }}
              tickFormatter={(value: number) => formatNumber(value, locale, { maximumFractionDigits: 3 })}
              tickLine={false}
              axisLine={false}
              width={50}
            />
            <YAxis
              yAxisId="right"
              orientation="right"
              tick={{ fontSize: 10, fill: RELATIVE_COLOR }}
              tickFormatter={(value: number) => formatNumber(value, locale, { maximumFractionDigits: 1 })}
              tickLine={false}
              axisLine={false}
              width={42}
            />
            <Tooltip content={<TrendTooltip locale={locale} />} />
            <Line
              yAxisId="left"
              type="monotone"
              dataKey="expanded"
              name={t.history.expanded}
              stroke={EXPANDED_COLOR}
              dot={{ r: 2 }}
              isAnimationActive={false}
            />
            <Line
              yAxisId="right"
              type="monotone"
              dataKey="relative"
              name={t.history.relative}
              stroke={RELATIVE_COLOR}
              dot={{ r: 2 }}
              connectNulls={false}
              isAnimationActive={false}
            />
          </LineChart>
        </ResponsiveContainer>
      </div>
      <div className="flex flex-wrap gap-x-3 gap-y-1 text-xs text-muted-foreground">
        <span className="inline-flex items-center gap-1">
          <span className="size-2 rounded-sm" style={{ backgroundColor: EXPANDED_COLOR }} aria-hidden />
          {t.history.expanded}
        </span>
        <span className="inline-flex items-center gap-1">
          <span className="size-2 rounded-sm" style={{ backgroundColor: RELATIVE_COLOR }} aria-hidden />
          {t.history.relative} (%)
        </span>
      </div>
    </div>
  );
});

function TrendTooltip({
  active,
  payload,
  locale,
}: {
  active?: boolean;
  payload?: Array<{ payload?: { n: number; timestamp: string; expanded: number; relative: number | null } }>;
  locale: string;
}) {
  const t = useT();
  if (!active || !payload || payload.length === 0) return null;
  const entry = payload[0]?.payload;
  if (!entry) return null;
  const time = formatTimestamp(entry.timestamp, locale);

  return (
    <div className="space-y-1 rounded-md border border-border bg-card px-2.5 py-1.5 text-xs shadow-sm">
      <p className="font-medium">{time}</p>
      <p className="text-muted-foreground">
        {t.history.expanded}:{" "}
        <span className="font-mono tabular-nums text-foreground">
          {formatNumber(entry.expanded, locale, { maximumFractionDigits: 4 })}
        </span>
      </p>
      <p className="text-muted-foreground">
        {t.history.relative}:{" "}
        <span className="font-mono tabular-nums text-foreground">
          {entry.relative === null ? "—" : `${formatNumber(entry.relative, locale, { maximumFractionDigits: 2 })} %`}
        </span>
      </p>
    </div>
  );
}

function formatTimestamp(value: string, locale: string): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return new Intl.DateTimeFormat(locale, { dateStyle: "short", timeStyle: "short" }).format(date);
}
