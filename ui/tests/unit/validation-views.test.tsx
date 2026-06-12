import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import { ValidationRunView } from "@/components/ValidationRunView";
import { ReferenceReportSummary } from "@/components/ReferenceReportSummary";
import { validateResponseFixture } from "../fixtures";
import { referenceSuitesFixture } from "../fixtures/reference-validation-details";
import type {
  ValidateResponse,
  ValidationReport,
  ReferenceValidationReportLite,
} from "@/schemas";

const inlineReport = (validateResponseFixture as { result: ValidateResponse }).result.report;

describe("ValidationRunView", () => {
  it("zeigt Status und Faelle aus dem Engine-Report", () => {
    render(<ValidationRunView report={inlineReport} />);
    expect(screen.getByText("Inline-Projekt")).toBeInTheDocument();
    expect(screen.getAllByText("Passed").length).toBeGreaterThan(0);
  });

  it("rendert eine Soll/Ist-Tabelle, wenn Metriken vorhanden sind", () => {
    const report: ValidationReport = {
      reportId: "r1",
      generatedAt: "2026-01-01T00:00:00Z",
      status: "Passed",
      passed: true,
      schemaErrors: [],
      results: [
        {
          caseId: "c1",
          caseName: "Hand-Calculated hc-01",
          status: "Passed",
          passed: true,
          invalidReason: "",
          metrics: [],
          finalResults: [{ name: "U", expected: 0.5, actual: 0.5, unit: "mg/L", passed: true }],
          intermediateResults: [],
          missingWarningCodes: [],
        },
      ],
    };
    render(<ValidationRunView report={report} />);
    expect(screen.getByText("Hand-Calculated hc-01")).toBeInTheDocument();
    expect(screen.getByText("Endergebnisse (Soll/Ist)")).toBeInTheDocument();
    expect(screen.getByText("U")).toBeInTheDocument();
  });

  it("leerer Zustand ohne Report", () => {
    render(<ValidationRunView report={null} />);
    expect(screen.getByText("Noch keine Validierung")).toBeInTheDocument();
  });
});

describe("ReferenceReportSummary", () => {
  it("zeigt Aggregat (Status, Suiten, Faelle) und Referenzdetails", () => {
    const ref: ReferenceValidationReportLite = {
      status: "Passed",
      passed: true,
      suiteCount: 10,
      caseCount: 11,
    };
    render(
      <ReferenceReportSummary
        report={ref}
        suites={referenceSuitesFixture}
        referenceDir="/x/ref"
      />,
    );
    expect(
      screen.getByText((_, node) =>
        (node?.textContent ?? "").replace(/\s+/g, " ").trim() === "10 Suiten · 11 Faelle",
      ),
    ).toBeInTheDocument();
    expect(screen.getByText("Suites gesamt")).toBeInTheDocument();
    expect(screen.getByText("Cases gesamt")).toBeInTheDocument();
    expect(screen.getByText("Nordtest TR 537 Edition 4 - BOD CRM")).toBeInTheDocument();
    expect(screen.getByText("hc-bias-correction-residual")).toBeInTheDocument();
  });

  it("zeigt Hinweis, wenn kein Referenzordner gewaehlt ist", () => {
    render(<ReferenceReportSummary report={null} />);
    expect(screen.getByText("Kein Referenzordner gewaehlt")).toBeInTheDocument();
  });

  it("zeigt Hinweis, wenn Referenzvalidierung noch nicht lief", () => {
    render(<ReferenceReportSummary report={null} referenceDir="/x/ref" />);
    expect(screen.getByText("Referenzvalidierung nicht ausgefuehrt")).toBeInTheDocument();
  });
});
