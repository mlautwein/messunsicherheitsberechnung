import { Suspense, useMemo, useState } from "react";
import { LineChart, TableProperties } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { NumberInput } from "@/components/NumberInput";
import { EmptyState } from "@/components/EmptyState";
import { EngineErrorAlert } from "@/components/EngineErrorAlert";
import { WarningPanel } from "@/components/WarningPanel";
import { LazyUncertaintyCurveChart } from "@/components/charts/lazy";
import { useEvaluateCurve } from "@/features/analysis/hooks/use-evaluate-curve";
import { useProjectStore } from "@/stores/project-store";
import { useSettingsStore } from "@/stores/settings-store";
import { formatNumber } from "@/shared/lib/number-format";
import { useT } from "@/shared/i18n";
import type { UncertaintyProject } from "@/schemas";

/**
 * u(c)-Kurve: Eingabe min/max/points, Aufruf der Engine und Visualisierung.
 * Die Engine berechnet die Kurve und den Crossover; die UI zeigt, filtert und
 * visualisiert ausschliesslich. Kein GUM/Monte-Carlo, keine Frontend-Rechnung.
 */
export function UncertaintyCurvePanel() {
  const t = useT();
  const project = useProjectStore((s) => s.project);
  const locale = useSettingsStore((s) => s.locale);
  const curve = useEvaluateCurve();
  const [view, setView] = useState<"chart" | "table">("chart");

  const defaults = useMemo(() => deriveDefaultRange(project), [project]);
  const [min, setMin] = useState<number | null>(defaults.min);
  const [max, setMax] = useState<number | null>(defaults.max);
  const [points, setPoints] = useState<number | null>(defaults.points);

  if (!project) return null;

  const pointsInt = points === null ? null : Math.round(points);
  const rangeValid =
    min !== null &&
    max !== null &&
    pointsInt !== null &&
    Number.isFinite(min) &&
    Number.isFinite(max) &&
    min < max &&
    pointsInt >= 2 &&
    pointsInt <= 1000;

  const result = curve.data ?? null;

  const onCalculate = () => {
    if (!rangeValid || min === null || max === null || pointsInt === null) return;
    curve.mutate({ project, range: { min, max, points: pointsInt } });
  };

  return (
    <Card data-testid="curve-panel">
      <CardHeader>
        <div className="flex items-start justify-between gap-2">
          <div>
            <CardTitle className="text-sm">{t.analysis.curve.title}</CardTitle>
            <p className="mt-1 text-xs text-muted-foreground">{t.analysis.curve.subtitle}</p>
          </div>
          <Badge variant="secondary" className="shrink-0">
            {t.analysis.curve.topDownBadge}
          </Badge>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        <p className="rounded-md border border-info/40 bg-info/10 px-3 py-2 text-xs text-muted-foreground">
          {t.analysis.curve.topDownNotice}
        </p>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <label className="space-y-1 text-xs">
            <span className="font-medium text-foreground">{t.analysis.curve.min}</span>
            <NumberInput value={min} onChange={setMin} locale={locale} aria-label={t.analysis.curve.min} />
          </label>
          <label className="space-y-1 text-xs">
            <span className="font-medium text-foreground">{t.analysis.curve.max}</span>
            <NumberInput value={max} onChange={setMax} locale={locale} aria-label={t.analysis.curve.max} />
          </label>
          <label className="space-y-1 text-xs">
            <span className="font-medium text-foreground">{t.analysis.curve.points}</span>
            <NumberInput value={points} onChange={setPoints} locale={locale} aria-label={t.analysis.curve.points} />
            <span className="block text-[0.7rem] text-muted-foreground">{t.analysis.curve.pointsHint}</span>
          </label>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button onClick={onCalculate} disabled={!rangeValid || curve.isPending}>
            <LineChart className="size-4" />
            {curve.isPending ? t.analysis.curve.calculating : t.analysis.curve.calculate}
          </Button>
          {!rangeValid ? (
            <span className="text-xs text-muted-foreground">{t.analysis.curve.rangeInvalid}</span>
          ) : null}
        </div>

        <EngineErrorAlert error={curve.error} />

        {result ? (
          <CurveResultView result={result} view={view} setView={setView} locale={locale} t={t} />
        ) : curve.isPending ? (
          <div
            className="animate-pulse rounded-md bg-muted/50"
            style={{ height: 240 }}
            aria-hidden
          />
        ) : (
          <EmptyState
            icon={LineChart}
            title={t.analysis.curve.emptyTitle}
            description={t.analysis.curve.emptyHint}
          />
        )}
      </CardContent>
    </Card>
  );
}

function CurveResultView({
  result,
  view,
  setView,
  locale,
  t,
}: {
  result: NonNullable<ReturnType<typeof useEvaluateCurve>["data"]>;
  view: "chart" | "table";
  setView: (v: "chart" | "table") => void;
  locale: string;
  t: ReturnType<typeof useT>;
}) {
  const { points, crossoverPoint, unit, warnings } = result;

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-xs text-muted-foreground">
          {t.analysis.curve.profileLine(result.profileId, result.profileVersion)}
        </p>
        <div className="flex gap-1" role="group" aria-label={t.analysis.curve.viewToggle}>
          <Button
            type="button"
            size="sm"
            variant={view === "chart" ? "default" : "outline"}
            onClick={() => setView("chart")}
          >
            <LineChart className="size-4" />
            {t.analysis.curve.showChart}
          </Button>
          <Button
            type="button"
            size="sm"
            variant={view === "table" ? "default" : "outline"}
            onClick={() => setView("table")}
          >
            <TableProperties className="size-4" />
            {t.analysis.curve.showTable}
          </Button>
        </div>
      </div>

      {view === "chart" ? (
        <Suspense
          fallback={<div className="animate-pulse rounded-md bg-muted/50" style={{ height: 280 }} aria-hidden />}
        >
          <LazyUncertaintyCurveChart
            points={points}
            crossover={crossoverPoint ?? null}
            unit={unit}
            locale={locale}
          />
        </Suspense>
      ) : (
        <CurveTable points={points} unit={unit} locale={locale} t={t} />
      )}

      {result.functionSummary ? (
        <CurveFunctionSummary summary={result.functionSummary} unit={unit} locale={locale} t={t} />
      ) : null}

      <CrossoverInfo crossover={crossoverPoint ?? null} unit={unit} locale={locale} t={t} />

      {warnings.length > 0 ? (
        <div className="space-y-1">
          <p className="text-xs font-medium text-foreground">
            {t.warnings.title} ({warnings.length})
          </p>
          <WarningPanel warnings={warnings} />
        </div>
      ) : null}
    </div>
  );
}

function CurveFunctionSummary({
  summary,
  unit,
  locale,
  t,
}: {
  summary: NonNullable<NonNullable<ReturnType<typeof useEvaluateCurve>["data"]>["functionSummary"]>;
  unit: string;
  locale: string;
  t: ReturnType<typeof useT>;
}) {
  const absoluteExpression =
    summary.absoluteConstant === null || summary.absoluteConstant === undefined
      ? summary.absoluteExpression
      : `U_abs(c) = ${formatNumber(summary.absoluteConstant, locale, { maximumFractionDigits: 4 })} ${unit}`;
  const relativeExpression =
    summary.relativeNumeratorPercent === null || summary.relativeNumeratorPercent === undefined
      ? summary.relativeExpression
      : `U_rel(c) = ${formatNumber(summary.relativeNumeratorPercent, locale, { maximumFractionDigits: 4 })} / c %`;

  return (
    <section
      className="rounded-md border border-border bg-muted/30 px-3 py-2"
      aria-label={t.analysis.curve.functionTitle}
      data-testid="curve-function-summary"
    >
      <div className="mb-2 flex flex-wrap items-start justify-between gap-2">
        <div>
          <p className="text-xs font-medium text-foreground">{t.analysis.curve.functionTitle}</p>
          <p className="mt-0.5 text-xs text-muted-foreground">
            {t.analysis.curve.functionDescription}
          </p>
        </div>
        <Badge variant="outline" className="shrink-0">
          {summary.absoluteConstantAcrossRange
            ? t.analysis.curve.functionConstantBadge
            : t.analysis.curve.functionPointsBadge}
        </Badge>
      </div>
      <div className="grid gap-2 text-xs sm:grid-cols-2">
        <FunctionExpression label={t.analysis.curve.absoluteFunction} value={absoluteExpression} />
        <FunctionExpression label={t.analysis.curve.relativeFunction} value={relativeExpression} />
      </div>
      <p className="mt-2 text-[0.7rem] text-muted-foreground">
        {t.analysis.curve.functionVariable(unit)}
      </p>
    </section>
  );
}

function FunctionExpression({ label, value }: { label: string; value: string }) {
  return (
    <div className="min-w-0 rounded-md border border-border/70 bg-background px-2.5 py-2">
      <p className="mb-1 text-muted-foreground">{label}</p>
      <code className="block overflow-x-auto whitespace-nowrap font-mono text-foreground">
        {value}
      </code>
    </div>
  );
}

function CrossoverInfo({
  crossover,
  unit,
  locale,
  t,
}: {
  crossover: { x: number; absoluteValue: number; relativeValue: number } | null;
  unit: string;
  locale: string;
  t: ReturnType<typeof useT>;
}) {
  if (!crossover) {
    return (
      <p className="rounded-md border border-border bg-muted/40 px-3 py-2 text-xs text-muted-foreground">
        {t.analysis.curve.crossoverNone}
      </p>
    );
  }
  return (
    <p
      className="rounded-md border border-info/40 bg-info/10 px-3 py-2 text-xs"
      data-testid="curve-crossover"
    >
      <span className="font-medium">{t.analysis.curve.crossoverTitle}: </span>
      {t.analysis.curve.crossoverDetail(
        formatNumber(crossover.x, locale, { maximumFractionDigits: 4 }),
        unit,
        formatNumber(crossover.absoluteValue, locale, { maximumFractionDigits: 4 }),
        formatNumber(crossover.relativeValue, locale, { maximumFractionDigits: 2 }),
      )}
    </p>
  );
}

function CurveTable({
  points,
  unit,
  locale,
  t,
}: {
  points: NonNullable<ReturnType<typeof useEvaluateCurve>["data"]>["points"];
  unit: string;
  locale: string;
  t: ReturnType<typeof useT>;
}) {
  return (
    <div className="w-full overflow-x-auto" data-testid="curve-table">
      <table className="w-full text-xs">
        <caption className="sr-only">{t.analysis.curve.title}</caption>
        <thead>
          <tr className="text-left text-muted-foreground">
            <th className="py-1 pr-2 font-medium">
              {t.analysis.curve.axisX} ({unit})
            </th>
            <th className="py-1 pr-2 font-medium">{t.analysis.curve.combined}</th>
            <th className="py-1 pr-2 font-medium">{t.analysis.curve.axisAbsolute}</th>
            <th className="py-1 font-medium">{t.analysis.curve.axisRelative} (%)</th>
          </tr>
        </thead>
        <tbody>
          {points.map((p, index) => (
            <tr key={`${p.x}-${index}`} className="border-t border-border/60">
              <th scope="row" className="py-1 pr-2 text-left font-normal text-muted-foreground tabular-nums">
                {formatNumber(p.x, locale, { maximumFractionDigits: 4 })}
              </th>
              <td className="py-1 pr-2 text-right font-mono tabular-nums">
                {formatNumber(p.combinedStandardUncertainty, locale, { maximumFractionDigits: 4 })}
              </td>
              <td className="py-1 pr-2 text-right font-mono tabular-nums">
                {formatNumber(p.expandedUncertainty, locale, { maximumFractionDigits: 4 })}
              </td>
              <td className="py-1 text-right font-mono tabular-nums">
                {p.relativeUncertaintyPercent === null
                  ? t.common.dash
                  : formatNumber(p.relativeUncertaintyPercent, locale, { maximumFractionDigits: 2 })}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/**
 * Vorbelegung des Bereichs aus den vorhandenen Projektangaben (Konzentrations-
 * bereich bevorzugt, sonst Kennlinienbereich, sonst neutraler Fallback). Reine
 * Anzeige-Vorbelegung — keine fachliche Ableitung.
 */
function deriveDefaultRange(project: UncertaintyProject | null): {
  min: number;
  max: number;
  points: number;
} {
  const concentration = project?.method.concentrationRanges?.[0];
  if (concentration && concentration.upper > concentration.lower) {
    return { min: concentration.lower, max: concentration.upper, points: 25 };
  }
  const calibration = project?.method.calibrationRange;
  if (calibration && calibration.upper > calibration.lower) {
    return { min: calibration.lower, max: calibration.upper, points: 25 };
  }
  return { min: 1, max: 100, points: 25 };
}
