import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import { CalculationTraceViewer } from "@/components/CalculationTraceViewer";
import { explainResponseFixture } from "../fixtures";
import type { CalculationExplanationDocument } from "@/schemas";

const document = (
  explainResponseFixture as { result: { explanation: CalculationExplanationDocument } }
).result.explanation;

/**
 * Audit-Treue (docs/15, Abschnitt 6.3 / 8.2): Explain-Werte werden VERBATIM
 * gerendert. Der Dezimalpunkt wird NICHT zu einem Komma lokalisiert, und die in
 * `finalResult` enthaltene Einheit wird nicht erneut angehaengt.
 */
describe("CalculationTraceViewer", () => {
  it("rendert Schritte und Formelnamen aus der Engine", () => {
    render(<CalculationTraceViewer explanation={document} />);
    expect(
      screen.getByText("Stichprobenstandardabweichung der Praezisionsdaten"),
    ).toBeInTheDocument();
  });

  it("rendert Engine-Strings unveraendert (kein Re-Format)", () => {
    render(<CalculationTraceViewer explanation={document} />);
    expect(screen.getAllByText("0.163299316186 mg/L").length).toBeGreaterThan(0);
    // Nicht lokalisiert: kein Dezimalkomma im Audit-String.
    expect(screen.queryByText("0,163299316186 mg/L")).toBeNull();
  });

  it("leerer Zustand ohne Dokument", () => {
    render(<CalculationTraceViewer explanation={null} />);
    expect(screen.getByText("Kein Rechenweg vorhanden")).toBeInTheDocument();
  });

  // Snapshot gegen die echte Engine-Sample-Antwort (Explain ist deterministisch).
  it("entspricht dem Engine-Response-Snapshot", () => {
    const { container } = render(<CalculationTraceViewer explanation={document} />);
    expect(container).toMatchSnapshot();
  });
});
