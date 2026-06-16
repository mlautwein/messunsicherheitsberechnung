import { Calculator, CheckCircle2, FunctionSquare } from "lucide-react";
import type { GumEvaluationResponse, UncertaintyProject } from "@/schemas";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { EngineErrorAlert } from "@/components/EngineErrorAlert";
import { WarningPanel } from "@/components/WarningPanel";
import { HelpBox } from "@/components/HelpBox";
import { InfoTip } from "@/components/InfoTip";
import { useGumStore } from "@/stores/gum-store";
import { useSettingsStore } from "@/stores/settings-store";
import { formatNumber } from "@/shared/lib/number-format";
import { useT, type Messages } from "@/shared/i18n";
import { useEvaluateGum } from "../hooks/use-evaluate-gum";

/**
 * Aktive GUM/GUF-Auswertung (Welle 2): loest POST /v1/gum:evaluate aus und zeigt
 * Messgroesse, kombinierte/erweiterte Unsicherheit, Sensitivitaeten,
 * Unsicherheitsbudget, Welch-Satterthwaite (falls vorhanden) und Trace. Es wird
 * im Frontend NICHTS gerechnet — alle Zahlen stammen aus der Engine.
 */
export function GufEvaluatePanel({ project }: { project: UncertaintyProject }) {
  const t = useT();
  const result = useGumStore((s) => s.result);
  const evaluate = useEvaluateGum();

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader>
          <CardTitle className="inline-flex items-center gap-1.5 text-sm">
            <FunctionSquare className="size-4" aria-hidden />
            {t.gum.guf.title}
            <Badge variant="outline" className="ml-1">
              {t.gum.guf.badge}
            </Badge>
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <p className="text-sm text-muted-foreground">{t.gum.guf.subtitle}</p>
          <HelpBox id="gum-guf" title={t.gum.guf.help.title} body={t.gum.guf.help.body} />
          {!result ? (
            <div className="rounded-md border border-border bg-muted/40 p-3 text-sm">
              <p className="font-medium">{t.gum.guf.noResult}</p>
              <p className="text-xs text-muted-foreground">{t.gum.guf.noResultHint}</p>
            </div>
          ) : null}
          <Button onClick={() => evaluate.mutate(project)} disabled={evaluate.isPending}>
            <Calculator className="size-4" />
            {evaluate.isPending
              ? t.gum.guf.evaluating
              : result
                ? t.gum.guf.recalculate
                : t.gum.guf.evaluate}
          </Button>
          {evaluate.isSuccess && result ? (
            <p className="flex items-center gap-1.5 text-sm text-success">
              <CheckCircle2 className="size-4" /> {t.gum.guf.evaluated}
            </p>
          ) : null}
          <EngineErrorAlert error={evaluate.error} />
        </CardContent>
      </Card>

      {result ? <GufResult t={t} result={result} /> : null}
    </div>
  );
}

function GufResult({ t, result }: { t: Messages; result: GumEvaluationResponse }) {
  const locale = useSettingsStore((s) => s.locale);
  const fmt = (n: number, digits = 6) =>
    formatNumber(n, locale, { maximumFractionDigits: digits });
  const unit = result.measurand.unit;

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader>
          <CardTitle className="text-sm">{t.gum.guf.measurand}</CardTitle>
        </CardHeader>
        <CardContent className="grid gap-2 sm:grid-cols-2">
          <Metric label={`${result.measurand.name || result.measurand.symbol}`} value={`${fmt(result.measurand.value)} ${unit}`} />
          <Metric label={t.gum.guf.combined} value={`${fmt(result.standardUncertainty)} ${unit}`} />
          <Metric
            label={t.gum.guf.expanded}
            value={`${fmt(result.expandedUncertainty)} ${unit}`}
            hint={`${t.gum.guf.coverageFactor}: k = ${fmt(result.coverageFactor, 3)}`}
          />
          <Metric
            label={t.gum.guf.effectiveDof}
            value={
              result.effectiveDegreesOfFreedom != null
                ? fmt(result.effectiveDegreesOfFreedom, 2)
                : t.gum.guf.effectiveDofNone
            }
          />
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="inline-flex items-center gap-1.5 text-sm">
            {t.gum.guf.sensitivities.title}
            <InfoTip label={t.gum.guf.sensitivities.title}>{t.gum.guf.sensitivities.hint}</InfoTip>
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-sm" data-testid="gum-sensitivities">
              <thead>
                <tr className="border-b border-border text-left text-xs text-muted-foreground">
                  <th className="py-1 pr-3 font-medium">{t.gum.guf.sensitivities.columns.symbol}</th>
                  <th className="py-1 pr-3 font-medium">{t.gum.guf.sensitivities.columns.name}</th>
                  <th className="py-1 pr-3 text-right font-medium">{t.gum.guf.sensitivities.columns.coefficient}</th>
                  <th className="py-1 text-right font-medium">{t.gum.guf.sensitivities.columns.evaluationPoint}</th>
                </tr>
              </thead>
              <tbody>
                {result.sensitivityCoefficients.map((s) => (
                  <tr key={s.symbol} className="border-b border-border/60">
                    <td className="py-1 pr-3 font-mono">{s.symbol}</td>
                    <td className="py-1 pr-3">{s.name}</td>
                    <td className="py-1 pr-3 text-right tabular-nums">{fmt(s.sensitivityCoefficient)}</td>
                    <td className="py-1 text-right tabular-nums">{fmt(s.evaluationPoint)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="inline-flex items-center gap-1.5 text-sm">
            {t.gum.guf.budget.title}
            <InfoTip label={t.gum.guf.budget.title}>{t.gum.guf.budget.hint}</InfoTip>
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-sm" data-testid="gum-budget">
              <thead>
                <tr className="border-b border-border text-left text-xs text-muted-foreground">
                  <th className="py-1 pr-3 font-medium">{t.gum.guf.budget.columns.symbol}</th>
                  <th className="py-1 pr-3 font-medium">{t.gum.guf.budget.columns.name}</th>
                  <th className="py-1 pr-3 text-right font-medium">{t.gum.guf.budget.columns.standardUncertainty}</th>
                  <th className="py-1 pr-3 text-right font-medium">{t.gum.guf.budget.columns.sensitivity}</th>
                  <th className="py-1 pr-3 text-right font-medium">{t.gum.guf.budget.columns.contribution}</th>
                  <th className="py-1 text-right font-medium">{t.gum.guf.budget.columns.share}</th>
                </tr>
              </thead>
              <tbody>
                {result.uncertaintyBudget.map((b) => (
                  <tr key={b.symbol} className="border-b border-border/60">
                    <td className="py-1 pr-3 font-mono">{b.symbol}</td>
                    <td className="py-1 pr-3">{b.name}</td>
                    <td className="py-1 pr-3 text-right tabular-nums">{fmt(b.standardUncertainty)}</td>
                    <td className="py-1 pr-3 text-right tabular-nums">{fmt(b.sensitivityCoefficient)}</td>
                    <td className="py-1 pr-3 text-right tabular-nums">{fmt(b.contribution)}</td>
                    <td className="py-1 text-right tabular-nums">{fmt(b.varianceSharePercent, 2)} %</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="mt-2 text-[0.7rem] leading-snug text-muted-foreground">{t.gum.guf.budget.shareNote}</p>
        </CardContent>
      </Card>

      {result.effectiveDegreesOfFreedom != null ? (
        <Card>
          <CardHeader>
            <CardTitle className="inline-flex items-center gap-1.5 text-sm">
              {t.gum.guf.welch.title}
              <InfoTip label={t.gum.guf.welch.title}>{t.gum.guf.welch.hint}</InfoTip>
            </CardTitle>
          </CardHeader>
          <CardContent>
            <Metric label={t.gum.guf.effectiveDof} value={fmt(result.effectiveDegreesOfFreedom, 2)} />
          </CardContent>
        </Card>
      ) : null}

      <Card>
        <CardHeader>
          <CardTitle className="text-sm">{t.gum.guf.trace.title}</CardTitle>
        </CardHeader>
        <CardContent className="space-y-2 text-sm" data-testid="gum-trace">
          <div>
            <span className="text-xs font-medium text-muted-foreground">{t.gum.guf.trace.equation}</span>
            <p className="font-mono">{result.measurand.symbol} = {result.equation}</p>
          </div>
          <div>
            <span className="text-xs font-medium text-muted-foreground">{t.gum.guf.trace.evaluationPoint}</span>
            <p className="font-mono">
              {result.sensitivityCoefficients
                .map((s) => `${s.symbol} = ${fmt(s.evaluationPoint)}`)
                .join(", ")}
            </p>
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

function Metric({ label, value, hint }: { label: string; value: string; hint?: string }) {
  return (
    <div className="rounded-md border border-border bg-background p-3">
      <div className="text-xs text-muted-foreground">{label}</div>
      <div className="font-mono text-sm tabular-nums">{value}</div>
      {hint ? <div className="text-[0.7rem] text-muted-foreground">{hint}</div> : null}
    </div>
  );
}
