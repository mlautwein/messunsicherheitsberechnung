import type { CalculateResponse, UncertaintyContribution } from "@/schemas";
import { formatNumber } from "@/shared/lib/number-format";
import {
  parseRoundingDescriptor,
  absoluteDecimals,
  relativeDecimals,
  formatRounded,
  DEFAULT_ROUNDING_PREFERENCES,
  type RoundingPreferences,
} from "@/shared/lib/rounding";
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
  prefs: RoundingPreferences = DEFAULT_ROUNDING_PREFERENCES,
): BudgetEntry[] {
  const unit = result.result.unit ?? "";
  // Einheitliche Rundung über den zentralen Service: absoluter Beitrag (uᵢ) auf
  // dieselben Stellen wie das Ergebnis, Varianzanteil (%) wie die relative
  // Unsicherheit. Der Varianzbeitrag (uᵢ², Diagnosegröße) bleibt hochaufgelöst.
  const descriptor = parseRoundingDescriptor(result.result.rounding);
  const aDec = absoluteDecimals(descriptor, prefs);
  const rDec = relativeDecimals(descriptor, prefs);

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
      standardDisplay: formatRounded(item.standardUncertainty, aDec, locale),
      varianceDisplay: formatNumber(item.varianceContribution, locale, { maximumFractionDigits: 6 }),
      percentDisplay: formatRounded(item.relativeContributionPercent, rDec, locale),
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
