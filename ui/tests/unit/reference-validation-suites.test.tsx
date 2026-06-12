import { describe, expect, it } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import { ReferenceValidationSuitesView } from "@/components/ReferenceValidationSuitesView";
import {
  failedReferenceSuite,
  handCalculatedReferenceSuite,
  invalidReferenceSuite,
  nordtestReferenceSuite,
  suiteWithoutCases,
} from "../fixtures/reference-validation-details";

describe("ReferenceValidationSuitesView", () => {
  it("zeigt Suite-, Case- und Metrikdetails aus der Engine-Antwort", () => {
    render(<ReferenceValidationSuitesView suites={[nordtestReferenceSuite]} />);

    expect(screen.getByText("Suites gesamt")).toBeInTheDocument();
    expect(screen.getByText("Cases gesamt")).toBeInTheDocument();
    expect(screen.getByText("Nordtest TR 537 Edition 4 - BOD CRM")).toBeInTheDocument();
    expect(screen.getByText("nordtest-tr537-bod-crm")).toBeInTheDocument();
    expect(screen.getByText("reference")).toBeInTheDocument();
    expect(screen.getByText("BOD in wastewater, internal quality control plus one CRM")).toBeInTheDocument();

    fireEvent.click(screen.getByText("BOD in wastewater, internal quality control plus one CRM"));
    expect(screen.getByRole("table", { name: "Soll-Ist-Vergleiche" })).toBeInTheDocument();
    expect(screen.getByText("relativeUncertaintyPercent")).toBeInTheDocument();
    expect(screen.getAllByText("precision.too-few-values")).toHaveLength(2);
  });

  it("markiert Warncode-Abweichungen und zeigt Invalid-/Schemafehler", () => {
    render(<ReferenceValidationSuitesView suites={[invalidReferenceSuite]} />);

    expect(screen.getAllByText("Invalid").length).toBeGreaterThanOrEqual(2);
    expect(screen.getByText("dummy")).toBeInTheDocument();
    expect(screen.getByText("$.cases[0]: Pflichtfeld 'project' fehlt.")).toBeInTheDocument();
    expect(screen.getByText("Testfall nicht auswertbar: Unknown validation metric 'x'.")).toBeInTheDocument();
    expect(screen.getByText(/Warncode-Abweichung/)).toBeInTheDocument();
    expect(screen.getByText("expected.warning")).toBeInTheDocument();
    expect(screen.getByText("other.warning")).toBeInTheDocument();
  });

  it("zeigt einen Empty State, wenn keine Suites vorhanden sind", () => {
    render(<ReferenceValidationSuitesView suites={[]} />);

    expect(screen.getByText("Keine Referenzsuiten gefunden")).toBeInTheDocument();
    expect(screen.getByText(/Referenzordner ist leer/)).toBeInTheDocument();
  });

  it("sortiert Failed-/Invalid-Suites und -Cases vor Passed", () => {
    const { container } = render(
      <ReferenceValidationSuitesView
        suites={[nordtestReferenceSuite, failedReferenceSuite, invalidReferenceSuite]}
      />,
    );
    const text = container.textContent ?? "";

    expect(text.indexOf("Failed Suite")).toBeLessThan(
      text.indexOf("Nordtest TR 537 Edition 4 - BOD CRM"),
    );
    expect(text.indexOf("Broken Suite")).toBeLessThan(
      text.indexOf("Nordtest TR 537 Edition 4 - BOD CRM"),
    );
    expect(text.indexOf("Failed Case")).toBeLessThan(
      text.indexOf("Passed Case In Failed Suite"),
    );
  });

  it("rendert Passed-Cases standardmaessig eingeklappt", () => {
    render(<ReferenceValidationSuitesView suites={[nordtestReferenceSuite]} />);

    const details = screen
      .getByText("BOD in wastewater, internal quality control plus one CRM")
      .closest("details");

    expect(details).not.toBeNull();
    expect(details).not.toHaveAttribute("open");
  });

  it("rendert Failed-/Invalid-Cases standardmaessig aufgeklappt", () => {
    render(<ReferenceValidationSuitesView suites={[failedReferenceSuite]} />);

    const details = screen.getByText("Failed Case").closest("details");

    expect(details).not.toBeNull();
    expect(details).toHaveAttribute("open");
  });

  it("markiert fehlende erwartete Warncodes", () => {
    render(<ReferenceValidationSuitesView suites={[failedReferenceSuite]} />);

    expect(screen.getByText("missing.warning")).toBeInTheDocument();
    expect(screen.getByText("Fehlt erwartet")).toBeInTheDocument();
  });

  it("markiert unerwartet zusaetzliche Warncodes", () => {
    render(<ReferenceValidationSuitesView suites={[failedReferenceSuite]} />);

    expect(screen.getByText("extra.warning")).toBeInTheDocument();
    expect(screen.getByText("Unerwartet zusätzlich")).toBeInTheDocument();
  });

  it("filtert auf nur Abweichungen", () => {
    render(
      <ReferenceValidationSuitesView
        suites={[nordtestReferenceSuite, handCalculatedReferenceSuite, failedReferenceSuite]}
      />,
    );

    fireEvent.click(screen.getByRole("button", { name: "Nur Abweichungen" }));

    expect(screen.getByText("Failed Suite")).toBeInTheDocument();
    expect(screen.queryByText("Nordtest TR 537 Edition 4 - BOD CRM")).not.toBeInTheDocument();
    expect(
      screen.queryByText("RC-Validierung - Bias-Korrektur und Restunsicherheit (handgerechnet)"),
    ).not.toBeInTheDocument();
  });

  it("zeigt Suite ohne Cases als eigenen Empty State", () => {
    render(<ReferenceValidationSuitesView suites={[suiteWithoutCases]} />);

    expect(screen.getByText("Suite ohne Cases")).toBeInTheDocument();
  });
});
