import { Dices, CheckCircle2 } from "lucide-react";
import type { MonteCarloRunResponse, UncertaintyProject } from "@/schemas";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { EngineErrorAlert } from "@/components/EngineErrorAlert";
import { WarningPanel } from "@/components/WarningPanel";
import { HelpBox } from "@/components/HelpBox";
import { ChartSuspense, LazyMonteCarloHistogramChart } from "@/components/charts/lazy";
import { useMonteCarloStore } from "@/stores/mc-store";
import { useSettingsStore } from "@/stores/settings-store";
import { formatNumber } from "@/shared/lib/number-format";
import { useT, type Messages } from "@/shared/i18n";
import { useRunMonteCarlo } from "../hooks/use-run-montecarlo";

/**
 * Aktive Monte-Carlo-Auswertung (Welle 3): loest POST /v1/montecarlo:run aus und
 * zeigt Mittelwert, Standardunsicherheit, erweiterte Unsicherheit,
 * 95-%-Intervall, Quantile und das (von der Engine gelieferte) Histogramm. Es
 * wird im Frontend NICHTS gerechnet und nichts aggregiert.
 */
export function MonteCarloEvaluatePanel({ project }: { project: UncertaintyProject }) {
  const t = useT();
  const result = useMonteCarloStore((s) => s.result);
  const run = useRunMonteCarlo();

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader>
          <CardTitle className="inline-flex items-center gap-1.5 text-sm">
            <Dices className="size-4" aria-hidden />
            {t.gum.mc.title}
            <Badge variant="outline" className="ml-1">
              {t.gum.mc.badge}
            </Badge>
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <p className="text-sm text-muted-foreground">{t.gum.mc.subtitle}</p>
          <HelpBox id="gum-mc" title={t.gum.mc.help.title} body={t.gum.mc.help.body} />
          {!result ? (
            <div className="rounded-md border border-border bg-muted/40 p-3 text-sm">
              <p className="font-medium">{t.gum.mc.noResult}</p>
              <p className="text-xs text-muted-foreground">{t.gum.mc.noResultHint}</p>
            </div>
          ) : null}
          <Button onClick={() => run.mutate(project)} disabled={run.isPending}>
            <Dices className="size-4" />
            {run.isPending ? t.gum.mc.running : result ? t.gum.mc.rerun : t.gum.mc.run}
          </Button>
          {run.isSuccess && result ? (
            <p className="flex items-center gap-1.5 text-sm text-success">
              <CheckCircle2 className="size-4" /> {t.gum.mc.done}
            </p>
          ) : null}
          <EngineErrorAlert error={run.error} />
        </CardContent>
      </Card>

      {result ? <MonteCarloResult t={t} result={result} /> : null}
    </div>
  );
}

function MonteCarloResult({ t, result }: { t: Messages; result: MonteCarloRunResponse }) {
  const locale = useSettingsStore((s) => s.locale);
  const fmt = (n: number, digits = 6) => formatNumber(n, locale, { maximumFractionDigits: digits });
  const unit = result.measurand.unit;

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader>
          <CardTitle className="text-sm">{t.gum.mc.measurand}</CardTitle>
        </CardHeader>
        <CardContent className="grid gap-2 sm:grid-cols-2">
          <Metric label={t.gum.mc.mean} value={`${fmt(result.mean)} ${unit}`} />
          <Metric label={t.gum.mc.combined} value={`${fmt(result.standardUncertainty)} ${unit}`} />
          <Metric label={t.gum.mc.expanded} value={`${fmt(result.expandedUncertainty)} ${unit}`} />
          <Metric
            label={t.gum.mc.interval95}
            value={`[${fmt(result.coverageInterval95.lower)}, ${fmt(result.coverageInterval95.upper)}] ${unit}`}
          />
          <Metric label={t.gum.mc.quantile2_5} value={`${fmt(result.quantile2_5)} ${unit}`} />
          <Metric label={t.gum.mc.quantile97_5} value={`${fmt(result.quantile97_5)} ${unit}`} />
          <Metric label={t.gum.mc.sampleCount} value={String(result.sampleCount)} />
          <Metric label={t.gum.mc.seed} value={String(result.seed)} />
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-sm">{t.gum.mc.histogram.title}</CardTitle>
        </CardHeader>
        <CardContent>
          <div data-testid="mc-histogram">
            <ChartSuspense>
              <LazyMonteCarloHistogramChart bins={result.histogram} unit={unit} />
            </ChartSuspense>
          </div>
        </CardContent>
      </Card>

      {result.warnings.length > 0 ? (
        <Card>
          <CardHeader>
            <CardTitle className="text-sm">
              {t.warnings.title} ({result.warnings.length})
            </CardTitle>
          </CardHeader>
          <CardContent>
            <WarningPanel warnings={result.warnings} />
          </CardContent>
        </Card>
      ) : null}
    </div>
  );
}

function Metric({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-md border border-border bg-background p-3">
      <div className="text-xs text-muted-foreground">{label}</div>
      <div className="font-mono text-sm tabular-nums">{value}</div>
    </div>
  );
}
