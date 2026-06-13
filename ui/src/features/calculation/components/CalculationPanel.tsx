import { useMemo } from "react";
import { Calculator, CheckCircle2, FolderOpen, GitBranch } from "lucide-react";
import { Link } from "react-router-dom";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/EmptyState";
import { EngineErrorAlert } from "@/components/EngineErrorAlert";
import { WarningPanel } from "@/components/WarningPanel";
import { ChartCard } from "@/components/charts/ChartCard";
import { LazyBudgetChartWithFallback } from "@/components/charts/lazy";
import { buildBudgetEntries } from "@/components/charts/budget-data";
import { useCalculate } from "@/features/calculation/hooks/use-calculate";
import { useProjectStore } from "@/stores/project-store";
import { useCalculationStore } from "@/stores/calculation-store";
import { useSettingsStore } from "@/stores/settings-store";
import { routes } from "@/app/routes";
import { useT } from "@/shared/i18n";

/**
 * Löst die Berechnung gegen die echte Engine aus (POST /v1/calculate).
 * Zeigt Status, Transportfehler, Domain-Warnungen und das Unsicherheits-
 * budget (Diagramm aus Engine-/Eingabewerten — docs/17 §6.3 V1).
 * Es wird im Frontend nichts gerechnet.
 */
export function CalculationPanel() {
  const t = useT();
  const project = useProjectStore((s) => s.project);
  const isDirty = useProjectStore((s) => s.isDirty);
  const result = useCalculationStore((s) => s.result);
  const locale = useSettingsStore((s) => s.locale);
  const calc = useCalculate();
  const budgetEntries = useMemo(
    () => (result ? buildBudgetEntries(result, t, locale) : []),
    [locale, result, t],
  );

  if (!project) {
    return (
      <EmptyState
        icon={FolderOpen}
        title={t.calculation.noProjectTitle}
        description={t.calculation.noProjectHint}
        action={
          <Button asChild variant="outline">
            <Link to={routes.projekt}>{t.calculation.toProject}</Link>
          </Button>
        }
      />
    );
  }

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader>
          <CardTitle className="text-sm">{t.calculation.title}</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <p className="text-sm text-muted-foreground">
            {t.project.name}{" "}
            <span className="font-medium text-foreground">{project.name ?? t.common.dash}</span> ·{" "}
            {t.project.profile} <span className="font-mono">{project.calculationProfileId}</span>
          </p>
          {!result ? (
            <div className="rounded-md border border-warning/40 bg-warning/10 p-3 text-sm">
              <p className="font-medium">{t.calculation.notCalculated}</p>
              <p className="text-xs text-muted-foreground">{t.calculation.notCalculatedHint}</p>
            </div>
          ) : null}
          <Button onClick={() => calc.mutate(project)} disabled={calc.isPending}>
            <Calculator className="size-4" />
            {calc.isPending
              ? t.calculation.calculating
              : result || isDirty
                ? t.calculation.recalculate
                : t.calculation.calculate}
          </Button>
          {calc.isSuccess && result ? (
            <p className="flex items-center gap-1.5 text-sm text-success">
              <CheckCircle2 className="size-4" /> {t.calculation.resultReceived(result.profile.displayName)}
            </p>
          ) : null}
          {result ? (
            <Button asChild variant="outline">
              <Link to={routes.rechenweg}>
                <GitBranch className="size-4" />
                {t.calculation.showTrace}
              </Link>
            </Button>
          ) : null}
          <EngineErrorAlert error={calc.error} />
        </CardContent>
      </Card>

      {result ? (
        <ChartCard title={t.charts.budgetTitle} subtitle={t.charts.budgetSubtitle}>
          <LazyBudgetChartWithFallback entries={budgetEntries} />
        </ChartCard>
      ) : null}

      {result ? (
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
