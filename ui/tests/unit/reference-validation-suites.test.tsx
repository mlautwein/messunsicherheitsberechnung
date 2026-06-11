import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import { ReferenceValidationSuitesView } from "@/components/ReferenceValidationSuitesView";
import {
  handCalculatedReferenceSuite,
  invalidReferenceSuite,
  nordtestReferenceSuite,
} from "../fixtures/reference-validation-details";

describe("ReferenceValidationSuitesView", () => {
  it("zeigt Suite-, Case- und Metrikdetails aus der Engine-Antwort", () => {
    render(<ReferenceValidationSuitesView suites={[nordtestReferenceSuite]} />);

    expect(screen.getByText("Nordtest TR 537 Edition 4 - BOD CRM")).toBeInTheDocument();
    expect(screen.getByText("nordtest-tr537-bod-crm")).toBeInTheDocument();
    expect(screen.getByText("reference")).toBeInTheDocument();
    expect(screen.getByText("BOD in wastewater, internal quality control plus one CRM")).toBeInTheDocument();
    expect(screen.getByRole("table", { name: "Soll-Ist-Vergleiche" })).toBeInTheDocument();
    expect(screen.getByText("relativeUncertaintyPercent")).toBeInTheDocument();
    expect(screen.getAllByText("precision.too-few-values")).toHaveLength(2);
  });

  it("markiert Warncode-Abweichungen und zeigt Invalid-/Schemafehler", () => {
    render(<ReferenceValidationSuitesView suites={[invalidReferenceSuite]} />);

    expect(screen.getAllByText("Invalid")).toHaveLength(2);
    expect(screen.getByText("dummy")).toBeInTheDocument();
    expect(screen.getByText("$.cases[0]: Pflichtfeld 'project' fehlt.")).toBeInTheDocument();
    expect(screen.getByText("Testfall nicht auswertbar: Unknown validation metric 'x'.")).toBeInTheDocument();
    expect(screen.getByText("Warncode-Abweichung")).toBeInTheDocument();
    expect(screen.getByText("expected.warning")).toBeInTheDocument();
    expect(screen.getByText("other.warning")).toBeInTheDocument();
  });

  it("Snapshot Nordtest-Fall", () => {
    const { container } = render(<ReferenceValidationSuitesView suites={[nordtestReferenceSuite]} />);

    expect(container).toMatchSnapshot();
  });

  it("Snapshot hand-calculated Fall", () => {
    const { container } = render(
      <ReferenceValidationSuitesView suites={[handCalculatedReferenceSuite]} />,
    );

    expect(container).toMatchSnapshot();
  });
});
