import { describe, it, expect, beforeEach } from "vitest";
import { render, screen } from "@testing-library/react";
import type { CalculateResponse } from "@/schemas";
import { ResultRail } from "@/app/layout/ResultRail";
import { useCalculationStore } from "@/stores/calculation-store";
import { useSettingsStore } from "@/stores/settings-store";
import { useUiStore } from "@/stores/ui-store";

/**
 * Rundungssystem (docs/21, Teil A) am Beispiel der Ergebnis-Rail:
 * - Automatik zeigt die GUM-gerundeten reported*-Werte (Stellen aus dem
 *   Engine-Deskriptor),
 * - Manuell wendet eine feste Stellenzahl auf die Rohwerte an.
 * Es wird nur die Darstellung geändert; die Engine-Werte bleiben unangetastet.
 */
const fakeResult = {
  result: {
    combinedStandardUncertainty: 0.26931,
    expandedUncertainty: 0.53861,
    reportedStandardUncertainty: 0.2693,
    reportedExpandedUncertainty: 0.5385,
    reportedValue: 10.15,
    relativeUncertaintyPercent: 5.31,
    coverageFactor: 2,
    unit: "mg/L",
    rounding:
      "standardUncertaintyDigits=4; relativePercentDigits=2; resultDecimalPlaces=4; midpoint=AwayFromZero",
  },
  profile: { id: "p", displayName: "P", basis: "ISO" },
  warnings: [],
  contributions: [
    {
      id: "bias",
      label: "Bias",
      category: "bias",
      standardUncertainty: 0.2141,
      varianceContribution: 0.04584,
      relativeContributionPercent: 80,
    },
  ],
} as unknown as CalculateResponse;

function setWideLayout(wide: boolean) {
  window.matchMedia = ((query: string) =>
    ({
      matches: query.includes("min-width: 1280px") ? wide : false,
      media: query,
      onchange: null,
      addEventListener: () => {},
      removeEventListener: () => {},
      addListener: () => {},
      removeListener: () => {},
      dispatchEvent: () => false,
    }) as unknown as MediaQueryList) as typeof window.matchMedia;
}

describe("Rundungssystem in der Ergebnisanzeige", () => {
  beforeEach(() => {
    setWideLayout(true);
    useUiStore.setState({ resultRailCollapsed: false, resultRailOverlayOpen: false });
    useCalculationStore.setState({ result: fakeResult, explanation: null, calculatedAt: null });
  });

  it("Automatik: zeigt die GUM-gerundeten reported*-Werte (4 Stellen)", () => {
    useSettingsStore.setState({ roundingMode: "auto", roundingDecimals: 4 });
    render(<ResultRail />);
    // reportedExpandedUncertainty = 0,5385 (nicht der Rohwert 0,53861).
    expect(screen.getByText("0,5385")).toBeInTheDocument();
    expect(screen.getByText("0,2693")).toBeInTheDocument();
  });

  it("Manuell: wendet die eingestellte Stellenzahl auf die Rohwerte an", () => {
    useSettingsStore.setState({ roundingMode: "manual", roundingDecimals: 2 });
    render(<ResultRail />);
    // Rohwert 0,53861 → 2 Stellen → 0,54; 0,26931 → 0,27.
    expect(screen.getByText("0,54")).toBeInTheDocument();
    expect(screen.getByText("0,27")).toBeInTheDocument();
    expect(screen.queryByText("0,5385")).not.toBeInTheDocument();
  });
});
