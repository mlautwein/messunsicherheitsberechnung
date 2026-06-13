import { describe, expect, it, beforeEach } from "vitest";
import { render, screen } from "@testing-library/react";
import { WarningHub } from "@/app/layout/WarningHub";
import { WarningPanel } from "@/components/WarningPanel";
import { useUiStore } from "@/stores/ui-store";
import { useCalculationStore } from "@/stores/calculation-store";
import { calculateResponseFixture } from "../fixtures";
import type { CalculateResponse } from "@/schemas";

const calcResponse = (calculateResponseFixture as { result: CalculateResponse }).result;

beforeEach(() => {
  useUiStore.setState({ warningHubOpen: false });
  useCalculationStore.getState().clear();
});

describe("WarningHub", () => {
  // Regression: ein per-render neu erzeugtes [] im Selector loeste eine
  // Render-Endlosschleife aus (von Playwright im Shell-Render entdeckt).
  it("rendert geschlossen ohne Endlosschleife", () => {
    const { container } = render(<WarningHub />);
    expect(container).toBeEmptyDOMElement();
  });

  it("zeigt die Engine-Warnungen, wenn geoeffnet", () => {
    useCalculationStore.getState().setResult(calcResponse);
    useUiStore.setState({ warningHubOpen: true });
    render(<WarningHub />);
    expect(screen.getByText("precision.too-few-values")).toBeInTheDocument();
  });

  it("zeigt Engine-Text verbatim und UI-Empfehlung nur als Zusatz", () => {
    render(
      <WarningPanel
        warnings={[
          {
            code: "validation.custom-check",
            message: "ENGINE ORIGINAL MESSAGE",
            severity: "Warning",
          },
        ]}
      />,
    );

    expect(screen.getByText("ENGINE ORIGINAL MESSAGE")).toBeInTheDocument();
    expect(screen.getByText(/Empfehlung:/)).toBeInTheDocument();
    expect(screen.getByText(/Validierungsbericht öffnen/)).toBeInTheDocument();
  });
});
