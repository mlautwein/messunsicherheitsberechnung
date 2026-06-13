import { describe, it, expect } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import type { ReferenceValidationSuiteDetails, ValidationReport } from "@/schemas";
import {
  ValidationErrorNavigator,
  ValidationFailureHotspots,
  ValidationMatrix,
  ValidationSummaryChart,
  ValidationToleranceChart,
  buildValidationFailureEvents,
  buildValidationMatrixRows,
} from "@/components/charts";
import { de } from "@/shared/i18n/messages.de";

/** Validierungsanalyse 2.0 (Ausbaustufe B): nur vorhandene Engine-Daten. */
const suites: ReferenceValidationSuiteDetails[] = [
  {
    suiteId: "s1",
    suiteName: "Suite Eins",
    dataStatus: "reference",
    status: "Failed",
    schemaErrors: [],
    cases: [
      {
        caseId: "c-pass",
        caseName: "Fall Pass",
        status: "Passed",
        metricComparisons: [
          {
            metricName: "combinedStandardUncertainty",
            expected: 0.25,
            actual: 0.2693,
            tolerance: 0.05,
            difference: 0.0193,
            passed: true,
          },
        ],
        expectedWarningCodes: [],
        actualWarningCodes: [],
        invalidReason: "",
      },
      {
        caseId: "c-fail",
        caseName: "Fall Fail",
        status: "Failed",
        metricComparisons: [
          {
            metricName: "relativeUncertaintyPercent",
            expected: 10,
            actual: 12,
            tolerance: 0.1,
            difference: 2,
            passed: false,
          },
        ],
        expectedWarningCodes: ["missing.warning"],
        actualWarningCodes: ["extra.warning"],
        invalidReason: "",
      },
      {
        caseId: "c-invalid",
        caseName: "Fall Invalid",
        status: "Invalid",
        metricComparisons: [],
        expectedWarningCodes: [],
        actualWarningCodes: [],
        invalidReason: "Schema",
      },
    ],
  },
];

const inlineReport = {
  reportId: "r1",
  suiteName: "Inline",
  status: "Passed",
  generatedAt: "2026-06-12T00:00:00Z",
  results: [
    { caseId: "i1", caseName: "Inline 1", status: "Passed", finalResults: [], metrics: [] },
  ],
  schemaErrors: [],
} as unknown as ValidationReport;

describe("ValidationSummaryChart", () => {
  it("zeigt Gesamtanzahl, Erfolgsquote und Fail-/Invalid-Zähler aus Engine-Stati", () => {
    render(<ValidationSummaryChart report={inlineReport} suites={suites} />);
    // 1 Inline + 3 Referenzfälle = 4 gesamt; 2 Passed => 50 %.
    expect(screen.getAllByText(de.validation.cases).length).toBeGreaterThan(0);
    expect(screen.getByText("4")).toBeInTheDocument();
    expect(screen.getByText("50.0 %")).toBeInTheDocument();
    expect(screen.getByText(de.charts.failedCount)).toBeInTheDocument();
    expect(screen.getByText(de.charts.invalidCount)).toBeInTheDocument();
  });

  it("zeigt den Leerzustand ohne Fälle", () => {
    render(<ValidationSummaryChart report={null} suites={[]} />);
    expect(screen.getByText(de.charts.noData)).toBeInTheDocument();
  });
});

describe("ValidationMatrix", () => {
  it("zeigt Suite × Fall mit Status-Token im Tooltip und öffnet vorhandene Details per Klick", () => {
    render(
      <div>
        <ValidationMatrix suites={suites} />
        {/* Vorhandene Detailansicht (Anker wie in ReferenceValidationSuitesView). */}
        <details data-testid="case-details">
          <summary>Fall Fail</summary>
          <div data-validation-case-id="c-fail" tabIndex={-1}>
            Detailinhalt
          </div>
        </details>
      </div>,
    );

    const failCell = screen.getByTitle("Suite Eins / Fall Fail: Fehlgeschlagen (Failed)");
    expect(failCell).toHaveTextContent("F");

    const details = screen.getByTestId("case-details") as HTMLDetailsElement;
    expect(details.open).toBe(false);
    fireEvent.click(failCell);
    expect(details.open).toBe(true);
  });

  it("zeigt den Leerzustand ohne Suiten", () => {
    render(<ValidationMatrix suites={[]} />);
    expect(screen.getByText(de.charts.noData)).toBeInTheDocument();
  });

  it("rendert grosse Referenzsuiten in einem Fenster statt alle Zellen auf einmal", () => {
    const largeSuites: ReferenceValidationSuiteDetails[] = Array.from({ length: 51 }, (_, suiteIndex) => ({
      suiteId: `suite-${suiteIndex}`,
      suiteName: `Suite ${suiteIndex}`,
      dataStatus: "reference",
      status: "Passed",
      schemaErrors: [],
      cases: Array.from({ length: 501 }, (_, caseIndex) => ({
        caseId: `suite-${suiteIndex}-case-${caseIndex}`,
        caseName: `Case ${caseIndex}`,
        status: "Passed",
        metricComparisons: [],
        expectedWarningCodes: [],
        actualWarningCodes: [],
        invalidReason: "",
      })),
    }));

    expect(buildValidationMatrixRows(largeSuites)).toHaveLength(51);
    render(<ValidationMatrix suites={largeSuites} />);

    expect(screen.getByText("Anzeige: 30 von 51 Suiten, 4800 von 25551 Fällen")).toBeInTheDocument();
    fireEvent.click(screen.getByLabelText("Fälle: Weiter"));
    expect(screen.getByText("161-320 / 501")).toBeInTheDocument();
  }, 10_000);

  it("filtert und durchsucht die Suite-Fall-Matrix", () => {
    render(<ValidationMatrix suites={suites} />);

    fireEvent.click(screen.getByRole("button", { name: "Fehlgeschlagen" }));
    expect(screen.getByTitle("Suite Eins / Fall Fail: Fehlgeschlagen (Failed)")).toBeInTheDocument();
    expect(screen.queryByTitle("Suite Eins / Fall Pass: Bestanden (Passed)")).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Alle" }));
    fireEvent.change(screen.getByPlaceholderText(de.charts.validationMatrixSearch), {
      target: { value: "invalid" },
    });

    expect(screen.getByTitle("Suite Eins / Fall Invalid: Ungültig (Invalid)")).toBeInTheDocument();
    expect(screen.queryByTitle("Suite Eins / Fall Fail: Fehlgeschlagen (Failed)")).not.toBeInTheDocument();
  });
});

describe("ValidationFailureHotspots", () => {
  it("zeigt Fehlerschwerpunkte nach Fehler, Metrik, Suite und Kategorie", () => {
    render(<ValidationFailureHotspots suites={suites} />);

    expect(screen.getByText(de.charts.validationTopErrors)).toBeInTheDocument();
    expect(screen.getByText(de.charts.validationTopFailedMetrics)).toBeInTheDocument();
    expect(screen.getByText(de.charts.validationFrequencyBySuite)).toBeInTheDocument();
    expect(screen.getByText(de.charts.validationFrequencyByCategory)).toBeInTheDocument();
    expect(screen.getByText("relativeUncertaintyPercent")).toBeInTheDocument();
    expect(screen.getByText("Suite Eins")).toBeInTheDocument();
    expect(screen.getByText("Warncodes")).toBeInTheDocument();
  });

  it("baut Fehleranker fuer Navigation aus Suite-, Case-, Warn- und Metrikdaten", () => {
    const events = buildValidationFailureEvents(suites);

    expect(events.some((event) => event.category === "case-status")).toBe(true);
    expect(events.some((event) => event.category === "failed-metric")).toBe(true);
    expect(events.some((event) => event.category === "warning")).toBe(true);
    expect(events.some((event) => event.category === "invalid-reason")).toBe(true);
  });
});

describe("ValidationErrorNavigator", () => {
  it("springt zur ersten fehlerhaften Metrik und oeffnet die Detailzeile", () => {
    render(
      <div>
        <ValidationErrorNavigator suites={suites} />
        <details data-testid="metric-details">
          <summary>Fall Fail</summary>
          <div data-validation-metric-id="s1::c-fail::relativeUncertaintyPercent::0" tabIndex={-1}>
            relativeUncertaintyPercent
          </div>
        </details>
      </div>,
    );

    const details = screen.getByTestId("metric-details") as HTMLDetailsElement;
    expect(details.open).toBe(false);
    fireEvent.click(screen.getByRole("button", { name: /Erste fehlerhafte Metrik/ }));
    expect(details.open).toBe(true);
  });
});

describe("ValidationToleranceChart", () => {
  it("listet Abweichung und Toleranz je Metrik aus den Engine-Vergleichen", () => {
    render(<ValidationToleranceChart suites={suites} />);
    expect(screen.getAllByText(/combinedStandardUncertainty/).length).toBeGreaterThan(0);
    // Verbatim-Werte der Engine (Soll/Ist/Differenz/Toleranz) im Fallback.
    expect(screen.getByText("0.25")).toBeInTheDocument();
    expect(screen.getByText("0.2693")).toBeInTheDocument();
    expect(screen.getByText("0.0193")).toBeInTheDocument();
    expect(screen.getByText("0.05")).toBeInTheDocument();
  });

  it("zeigt den Leerzustand ohne Metriken", () => {
    render(<ValidationToleranceChart suites={[]} />);
    expect(screen.getByText(de.charts.noData)).toBeInTheDocument();
  });
});
