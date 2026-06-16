import { lazy, Suspense, type ComponentProps, type ReactNode } from "react";
import { useT } from "@/shared/i18n";

export const LazyBudgetChart = lazy(() =>
  import("./BudgetChart").then((module) => ({ default: module.BudgetChart })),
);

export const LazyUncertaintyCurveChart = lazy(() =>
  import("./UncertaintyCurveChart").then((module) => ({ default: module.UncertaintyCurveChart })),
);

export const LazyMonteCarloHistogramChart = lazy(() =>
  import("./MonteCarloHistogramChart").then((module) => ({
    default: module.MonteCarloHistogramChart,
  })),
);

export const LazyHistoryTrendChart = lazy(() =>
  import("./HistoryTrendChart").then((module) => ({ default: module.HistoryTrendChart })),
);

export const LazyValidationSummaryChart = lazy(() =>
  import("./ValidationAnalysis").then((module) => ({ default: module.ValidationSummaryChart })),
);

export const LazyValidationMatrix = lazy(() =>
  import("./ValidationAnalysis").then((module) => ({ default: module.ValidationMatrix })),
);

export const LazyValidationToleranceChart = lazy(() =>
  import("./ValidationAnalysis").then((module) => ({ default: module.ValidationToleranceChart })),
);

export const LazyValidationErrorNavigator = lazy(() =>
  import("./ValidationAnalysis").then((module) => ({ default: module.ValidationErrorNavigator })),
);

export const LazyValidationFailureHotspots = lazy(() =>
  import("./ValidationAnalysis").then((module) => ({ default: module.ValidationFailureHotspots })),
);

export function ChartSuspense({
  children,
  compact = false,
}: {
  children: ReactNode;
  compact?: boolean;
}) {
  return <Suspense fallback={<ChartFallback compact={compact} />}>{children}</Suspense>;
}

export function LazyBudgetChartWithFallback(props: ComponentProps<typeof LazyBudgetChart>) {
  if (props.entries.length === 0) return <BudgetEmptyFallback />;
  return (
    <ChartSuspense compact={props.compact}>
      <LazyBudgetChart {...props} />
    </ChartSuspense>
  );
}

function BudgetEmptyFallback() {
  const t = useT();
  return (
    <p className="text-sm text-muted-foreground" aria-live="polite">
      {t.charts.budgetEmpty}
    </p>
  );
}

function ChartFallback({ compact }: { compact?: boolean }) {
  return (
    <div
      className="animate-pulse rounded-md bg-muted/50"
      style={{ height: compact ? 150 : 240 }}
      aria-hidden
    />
  );
}
