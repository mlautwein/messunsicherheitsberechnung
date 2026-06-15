import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import type {
  CalculateResponse,
  DomainWarning,
  ReferenceValidationSuiteDetails,
  ValidationReport,
} from "@/schemas";
import {
  buildBudgetEntries,
  BudgetChart,
  summarizeBudget,
  categorizeWarningCode,
  groupWarningsByCategory,
  WarningDistribution,
  ValidationOverview,
  ValidationSummaryChart,
} from "@/components/charts";
import { de } from "@/shared/i18n/messages.de";

/**
 * Budget 2.0: Die UI konsumiert AUSSCHLIESSLICH `contributions[]` aus der
 * Engine — inklusive der dort berechneten Prozentanteile. Die UI sortiert
 * und formatiert nur (docs/17 §10.1).
 */
const fakeResult = {
  result: {
    combinedStandardUncertainty: 0.2693,
    expandedUncertainty: 0.5385,
    relativeUncertaintyPercent: 5.31,
    coverageFactor: 2,
    unit: "mg/L",
  },
  profile: { id: "iso-11352-2025", displayName: "ISO 11352", basis: "ISO 11352" },
  warnings: [] as DomainWarning[],
  contributions: [
    {
      id: "component-0",
      label: "Volumenmessung",
      standardUncertainty: 0.04,
      varianceContribution: 0.0016,
      relativeContributionPercent: 2.2,
      category: "additional",
    },
    {
      id: "bias",
      label: "Bias (Restanteil)",
      standardUncertainty: 0.2141,
      varianceContribution: 0.04584,
      relativeContributionPercent: 62.5,
      category: "bias",
    },
    {
      id: "precision",
      label: "Präzision",
      standardUncertainty: 0.1633,
      varianceContribution: 0.02667,
      relativeContributionPercent: 35.3,
      category: "precision",
    },
  ],
} as unknown as CalculateResponse;

describe("BudgetChart / buildBudgetEntries (Budget 2.0)", () => {
  it("übernimmt Engine-Beiträge verbatim und sortiert nur nach Anteil", () => {
    const entries = buildBudgetEntries(fakeResult, de, "de-DE");

    // Sortierung absteigend nach Engine-Prozentwert — keine Neuberechnung.
    expect(entries.map((e) => e.key)).toEqual(["bias", "precision", "component-0"]);
    const bias = entries[0];
    expect(bias.relativeContributionPercent).toBe(62.5);
    expect(bias.percentDisplay).toBe("62,5");
    expect(bias.standardDisplay).toBe("0,2141");
    expect(bias.varianceDisplay).toBe("0,04584");
    expect(bias.categoryLabel).toBe(de.charts.budgetCategories.bias);
  });

  it("fasst das Budget zusammen: Top, Anzahl, Dominanz > 50 %, Top-5", () => {
    const summary = summarizeBudget(fakeResult.contributions ?? []);
    expect(summary.count).toBe(3);
    expect(summary.top?.id).toBe("bias");
    expect(summary.dominant?.id).toBe("bias");
    expect(summary.topFive.map((c) => c.id)).toEqual(["bias", "precision", "component-0"]);

    const balanced = summarizeBudget(
      (fakeResult.contributions ?? []).map((c) => ({ ...c, relativeContributionPercent: 33.3 })),
    );
    expect(balanced.dominant).toBeNull();
  });

  it("rendert Tabellenfallback mit Prozent, Standardunsicherheit und Varianzbeitrag plus Legende", () => {
    const entries = buildBudgetEntries(fakeResult, de, "de-DE");
    render(<BudgetChart entries={entries} />);
    expect(screen.getByText("Dominierende Quelle: Bias (Restanteil) (62,5 %)")).toBeInTheDocument();
    expect(
      screen.getByText(/Unsicherheitsbudget: Bias \(Restanteil\): Varianzanteil 62,5 %/),
    ).toBeInTheDocument();
    expect(screen.getByText(de.charts.dominantWarning)).toBeInTheDocument();
    expect(screen.getByText("0,2141 mg/L")).toBeInTheDocument();
    expect(screen.getByText("62,5 %")).toBeInTheDocument();
    expect(screen.getByText("0,04584")).toBeInTheDocument();
    // Legende nach Kategorien (Label kann zusätzlich als Zeilenbeschriftung vorkommen).
    expect(screen.getAllByText(de.charts.budgetCategories.precision).length).toBeGreaterThan(0);
    expect(screen.getAllByText(de.charts.budgetCategories.additional).length).toBeGreaterThan(0);
  });

  it("zeigt den Leerzustand ohne Einträge", () => {
    render(<BudgetChart entries={[]} />);
    expect(screen.getByText(de.charts.budgetEmpty)).toBeInTheDocument();
  });

  it("überlebt den Wechsel gefüllt ↔ leer ohne Hook-/Render-Fehler (R2)", () => {
    // Rules of Hooks: alle Hooks laufen vor dem Leerzustand-return. Ein Wechsel
    // gefüllt ↔ leer derselben Instanz darf die Hook-Reihenfolge nicht ändern
    // (vorher: useMemo/useId nach dem early return → "Rendered fewer hooks").
    const entries = buildBudgetEntries(fakeResult, de, "de-DE");
    const { rerender } = render(<BudgetChart entries={[]} />);
    expect(screen.getByText(de.charts.budgetEmpty)).toBeInTheDocument();
    expect(() => {
      rerender(<BudgetChart entries={entries} />);
      rerender(<BudgetChart entries={[]} />);
      rerender(<BudgetChart entries={entries} />);
    }).not.toThrow();
    expect(screen.getAllByText(de.charts.budgetCategories.precision).length).toBeGreaterThan(0);
  });

  it("kapselt die Wertetabelle im Kompaktmodus in einen sr-only-Wrapper (kein Overflow)", () => {
    // Regression: `sr-only` direkt auf <table> klippt nicht (Tabellen-Layout
    // ignoriert width:1px) und erzeugt horizontalen Seiten-Overflow. Die Tabelle
    // muss in einem Block-Wrapper mit `sr-only` stecken, nicht selbst sr-only sein.
    const entries = buildBudgetEntries(fakeResult, de, "de-DE");
    const { container } = render(<BudgetChart entries={entries} compact />);
    const table = container.querySelector("table");
    expect(table).not.toBeNull();
    expect(table!.classList.contains("sr-only")).toBe(false);
    expect(table!.closest(".sr-only")).not.toBeNull();
  });
});

describe("WarningDistribution", () => {
  const warning = (code: string): DomainWarning =>
    ({ code, message: `Engine-Text ${code}`, severity: "Warning" }) as DomainWarning;

  it("gruppiert ausschließlich über Code-Präfixe", () => {
    expect(categorizeWarningCode("precision.too-few-values")).toBe("precision");
    expect(categorizeWarningCode("bias.single")).toBe("bias");
    expect(categorizeWarningCode("validation.x")).toBe("validation");
    expect(categorizeWarningCode("engine.y")).toBe("engine");
    expect(categorizeWarningCode("something.else")).toBe("other");

    const groups = groupWarningsByCategory([
      warning("precision.a"),
      warning("precision.b"),
      warning("custom.c"),
    ]);
    expect(groups).toEqual([
      { category: "precision", count: 2 },
      { category: "other", count: 1 },
    ]);
  });

  it("rendert Kategorien mit Zählern und Leerzustand", () => {
    const { rerender } = render(<WarningDistribution warnings={[warning("precision.a")]} />);
    expect(screen.getByText(de.warnings.categories.precision)).toBeInTheDocument();
    expect(screen.getByText("1")).toBeInTheDocument();
    rerender(<WarningDistribution warnings={[]} />);
    expect(screen.getByText(de.warnings.none)).toBeInTheDocument();
  });
});

describe("ValidationOverview", () => {
  const suites: ReferenceValidationSuiteDetails[] = [
    {
      suiteId: "s1",
      suiteName: "Suite Eins",
      dataStatus: "reference",
      status: "Failed",
      schemaErrors: [],
      cases: [
        {
          caseId: "c1",
          caseName: "Fall 1",
          status: "Passed",
          metricComparisons: [],
          expectedWarningCodes: [],
          actualWarningCodes: [],
          invalidReason: "",
        },
        {
          caseId: "c2",
          caseName: "Fall 2",
          status: "Failed",
          metricComparisons: [],
          expectedWarningCodes: [],
          actualWarningCodes: [],
          invalidReason: "",
        },
      ],
    },
  ];

  it("zeigt Suiten mit Statuszellen; Token bleibt im Tooltip sichtbar", () => {
    render(<ValidationOverview suites={suites} />);
    expect(screen.getByText("Suite Eins")).toBeInTheDocument();
    expect(screen.getByText("Fehlgeschlagen")).toBeInTheDocument();
    expect(screen.getByText("P")).toBeInTheDocument();
    expect(screen.getByText("F")).toBeInTheDocument();
    expect(screen.getByTitle("Fall 1: Bestanden (Passed)")).toBeInTheDocument();
    expect(screen.getByTitle("Fall 2: Fehlgeschlagen (Failed)")).toBeInTheDocument();
  });

  it("zeigt den Leerzustand ohne Suiten", () => {
    render(<ValidationOverview suites={[]} />);
    expect(screen.getByText(de.charts.noData)).toBeInTheDocument();
  });
});

describe("ValidationSummaryChart", () => {
  it("rendert eine Tabellenalternative für Status-Zählungen", () => {
    render(
      <ValidationSummaryChart
        report={
          {
            status: "Failed",
            results: [
              { status: "Passed" },
              { status: "Failed" },
              { status: "Invalid" },
            ],
          } as unknown as ValidationReport
        }
      />,
    );

    expect(screen.getByRole("table", { name: /Validierungs-Kennzahlen/ })).toBeInTheDocument();
    expect(screen.getByText(/Validierungs-Kennzahlen: 3 Fälle/)).toBeInTheDocument();
  });
});
