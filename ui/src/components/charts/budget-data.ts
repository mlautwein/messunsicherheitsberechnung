import type { CalculateResponse, UncertaintyContribution } from "@/schemas";
import { formatNumber } from "@/shared/lib/number-format";
import type { Messages } from "@/shared/i18n";

export interface BudgetEntry {
  key: string;
  label: string;
  standardUncertainty: number;
  varianceContribution: number;
  relativeContributionPercent: number;
  category: string;
  unit: string;
  standardDisplay: string;
  varianceDisplay: string;
  percentDisplay: string;
  categoryLabel: string;
}

function categoryLabel(messages: Messages, category: string): string {
  return messages.charts.budgetCategories[category] ?? category;
}

export function buildBudgetEntries(
  result: CalculateResponse,
  messages: Messages,
  locale: string,
): BudgetEntry[] {
  const unit = result.result.unit ?? "";
  const show = (value: number, maximumFractionDigits = 20) =>
    formatNumber(value, locale, { maximumFractionDigits });

  return [...(result.contributions ?? [])]
    .sort((left, right) => right.relativeContributionPercent - left.relativeContributionPercent)
    .map((item) => ({
      key: item.id,
      label: item.label,
      standardUncertainty: item.standardUncertainty,
      varianceContribution: item.varianceContribution,
      relativeContributionPercent: item.relativeContributionPercent,
      category: item.category,
      unit,
      standardDisplay: show(item.standardUncertainty),
      varianceDisplay: show(item.varianceContribution),
      percentDisplay: show(item.relativeContributionPercent, 2),
      categoryLabel: categoryLabel(messages, item.category),
    }));
}

export function summarizeBudget(contributions: UncertaintyContribution[]) {
  const sorted = [...contributions].sort(
    (left, right) => right.relativeContributionPercent - left.relativeContributionPercent,
  );
  const top = sorted[0] ?? null;
  return {
    top,
    count: contributions.length,
    dominant: top && top.relativeContributionPercent > 50 ? top : null,
    topFive: sorted.slice(0, 5),
  };
}
