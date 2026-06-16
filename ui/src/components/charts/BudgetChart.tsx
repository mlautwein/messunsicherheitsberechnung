/**
 * Unsicherheitsbudget 2.0.
 *
 * Datenquelle ist ausschließlich `CalculateResponse.contributions[]` aus der
 * Engine. Die UI sortiert und formatiert nur; Prozentanteile werden nicht im
 * Frontend berechnet.
 */
import { memo, useId, useMemo } from "react";
import { Bar, BarChart, Cell, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { useT } from "@/shared/i18n";
import { chartPalette } from "@/design-system/tokens";
import type { BudgetEntry } from "./budget-data";
export { buildBudgetEntries, summarizeBudget, type BudgetEntry } from "./budget-data";

/**
 * Severity-unabhängige Datenpalette je Komponentenkategorie (docs/22, B1):
 * bewusst NICHT die Warnfarbe für „Bias", damit eine Datenkategorie nicht wie
 * ein Problem aussieht.
 */
function categoryColor(category: string): string {
  if (category === "precision") return chartPalette.precision;
  if (category === "bias") return chartPalette.bias;
  if (category === "additional") return chartPalette.additional;
  return chartPalette.muted;
}

export const BudgetChart = memo(function BudgetChart({
  entries,
  height,
  compact = false,
}: {
  entries: BudgetEntry[];
  height?: number;
  /** Kompakte Variante für Dashboard/Rail. */
  compact?: boolean;
}) {
  const t = useT();
  // Alle Hooks unbedingt vor moeglichen early returns aufrufen (Rules of Hooks);
  // bei leeren `entries` liefern die Memos harmlos leere Werte.
  const legendItems = useMemo(
    () => Array.from(new Map(entries.map((entry) => [entry.category, entry.categoryLabel])).entries()),
    [entries],
  );
  const descriptionId = useId();
  const description = useMemo(
    () =>
      entries
        .map(
          (entry) =>
            `${entry.label}: ${t.charts.varianceShare} ${entry.percentDisplay} %, ${entry.categoryLabel}`,
        )
        .join("; "),
    [entries, t],
  );

  if (entries.length === 0) {
    return <p className="text-sm text-muted-foreground">{t.charts.budgetEmpty}</p>;
  }

  const chartHeight = height ?? Math.max(150, entries.length * (compact ? 30 : 38));
  const dominantEntry = compact
    ? null
    : entries.find((entry) => entry.relativeContributionPercent > 50) ?? null;

  return (
    <div className="space-y-2">
      <p id={descriptionId} className="sr-only">
        {t.charts.budgetTitle}: {description}
      </p>

      {dominantEntry ? (
        <div className="rounded-md border border-warning/40 bg-warning/10 px-3 py-2 text-xs">
          <p className="font-medium">
            {t.charts.dominantContribution(dominantEntry.label, dominantEntry.percentDisplay)}
          </p>
          <p className="text-muted-foreground">{t.charts.dominantWarning}</p>
        </div>
      ) : null}

      <div aria-hidden aria-describedby={descriptionId} className="w-full" style={{ height: chartHeight }}>
        <ResponsiveContainer width="100%" height="100%">
          <BarChart
            data={entries}
            layout="vertical"
            margin={{ top: 4, right: compact ? 20 : 36, bottom: 4, left: 8 }}
          >
            <XAxis
              type="number"
              domain={[0, "dataMax"]}
              unit="%"
              tick={{ fontSize: compact ? 10 : 12 }}
              tickLine={false}
              axisLine={false}
            />
            <YAxis
              type="category"
              dataKey="label"
              width={compact ? 96 : 160}
              tick={{ fontSize: compact ? 10 : 12 }}
              tickLine={false}
              axisLine={false}
            />
            <Tooltip content={<BudgetTooltip />} cursor={{ fill: "hsl(var(--muted))" }} />
            <Bar dataKey="relativeContributionPercent" radius={[0, 3, 3, 0]} isAnimationActive={false}>
              {entries.map((entry) => (
                <Cell key={entry.key} fill={categoryColor(entry.category)} />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>

      <div className="flex flex-wrap gap-x-3 gap-y-1 text-xs text-muted-foreground">
        {legendItems.map(([category, label]) => (
          <span key={category} className="inline-flex items-center gap-1">
            <span
              className="size-2 rounded-sm"
              style={{ backgroundColor: categoryColor(category) }}
              aria-hidden
            />
            {label}
          </span>
        ))}
      </div>

      {/* In ein Block-Element gewrappt: `sr-only` direkt auf <table> klippt nicht
          zuverlässig (Tabellen-Intrinsic-Width ignoriert width:1px) und erzeugt
          sonst horizontalen Seiten-Overflow. */}
      <div className={compact ? "sr-only" : "mt-2 w-full"}>
        <table className="w-full text-xs">
          <caption className="sr-only">
            {t.charts.valueTable}: {t.charts.budgetTitle}
          </caption>
          <thead>
            <tr className="text-left text-muted-foreground">
              <th className="py-1 pr-2 font-medium">{t.charts.budgetComponent}</th>
              <th className="py-1 pr-2 font-medium">{t.charts.varianceShare}</th>
              <th className="py-1 pr-2 font-medium">{t.charts.absoluteContribution}</th>
              <th className="py-1 font-medium">{t.charts.varianceContribution}</th>
            </tr>
          </thead>
          <tbody>
            {entries.map((entry) => (
              <tr key={entry.key} className="border-t border-border/60">
                <th scope="row" className="py-1 pr-2 text-left font-normal text-muted-foreground">
                  {entry.label}
                </th>
                <td className="py-1 pr-2 text-right font-mono tabular-nums">
                  {entry.percentDisplay} %
                </td>
                <td className="py-1 pr-2 text-right font-mono tabular-nums">
                  {entry.standardDisplay} {entry.unit}
                </td>
                <td className="py-1 text-right font-mono tabular-nums">
                  {entry.varianceDisplay}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {!compact ? (
        <details className="mt-1 text-xs text-muted-foreground">
          <summary className="cursor-pointer font-medium text-foreground">
            {t.charts.varianceShare}
          </summary>
          <p className="mt-1">{t.charts.varianceShareHelp}</p>
          <p className="mt-1">{t.charts.sharesSumHelp}</p>
          <p className="mt-1">{t.charts.combinedSmallerHelp}</p>
        </details>
      ) : null}
    </div>
  );
});

function BudgetTooltip({
  active,
  payload,
}: {
  active?: boolean;
  payload?: Array<{ payload?: BudgetEntry }>;
}) {
  const t = useT();
  if (!active || !payload || payload.length === 0) return null;
  const entry = payload[0]?.payload;
  if (!entry) return null;

  return (
    <div className="space-y-1 rounded-md border border-border bg-card px-2.5 py-1.5 text-xs shadow-sm">
      <p className="font-medium">{entry.label}</p>
      <p className="text-muted-foreground">
        {t.charts.varianceShare}:{" "}
        <span className="font-mono tabular-nums text-foreground">{entry.percentDisplay} %</span>
      </p>
      <p className="text-muted-foreground">
        {t.charts.absoluteContribution}:{" "}
        <span className="font-mono tabular-nums text-foreground">
          {entry.standardDisplay} {entry.unit}
        </span>
      </p>
      <p className="text-muted-foreground">
        {t.charts.varianceContribution}:{" "}
        <span className="font-mono tabular-nums text-foreground">{entry.varianceDisplay}</span>
      </p>
    </div>
  );
}
