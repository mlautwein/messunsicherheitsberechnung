import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import { CalculationTraceViewer } from "@/components/CalculationTraceViewer";
import type { CalculationTraceEntry } from "@/schemas";

/**
 * Audit-Treue (docs/15, Abschnitt 6.3 / 8.2): Trace-Werte werden VERBATIM
 * gerendert. Insbesondere wird der Dezimalpunkt NICHT zu einem Komma lokalisiert.
 */
describe("CalculationTraceViewer", () => {
  const trace: CalculationTraceEntry[] = [
    {
      stepId: "bias-single-reference",
      formulaId: "bias.single-reference",
      formulaName: "Bias-Komponente aus einer Referenz",
      output: "0.214087209644 mg/L",
      unit: "mg/L",
      inputs: { referenceValue: "10 mg/L" },
      intermediateResults: { bias: "0.2 mg/L" },
    },
  ];

  it("rendert Engine-Strings unveraendert (kein Re-Format)", () => {
    render(<CalculationTraceViewer trace={trace} />);
    expect(screen.getAllByText("0.214087209644 mg/L").length).toBeGreaterThan(0);
    // Nicht lokalisiert: kein Dezimalkomma im Audit-String.
    expect(screen.queryByText("0,214087209644 mg/L")).toBeNull();
  });
});
