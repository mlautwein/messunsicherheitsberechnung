import { describe, expect, it } from "vitest";
import { fireEvent, render, screen, within } from "@testing-library/react";
import { CalculationTraceViewer } from "@/components/CalculationTraceViewer";
import { calculateResponseFixture, explainResponseFixture } from "../fixtures";
import type { CalculateResponse, CalculationExplanationDocument } from "@/schemas";

const document = (
  explainResponseFixture as { result: { explanation: CalculationExplanationDocument } }
).result.explanation;
const rawTrace = (calculateResponseFixture as { result: CalculateResponse }).result.result.trace.filter((step) =>
  document.items.some((item) => item.formulaId === step.formulaId),
);

/**
 * Audit-Treue (docs/15, Abschnitt 6.3 / 8.2): Explain-Werte werden VERBATIM
 * gerendert. Der Dezimalpunkt wird NICHT zu einem Komma lokalisiert, und die in
 * `finalResult` enthaltene Einheit wird nicht erneut angehaengt.
 */
describe("CalculationTraceViewer", () => {
  it("rendert Schritte und Formelnamen aus der Engine", () => {
    render(<CalculationTraceViewer explanation={document} trace={rawTrace} />);
    const textTrace = within(screen.getByTestId("trace-text"));
    expect(
      textTrace.getByText("Stichprobenstandardabweichung der Praezisionsdaten"),
    ).toBeInTheDocument();
  });

  it("rendert Engine-Strings unveraendert (kein Re-Format)", () => {
    render(<CalculationTraceViewer explanation={document} trace={rawTrace} />);
    expect(screen.getAllByText("0.163299316186 mg/L").length).toBeGreaterThan(0);
    // Nicht lokalisiert: kein Dezimalkomma im Audit-String.
    expect(screen.queryByText("0,163299316186 mg/L")).toBeNull();
  });

  it("leerer Zustand ohne Dokument", () => {
    render(<CalculationTraceViewer explanation={null} />);
    expect(screen.getByText("Kein Rechenweg vorhanden")).toBeInTheDocument();
  });

  it("rendert TraceFlow mit Tastatursteuerung und Fallback-Liste", async () => {
    render(<CalculationTraceViewer explanation={document} trace={rawTrace} />);
    const graph = await screen.findByRole("application", { name: "Interaktiver TraceFlow-Graph" });

    expect(screen.getByTestId("trace-flow")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "TraceFlow vergrößern" })).toBeInTheDocument();
    expect(screen.getByText("Fallback-Liste")).toBeInTheDocument();

    graph.focus();
    fireEvent.keyDown(graph, { key: "ArrowRight" });
    fireEvent.keyDown(graph, { key: "Home" });
    expect(graph).toHaveFocus();
  });

  it("synchronisiert Graph-Auswahl mit dem Text-Trace", async () => {
    render(<CalculationTraceViewer explanation={document} trace={rawTrace} />);
    const graph = await screen.findByRole("application", { name: "Interaktiver TraceFlow-Graph" });
    const combinedFormula = within(graph).getByRole("button", {
      name: /Formel: Kombinierte Standardunsicherheit/,
    });

    fireEvent.click(combinedFormula);

    expect(screen.getByTestId("trace-entry-combined-standard-uncertainty")).toHaveAttribute(
      "data-selected",
      "true",
    );
  });

  it("synchronisiert Text-Trace-Klick mit dem Graph-Fokus", async () => {
    render(<CalculationTraceViewer explanation={document} trace={rawTrace} />);
    const graph = await screen.findByRole("application", { name: "Interaktiver TraceFlow-Graph" });
    const textTrace = within(screen.getByTestId("trace-text"));
    const combinedSummary = textTrace
      .getByText("Kombinierte Standardunsicherheit")
      .closest("summary");

    expect(combinedSummary).not.toBeNull();
    fireEvent.click(combinedSummary!);

    expect(
      within(graph).getByRole("button", { name: /Formel: Kombinierte Standardunsicherheit/ }),
    ).toHaveAttribute("aria-pressed", "true");
  });

  // Snapshot gegen den lesbaren Trace-Teil der echten Engine-Sample-Antwort.
  it("entspricht dem Engine-Response-Snapshot", () => {
    render(<CalculationTraceViewer explanation={document} trace={rawTrace} />);
    expect(screen.getByTestId("trace-text")).toMatchSnapshot();
  });
});
