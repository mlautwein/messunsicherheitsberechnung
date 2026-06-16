import { useCallback, useMemo, type ReactNode } from "react";
import { Link } from "react-router-dom";
import { useShallow } from "zustand/react/shallow";
import {
  Calculator,
  CircleAlert,
  CircleX,
  FileDown,
  FlaskConical,
  ListChecks,
  ShieldCheck,
} from "lucide-react";
import { PageLayout } from "@/components/PageLayout";
import { MetricCard, type MetricTone } from "@/components/MetricCard";
import { RecentProjectsList } from "@/components/RecentProjectsList";
import { FirstRunCards } from "@/components/FirstRunCards";
import { NextStepCard, nextStepLabel } from "@/components/NextStepCard";
import { OnboardingCardSystem } from "@/components/OnboardingCardSystem";
import { ProjectChecklist, STEP_ROUTES } from "@/components/ProjectChecklist";
import { MethodKindBadge } from "@/components/MethodKindBadge";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ChartCard } from "@/components/charts/ChartCard";
import { LazyBudgetChartWithFallback } from "@/components/charts/lazy";
import { buildBudgetEntries, summarizeBudget } from "@/components/charts/budget-data";
import { WarningDistribution } from "@/components/charts/WarningDistribution";
import { useCalculate } from "@/features/calculation/hooks/use-calculate";
import { HistoryDashboardCard } from "@/features/history";
import { useProjectStatus } from "@/features/project/use-project-status";
import { useOpenDemoProject } from "@/features/project/use-open-demo";
import { WorkspaceCard } from "@/features/workspace";
import { routes } from "@/app/routes";
import { useEngineConnection, type ConnectionState } from "@/shared/hooks/use-engine-connection";
import { formatNumber } from "@/shared/lib/number-format";
import { useRoundingPreferences } from "@/shared/hooks/use-rounding-preferences";
import { useProjectStore } from "@/stores/project-store";
import { useCalculationStore } from "@/stores/calculation-store";
import { useSettingsStore } from "@/stores/settings-store";
import { useSessionStore } from "@/stores/session-store";
import { useUiStore } from "@/stores/ui-store";
import { useT, tokenLabel, type Messages } from "@/shared/i18n";
import type { ProjectStepStatus } from "@/features/project/project-status";
import type { UncertaintyContribution } from "@/schemas";

/**
 * Dashboard 3.0: zentrale Arbeitsoberfläche mit Projektstatus,
 * Handlungsempfehlungen, Projektgesundheit, Budget, Schnellzugriffen und MRU.
 */
export function DashboardPage() {
  const t = useT();
  const state = useEngineConnection();
  const { project, isDirty, dataProvenance } = useProjectStore(
    useShallow((s) => ({
      project: s.project,
      isDirty: s.isDirty,
      dataProvenance: s.uiMetadata.dataProvenance,
    })),
  );
  const { result, calculatedAt } = useCalculationStore(
    useShallow((s) => ({
      result: s.result,
      calculatedAt: s.calculatedAt,
    })),
  );
  const locale = useSettingsStore((s) => s.locale);
  const { validationRan, validationStatus, lastValidationAt, exportedThisSession, lastExportAt } =
    useSessionStore(
      useShallow((s) => ({
        validationRan: s.validationRan,
        validationStatus: s.validationStatus,
        lastValidationAt: s.lastValidationAt,
        exportedThisSession: s.exportedThisSession,
        lastExportAt: s.lastExportAt,
      })),
    );
  const calculate = useCalculate();
  const projectStatus = useProjectStatus();
  const openDemo = useOpenDemoProject();
  const showDemoData = useUiStore((s) => s.showDemoData);
  const roundingPrefs = useRoundingPreferences();

  const connection: Record<ConnectionState, { label: string; tone: MetricTone }> = {
    connected: { label: t.shell.engineConnected, tone: "success" },
    connecting: { label: t.shell.engineConnecting, tone: "warning" },
    disconnected: { label: t.shell.engineDisconnected, tone: "danger" },
  };

  const progress = useMemo(() => summarizeProgress(projectStatus.steps), [projectStatus.steps]);
  const lastCalc = useMemo(
    () => formatOptionalDateTime(calculatedAt, locale, t.common.dash),
    [calculatedAt, locale, t.common.dash],
  );
  const lastValidation = useMemo(
    () => formatOptionalDateTime(lastValidationAt, locale, t.common.dash),
    [lastValidationAt, locale, t.common.dash],
  );
  const lastExport = useMemo(
    () => formatOptionalDateTime(lastExportAt, locale, t.common.dash),
    [lastExportAt, locale, t.common.dash],
  );
  const budget = useMemo(
    () => (result ? summarizeBudget(result.contributions ?? []) : null),
    [result],
  );
  const budgetEntries = useMemo(
    () => (result ? buildBudgetEntries(result, t, locale, roundingPrefs) : []),
    [locale, result, t, roundingPrefs],
  );
  const warningCount = result?.warnings.length ?? 0;
  const showPercent = useCallback(
    (value: number) => formatNumber(value, locale, { maximumFractionDigits: 2 }),
    [locale],
  );
  const missingSteps = useMemo(
    () =>
      project
        ? projectStatus.steps.filter(
            (step) => step.state === "incomplete" || step.state === "stale",
          )
        : [],
    [project, projectStatus.steps],
  );
  const projectHealthLabel = useMemo(
    () =>
      !project
        ? t.dashboard.statusMissingProject
        : missingSteps.some((step) => step.state === "stale")
          ? t.dashboard.statusStale
          : missingSteps.length > 0
            ? t.dashboard.statusOpen
            : t.dashboard.statusReady,
    [missingSteps, project, t],
  );
  const errors = useMemo(
    () => [
      ...(state === "disconnected" ? [t.dashboard.engineUnavailable] : []),
      ...(calculate.isError ? [t.dashboard.calculationFailed] : []),
    ],
    [calculate.isError, state, t],
  );
  const missingStepLabels = useMemo(
    () => (project ? missingSteps.map((step) => t.steps[step.id]) : [t.dashboard.missingProjectStep]),
    [missingSteps, project, t],
  );
  const recommendations = useMemo(
    () =>
      buildRecommendations({
        t,
        hasProject: project !== null,
        connectionState: state,
        nextStep: projectStatus.nextStep,
        warningCount,
        dominant: budget?.dominant ?? null,
        hasResult: result !== null,
        validationRan,
        exportedThisSession,
        showDemoData,
        showPercent,
      }),
    [
      budget?.dominant,
      exportedThisSession,
      project,
      projectStatus.nextStep,
      result,
      showDemoData,
      showPercent,
      state,
      t,
      validationRan,
      warningCount,
    ],
  );
  const calculateNow = useCallback(() => {
    if (project) calculate.mutate(project);
  }, [calculate, project]);
  const handleOpenDemo = useCallback(() => {
    if (
      isDirty &&
      typeof window !== "undefined" &&
      !window.confirm(t.dashboard.replaceWithDemoConfirm)
    ) {
      return;
    }
    openDemo();
  }, [isDirty, openDemo, t.dashboard.replaceWithDemoConfirm]);

  return (
    <PageLayout
      variant="document"
      title={t.dashboard.title}
      subtitle={t.dashboard.subtitle}
      actions={
        project ? (
          <>
            <MethodKindBadge kind={project.methodKind} />
            {dataProvenance === "synthetic" ? (
              <Badge variant="info">{t.shell.syntheticBadge}</Badge>
            ) : null}
          </>
        ) : undefined
      }
    >
      {/* Onboarding nur ohne Projekt: mit Projekt übernehmen Checkliste + Nächster
          Schritt die Workflow-Führung; so gibt es nur EINE Fortschrittsdarstellung
          (docs/22, A1 — vorher konkurrierten „2 von 6" und „5/7"). */}
      {!project ? <OnboardingCardSystem /> : null}

      <WorkspaceCard />

      {!project ? <FirstRunCards /> : null}

      <section className="space-y-3" aria-labelledby="dashboard-status" data-testid="dashboard-status">
        <h2 id="dashboard-status" className="text-sm font-semibold">
          {t.dashboard.projectStatusSection}
        </h2>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          <MetricCard
            label={t.dashboard.engineStatus}
            value={connection[state].label}
            tone={connection[state].tone}
            valueClassName="text-lg"
          />
          <MetricCard
            label={t.dashboard.projectStatus}
            value={projectHealthLabel}
            tone={
              !project
                ? "default"
                : projectHealthLabel === t.dashboard.statusReady
                  ? "success"
                  : "warning"
            }
            valueClassName="text-lg"
          />
          <MetricCard
            label={t.dashboard.progress}
            value={`${progress.done}/${progress.total}`}
            hint={t.dashboard.progressHint(progress.percent)}
            tone={project && progress.done === progress.total ? "success" : "default"}
          />
          <MetricCard
            label={t.dashboard.lastCalculation}
            value={lastCalc}
            valueClassName="text-sm"
          />
          <MetricCard
            label={t.dashboard.lastValidation}
            value={lastValidation}
            secondary={
              validationRan && validationStatus
                ? tokenLabel(t, validationStatus)
                : t.dashboard.validationNotRun
            }
            tone={
              validationStatus === "Passed"
                ? "success"
                : validationStatus === "Failed" || validationStatus === "Invalid"
                  ? "warning"
                  : "default"
            }
            valueClassName="text-sm"
          />
          <MetricCard
            label={t.dashboard.lastExport}
            value={lastExport}
            secondary={exportedThisSession ? t.dashboard.exportDone : t.dashboard.exportOpen}
            tone={exportedThisSession ? "success" : "default"}
            valueClassName="text-sm"
          />
        </div>
      </section>

      <section
        className="grid grid-cols-1 gap-3 xl:grid-cols-[minmax(0,1fr)_22rem]"
        aria-labelledby="dashboard-recommendations-heading"
      >
        <h2 id="dashboard-recommendations-heading" className="sr-only">
          {t.dashboard.recommendations}
        </h2>
        <DashboardRecommendations
          t={t}
          recommendations={recommendations}
          onOpenDemo={handleOpenDemo}
        />
        <DashboardHealthSummary
          t={t}
          warningCount={warningCount}
          errors={errors}
          missingStepLabels={missingStepLabels}
        />
      </section>

      {project ? (
        <>
          <section
            className="grid grid-cols-1 gap-3 xl:grid-cols-[minmax(0,1fr)_22rem]"
            aria-labelledby="dashboard-budget"
          >
            <ChartCard
              title={t.dashboard.budgetSection}
              subtitle={
                budget?.dominant
                  ? t.charts.dominantContribution(
                      budget.dominant.label,
                      showPercent(budget.dominant.relativeContributionPercent),
                    )
                  : t.charts.budgetSubtitle
              }
            >
              {budget?.dominant ? (
                <div className="mb-2 rounded-md border border-warning/40 bg-warning/10 px-3 py-2 text-xs">
                  {t.charts.dominantWarning}
                </div>
              ) : null}
              <LazyBudgetChartWithFallback entries={budgetEntries} compact />
              <p className="mt-2 text-[0.7rem] leading-snug text-muted-foreground">
                {t.charts.budgetShareNote}
              </p>
            </ChartCard>

            <ChartCard title={t.dashboard.topComponents} subtitle={t.charts.varianceShare} className="min-w-0">
              {budget && budget.topFive.length > 0 ? (
                <ol className="space-y-2 text-sm" data-testid="dashboard-top-components">
                  {budget.topFive.map((item) => (
                    <li key={item.id} className="flex items-center justify-between gap-3">
                      <span className="min-w-0 truncate">{item.label}</span>
                      <span className="font-mono tabular-nums">
                        {showPercent(item.relativeContributionPercent)} %
                      </span>
                    </li>
                  ))}
                </ol>
              ) : (
                <p className="text-sm text-muted-foreground">{t.charts.budgetEmpty}</p>
              )}
            </ChartCard>
          </section>

          <section className="grid grid-cols-1 gap-3 xl:grid-cols-3" aria-labelledby="dashboard-quality">
            <div className="xl:col-span-2">
              <ProjectChecklist />
            </div>
            <div className="space-y-3">
              <h2 id="dashboard-quality" className="sr-only">
                {t.dashboard.qualityIndicators}
              </h2>
              <MetricCard
                label={t.dashboard.warningsCount}
                value={result ? String(result.warnings.length) : t.common.dash}
                tone={result && result.warnings.length > 0 ? "warning" : "success"}
              />
              <MetricCard
                label={t.dashboard.exportStatus}
                value={exportedThisSession ? t.dashboard.exportDone : t.dashboard.exportOpen}
                tone={exportedThisSession ? "success" : "default"}
              />
              {result && result.warnings.length > 0 ? (
                <ChartCard title={t.dashboard.warningsByCategory}>
                  <WarningDistribution warnings={result.warnings} />
                </ChartCard>
              ) : null}
              <HistoryDashboardCard />
            </div>
          </section>

          <section
            className="grid grid-cols-1 gap-3 xl:grid-cols-[22rem_minmax(0,1fr)]"
            aria-labelledby="dashboard-actions"
          >
            <ChartCard title={t.dashboard.quickActions}>
              <div className="grid grid-cols-1 gap-2" data-testid="dashboard-quick-actions">
                <Button
                  type="button"
                  disabled={calculate.isPending}
                  onClick={calculateNow}
                >
                  <Calculator className="size-4" />
                  {t.dashboard.calculateNow}
                </Button>
                <Button asChild variant="outline">
                  <Link to={routes.validierung}>
                    <ShieldCheck className="size-4" />
                    {t.dashboard.validateProject}
                  </Link>
                </Button>
                <Button asChild variant="outline">
                  <Link to={routes.export}>
                    <FileDown className="size-4" />
                    {t.dashboard.openExport}
                  </Link>
                </Button>
                {showDemoData ? (
                  <Button type="button" variant="outline" onClick={handleOpenDemo}>
                    <FlaskConical className="size-4" />
                    {t.dashboard.openDemo}
                  </Button>
                ) : null}
              </div>
            </ChartCard>

            <ChartCard title={t.dashboard.projectOverview}>
              <ProjectNameCard t={t} name={project.name ?? null} />
              <div className="mt-3">
                <NextStepCard />
              </div>
            </ChartCard>
          </section>
        </>
      ) : null}

      <RecentProjectsList />
    </PageLayout>
  );
}

function summarizeProgress(steps: ProjectStepStatus[]): { done: number; total: number; percent: number } {
  const total = steps.length;
  const done = steps.filter(
    (step) =>
      step.state === "complete" || step.state === "optional-empty" || step.state === "not-required",
  ).length;
  return {
    done,
    total,
    percent: total === 0 ? 0 : Math.round((done / total) * 100),
  };
}

function formatOptionalDateTime(value: string | null, locale: string, empty: string): string {
  if (!value) return empty;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return empty;
  return new Intl.DateTimeFormat(locale, { dateStyle: "short", timeStyle: "medium" }).format(date);
}

interface RecommendationItem {
  id: string;
  title: string;
  detail: string;
  route?: string;
  action?: "demo";
  actionLabel: string;
}

function buildRecommendations({
  t,
  hasProject,
  connectionState,
  nextStep,
  warningCount,
  dominant,
  hasResult,
  validationRan,
  exportedThisSession,
  showDemoData,
  showPercent,
}: {
  t: Messages;
  hasProject: boolean;
  connectionState: ConnectionState;
  nextStep: ProjectStepStatus | null;
  warningCount: number;
  dominant: UncertaintyContribution | null;
  hasResult: boolean;
  validationRan: boolean;
  exportedThisSession: boolean;
  showDemoData: boolean;
  showPercent: (value: number) => string;
}): RecommendationItem[] {
  if (!hasProject) {
    return [
      {
        id: "new-project",
        title: t.dashboard.recommendationNewProjectTitle,
        detail: t.dashboard.recommendationNewProjectDetail,
        route: routes.projektWizard,
        actionLabel: t.dashboard.recommendationOpen,
      },
      {
        id: "load-project",
        title: t.dashboard.recommendationLoadProjectTitle,
        detail: t.dashboard.recommendationLoadProjectDetail,
        route: routes.projekt,
        actionLabel: t.dashboard.recommendationOpen,
      },
      ...(showDemoData
        ? [
            {
              id: "demo",
              title: t.dashboard.recommendationDemoTitle,
              detail: t.dashboard.recommendationDemoDetail,
              action: "demo" as const,
              actionLabel: t.dashboard.recommendationStart,
            },
          ]
        : []),
    ];
  }

  const items: RecommendationItem[] = [];
  if (connectionState === "disconnected") {
    items.push({
      id: "engine",
      title: t.dashboard.recommendationEngineTitle,
      detail: t.dashboard.recommendationEngineDetail,
      route: routes.einstellungen,
      actionLabel: t.dashboard.recommendationOpen,
    });
  }
  if (nextStep) {
    items.push({
      id: `next-${nextStep.id}`,
      title: nextStepLabel(t, nextStep),
      detail: t.dashboard.recommendationNextStepDetail,
      route: STEP_ROUTES[nextStep.id],
      actionLabel: t.dashboard.recommendationOpen,
    });
  }
  if (warningCount > 0) {
    items.push({
      id: "warnings",
      title: t.dashboard.recommendationWarningsTitle,
      detail: t.dashboard.recommendationWarningsDetail(warningCount),
      route: routes.berechnung,
      actionLabel: t.dashboard.recommendationOpen,
    });
  }
  if (dominant) {
    items.push({
      id: "dominant-budget",
      title: t.dashboard.recommendationDominantTitle,
      detail: t.dashboard.recommendationDominantDetail(
        dominant.label,
        showPercent(dominant.relativeContributionPercent),
      ),
      route: routes.berechnung,
      actionLabel: t.dashboard.recommendationOpen,
    });
  }
  if (hasResult && !validationRan) {
    items.push({
      id: "validation",
      title: t.dashboard.recommendationValidationTitle,
      detail: t.dashboard.recommendationValidationDetail,
      route: routes.validierung,
      actionLabel: t.dashboard.recommendationStart,
    });
  }
  if (hasResult && !exportedThisSession) {
    items.push({
      id: "export",
      title: t.dashboard.recommendationExportTitle,
      detail: t.dashboard.recommendationExportDetail,
      route: routes.export,
      actionLabel: t.dashboard.recommendationStart,
    });
  }
  return items;
}

function DashboardRecommendations({
  t,
  recommendations,
  onOpenDemo,
}: {
  t: Messages;
  recommendations: RecommendationItem[];
  onOpenDemo: () => void;
}) {
  return (
    <div data-testid="dashboard-recommendations">
      <ChartCard title={t.dashboard.recommendations}>
        {recommendations.length > 0 ? (
          <ol className="space-y-3">
            {recommendations.map((item, index) => (
              <li
                key={item.id}
                className="grid gap-3 rounded-md border border-border/80 p-3 sm:grid-cols-[auto_minmax(0,1fr)_auto] sm:items-center"
              >
                <Badge variant="secondary" className="w-fit">
                  {t.dashboard.priority(index + 1)}
                </Badge>
                <div className="min-w-0">
                  <p className="text-sm font-medium">{item.title}</p>
                  <p className="mt-0.5 text-xs text-muted-foreground">{item.detail}</p>
                </div>
                {item.action === "demo" ? (
                  <Button type="button" size="sm" onClick={onOpenDemo}>
                    {item.actionLabel}
                  </Button>
                ) : item.route ? (
                  <Button asChild size="sm" variant="outline">
                    <Link to={item.route}>{item.actionLabel}</Link>
                  </Button>
                ) : null}
              </li>
            ))}
          </ol>
        ) : (
          <p className="text-sm text-muted-foreground">{t.dashboard.recommendationsEmpty}</p>
        )}
      </ChartCard>
    </div>
  );
}

function DashboardHealthSummary({
  t,
  warningCount,
  errors,
  missingStepLabels,
}: {
  t: Messages;
  warningCount: number;
  errors: string[];
  missingStepLabels: string[];
}) {
  return (
    <div data-testid="dashboard-health-summary">
      <ChartCard title={t.dashboard.healthSummary}>
        <div className="space-y-3 text-sm">
          <HealthRow
            icon={<CircleAlert className="size-4 text-warning" aria-hidden />}
            label={t.dashboard.warningsCount}
            count={warningCount}
            detail={warningCount > 0 ? t.dashboard.warningSummary(warningCount) : t.warnings.none}
          />
          <HealthRow
            icon={<CircleX className="size-4 text-danger" aria-hidden />}
            label={t.dashboard.errorsCount}
            count={errors.length}
            detail={errors.length > 0 ? t.dashboard.errorSummary(errors.length) : t.dashboard.noErrors}
          />
          {errors.length > 0 ? (
            <ul className="space-y-1 pl-7 text-xs text-muted-foreground">
              {errors.map((error) => (
                <li key={error}>{error}</li>
              ))}
            </ul>
          ) : null}
          <HealthRow
            icon={<ListChecks className="size-4 text-info" aria-hidden />}
            label={t.dashboard.missingStepsCount}
            count={missingStepLabels.length}
            detail={
              missingStepLabels.length > 0
                ? missingStepLabels.join(", ")
                : t.dashboard.noMissingSteps
            }
          />
        </div>
      </ChartCard>
    </div>
  );
}

function HealthRow({
  icon,
  label,
  count,
  detail,
}: {
  icon: ReactNode;
  label: string;
  count: number;
  detail: string;
}) {
  return (
    <div className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-start gap-2">
      <span className="mt-0.5">{icon}</span>
      <div className="min-w-0">
        <p className="font-medium">{label}</p>
        <p className="break-words text-xs text-muted-foreground">{detail}</p>
      </div>
      <span className="font-mono tabular-nums">{count}</span>
    </div>
  );
}

function ProjectNameCard({ t, name }: { t: Messages; name: string | null }) {
  return (
    <div className="rounded-md border bg-background p-3 text-card-foreground" title={name ?? undefined}>
      <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
        {t.dashboard.loadedProject}
      </p>
      <p className="mt-2 break-words text-sm font-semibold leading-snug [display:-webkit-box] [-webkit-box-orient:vertical] [-webkit-line-clamp:3] [overflow:hidden]">
        {name ?? t.common.none}
      </p>
    </div>
  );
}
