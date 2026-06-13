import { useMemo, useState } from "react";
import { Copy, Play, Scale } from "lucide-react";
import { calculate as calculateProject } from "@/api";
import type { CalculateResponse, UncertaintyProject } from "@/schemas";
import { PageLayout } from "@/components/PageLayout";
import { EmptyState } from "@/components/EmptyState";
import { EngineErrorAlert } from "@/components/EngineErrorAlert";
import { MetricCard } from "@/components/MetricCard";
import { LazyBudgetChartWithFallback } from "@/components/charts/lazy";
import { buildBudgetEntries } from "@/components/charts/budget-data";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { useProjectStore } from "@/stores/project-store";
import { useSettingsStore } from "@/stores/settings-store";
import { formatNumber } from "@/shared/lib/number-format";
import { displayDelta } from "@/shared/lib/viz-derived";
import { useT } from "@/shared/i18n";

export function ScenarioComparisonPage() {
  const t = useT();
  const project = useProjectStore((s) => s.project);
  const locale = useSettingsStore((s) => s.locale);
  const [baseProject, setBaseProject] = useState<UncertaintyProject | null>(null);
  const [scenarioProject, setScenarioProject] = useState<UncertaintyProject | null>(null);
  const [baseResult, setBaseResult] = useState<CalculateResponse | null>(null);
  const [scenarioResult, setScenarioResult] = useState<CalculateResponse | null>(null);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<unknown>(null);

  const duplicate = () => {
    if (!project) return;
    const base = cloneProject(project);
    const scenario = cloneProject(project);
    scenario.name = `${project.name || t.scenario.scenario} - ${t.scenario.scenario}`;
    setBaseProject(base);
    setScenarioProject(scenario);
    setBaseResult(null);
    setScenarioResult(null);
    setError(null);
  };

  const calculateBoth = async () => {
    if (!baseProject || !scenarioProject) return;
    setPending(true);
    setError(null);
    try {
      const [nextBase, nextScenario] = await Promise.all([
        calculateProject(baseProject),
        calculateProject(scenarioProject),
      ]);
      setBaseResult(nextBase);
      setScenarioResult(nextScenario);
    } catch (err) {
      setError(err);
    } finally {
      setPending(false);
    }
  };

  return (
    <PageLayout
      variant="document"
      title={t.scenario.title}
      subtitle={t.scenario.subtitle}
      actions={<Badge variant="warning">{t.scenario.auditNotice}</Badge>}
    >
      {!project ? (
        <EmptyState
          icon={Scale}
          title={t.scenario.noProjectTitle}
          description={t.scenario.noProjectHint}
        />
      ) : (
        <div className="space-y-4">
          <div className="flex flex-wrap gap-2">
            <Button type="button" onClick={duplicate}>
              <Copy className="size-4" />
              {t.scenario.create}
            </Button>
            <Button
              type="button"
              variant="outline"
              onClick={calculateBoth}
              disabled={!baseProject || !scenarioProject || pending}
            >
              <Play className="size-4" />
              {pending ? t.calculation.calculating : t.scenario.calculateBoth}
            </Button>
          </div>

          <EngineErrorAlert error={error} />

          {!scenarioProject ? (
            <Card>
              <CardContent className="p-4 text-sm text-muted-foreground">
                {t.scenario.noScenario}
              </CardContent>
            </Card>
          ) : (
            <ScenarioEditor
              scenario={scenarioProject}
              onChange={(next) => {
                setScenarioProject(next);
                setScenarioResult(null);
              }}
            />
          )}

          {baseProject && scenarioProject ? (
            <div className="grid grid-cols-1 gap-3 xl:grid-cols-2">
              <ProjectCard title={t.scenario.base} project={baseProject} result={baseResult} />
              <ProjectCard title={t.scenario.scenario} project={scenarioProject} result={scenarioResult} />
            </div>
          ) : null}

          {baseResult && scenarioResult ? (
            <ComparisonResults base={baseResult} scenario={scenarioResult} locale={locale} />
          ) : null}
        </div>
      )}
    </PageLayout>
  );
}

function ScenarioEditor({
  scenario,
  onChange,
}: {
  scenario: UncertaintyProject;
  onChange: (scenario: UncertaintyProject) => void;
}) {
  const t = useT();
  const firstComponent = scenario.additionalComponents?.[0] ?? null;

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-sm">{t.scenario.editTitle}</CardTitle>
      </CardHeader>
      <CardContent className="grid gap-3 md:grid-cols-3">
        <label className="space-y-1">
          <span className="text-sm">{t.scenario.scenarioName}</span>
          <Input
            value={scenario.name}
            onChange={(event) => onChange({ ...scenario, name: event.target.value })}
          />
        </label>
        <label className="space-y-1">
          <span className="text-sm">{t.scenario.measuredValue}</span>
          <Input
            type="number"
            value={scenario.resultContext.measuredValue}
            onChange={(event) => {
              const value = Number(event.target.value);
              if (!Number.isFinite(value)) return;
              onChange({
                ...scenario,
                resultContext: { ...scenario.resultContext, measuredValue: value },
              });
            }}
          />
        </label>
        {firstComponent ? (
          <label className="space-y-1">
            <span className="text-sm">{t.scenario.firstAdditional}</span>
            <Input
              type="number"
              value={firstComponent.standardUncertainty}
              onChange={(event) => {
                const value = Number(event.target.value);
                if (!Number.isFinite(value)) return;
                onChange({
                  ...scenario,
                  additionalComponents: (scenario.additionalComponents ?? []).map((component, index) =>
                    index === 0 ? { ...component, standardUncertainty: value } : component,
                  ),
                });
              }}
            />
          </label>
        ) : (
          <div className="flex items-end">
            <Button
              type="button"
              variant="outline"
              onClick={() =>
                onChange({
                  ...scenario,
                  additionalComponents: [
                    {
                      name: t.scenario.scenario,
                      standardUncertainty: 0,
                      unit: scenario.resultContext.unit || scenario.method.unit,
                      distribution: "",
                      source: "Scenario Comparison",
                    },
                  ],
                })
              }
            >
              {t.scenario.addComponent}
            </Button>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

function ProjectCard({
  title,
  project,
  result,
}: {
  title: string;
  project: UncertaintyProject;
  result: CalculateResponse | null;
}) {
  const t = useT();
  const locale = useSettingsStore((s) => s.locale);
  const show = (value: number | null | undefined) =>
    value == null ? t.common.dash : formatNumber(value, locale, { maximumFractionDigits: 20 });

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-sm">{title}</CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        <div>
          <p className="font-medium">{project.name || t.common.none}</p>
          <p className="text-xs text-muted-foreground">
            {project.method.parameter} · {project.method.matrix}
          </p>
        </div>
        <div className="grid grid-cols-2 gap-2">
          <MetricCard
            label={t.scenario.resultValue}
            value={show(result?.result.reportedValue)}
            unit={result?.result.unit}
          />
          <MetricCard
            label={t.scenario.expanded}
            value={show(result?.result.reportedExpandedUncertainty)}
            unit={result?.result.unit}
          />
        </div>
      </CardContent>
    </Card>
  );
}

function ComparisonResults({
  base,
  scenario,
  locale,
}: {
  base: CalculateResponse;
  scenario: CalculateResponse;
  locale: string;
}) {
  const t = useT();
  const unit = base.result.unit;
  const rows = [
    {
      label: t.scenario.resultValue,
      a: base.result.reportedValue,
      b: scenario.result.reportedValue,
      unit,
    },
    {
      label: t.scenario.combined,
      a: base.result.combinedStandardUncertainty,
      b: scenario.result.combinedStandardUncertainty,
      unit,
    },
    {
      label: t.scenario.expanded,
      a: base.result.reportedExpandedUncertainty,
      b: scenario.result.reportedExpandedUncertainty,
      unit,
    },
    {
      label: t.scenario.relative,
      a: base.result.relativeUncertaintyPercent,
      b: scenario.result.relativeUncertaintyPercent,
      unit: "%",
    },
  ];
  const show = (value: number | null | undefined) =>
    value == null ? t.common.dash : formatNumber(value, locale, { maximumFractionDigits: 20 });
  const baseEntries = useMemo(() => buildBudgetEntries(base, t, locale), [base, locale, t]);
  const scenarioEntries = useMemo(
    () => buildBudgetEntries(scenario, t, locale),
    [locale, scenario, t],
  );

  return (
    <div className="space-y-3">
      <Card>
        <CardHeader>
          <CardTitle className="text-sm">{t.scenario.displayDifference}</CardTitle>
        </CardHeader>
        <CardContent>
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-muted-foreground">
                <th className="py-1 pr-3 font-medium">{t.scenario.metric}</th>
                <th className="py-1 pr-3 font-medium">{t.scenario.base}</th>
                <th className="py-1 pr-3 font-medium">{t.scenario.scenario}</th>
                <th className="py-1 font-medium">{t.scenario.displayDifference}</th>
              </tr>
            </thead>
            <tbody className="font-mono tabular-nums">
              {rows.map((row) => (
                <tr key={row.label} className="border-t border-border/60">
                  <th className="py-1 pr-3 text-left font-normal text-muted-foreground">
                    {row.label}
                  </th>
                  <td className="py-1 pr-3">
                    {show(row.a)} {row.unit}
                  </td>
                  <td className="py-1 pr-3">
                    {show(row.b)} {row.unit}
                  </td>
                  <td className="py-1">
                    {(() => {
                      const delta = displayDelta(row.a, row.b);
                      return delta == null ? t.common.dash : show(delta);
                    })()} {row.unit}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 gap-3 xl:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="text-sm">
              {t.scenario.budgetStructure} · {t.scenario.base}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <LazyBudgetChartWithFallback entries={baseEntries} />
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle className="text-sm">
              {t.scenario.budgetStructure} · {t.scenario.scenario}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <LazyBudgetChartWithFallback entries={scenarioEntries} />
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

function cloneProject(project: UncertaintyProject): UncertaintyProject {
  if (typeof structuredClone === "function") return structuredClone(project);
  return JSON.parse(JSON.stringify(project)) as UncertaintyProject;
}
