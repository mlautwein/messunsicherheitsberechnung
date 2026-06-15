import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import type { CalculateResponse } from "@/schemas";
import { buildBudgetEntries, BudgetChart } from "@/components/charts";
import { de } from "@/shared/i18n/messages.de";

/**
 * Budget-Verständlichkeit (docs/21, Teil B): Der Prozentwert ist ein
 * Varianzanteil (kein Unsicherheitsbetrag). Die UI zeigt absoluten Beitrag,
 * Varianzbeitrag und Varianzanteil mit erklärenden Hilfetexten.
 */
const result = {
  result: { unit: "mg/L" },
  contributions: [
    {
      id: "bias",
      label: "Bias",
      category: "bias",
      standardUncertainty: 0.22,
      varianceContribution: 0.0484,
      relativeContributionPercent: 53,
    },
    {
      id: "precision",
      label: "Präzision",
      category: "precision",
      standardUncertainty: 0.16,
      varianceContribution: 0.0256,
      relativeContributionPercent: 27,
    },
  ],
} as unknown as CalculateResponse;

describe("Budget-Terminologie: Varianzanteil", () => {
  it("beschriftet den Anteil als Varianzanteil und zeigt drei Werte je Komponente", () => {
    const entries = buildBudgetEntries(result, de, "de-DE");
    render(<BudgetChart entries={entries} />);

    expect(screen.getByRole("columnheader", { name: de.charts.varianceShare })).toBeInTheDocument();
    expect(
      screen.getByRole("columnheader", { name: de.charts.absoluteContribution }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("columnheader", { name: de.charts.varianceContribution }),
    ).toBeInTheDocument();

    // Drei Werte der dominierenden Komponente.
    expect(screen.getByText("53 %")).toBeInTheDocument(); // Varianzanteil
    expect(screen.getByText("0,22 mg/L")).toBeInTheDocument(); // absoluter Beitrag (uᵢ)
    expect(screen.getByText("0,0484")).toBeInTheDocument(); // Varianzbeitrag (uᵢ²)
  });

  it("erklärt Varianzanteil, 100-%-Summe und kleinere Gesamtunsicherheit", () => {
    const entries = buildBudgetEntries(result, de, "de-DE");
    render(<BudgetChart entries={entries} />);
    expect(screen.getByText(de.charts.varianceShareHelp)).toBeInTheDocument();
    expect(screen.getByText(de.charts.sharesSumHelp)).toBeInTheDocument();
    expect(screen.getByText(de.charts.combinedSmallerHelp)).toBeInTheDocument();
  });
});
