import { describe, it, expect, beforeEach } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { CalculateResponse } from "@/schemas";
import { ResultRail } from "@/app/layout/ResultRail";
import { useCalculationStore } from "@/stores/calculation-store";
import {
  useUiStore,
  RESULT_RAIL_DEFAULT_WIDTH,
  RESULT_RAIL_MIN_WIDTH,
  RESULT_RAIL_MAX_WIDTH,
} from "@/stores/ui-store";
import { de } from "@/shared/i18n/messages.de";

const fakeResult = {
  result: {
    precisionStandardUncertainty: 0.1,
    biasStandardUncertainty: 0.2,
    combinedStandardUncertainty: 0.2693,
    expandedUncertainty: 0.5385,
    relativeUncertaintyPercent: 5.31,
    coverageFactor: 2,
    unit: "mg/L",
  },
  profile: { id: "p", displayName: "P", basis: "ISO" },
  warnings: [{ code: "precision.too-few-values", message: "x", severity: "Warning" }],
  contributions: [
    {
      id: "precision",
      label: "Präzision",
      category: "precision",
      standardUncertainty: 0.1,
      varianceContribution: 0.01,
      relativeContributionPercent: 20,
    },
    {
      id: "bias",
      label: "Bias",
      category: "bias",
      standardUncertainty: 0.2,
      varianceContribution: 0.04,
      relativeContributionPercent: 80,
    },
  ],
} as unknown as CalculateResponse;

/** matchMedia-Stub aus tests/setup.ts gezielt auf schmal/breit umschalten. */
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

describe("ResultRail (drei Zustände, docs/17 §2.3)", () => {
  beforeEach(() => {
    setWideLayout(true);
    useUiStore.setState({ resultRailCollapsed: false, resultRailOverlayOpen: false });
    useCalculationStore.setState({ result: fakeResult, explanation: null, calculatedAt: null });
  });

  it("zeigt ausgeklappt Kennzahlen, Budget und Einklapp-Button", () => {
    render(<ResultRail />);
    expect(screen.getByRole("complementary", { name: de.shell.resultRailLabel })).toBeInTheDocument();
    expect(screen.getByText(de.calculation.combined)).toBeInTheDocument();
    expect(screen.getByText("0,5385")).toBeInTheDocument();
    expect(screen.getByText(de.charts.topContribution)).toBeInTheDocument();
    expect(screen.getAllByText("Bias").length).toBeGreaterThan(0);
    expect(screen.getAllByText(/80 %/).length).toBeGreaterThan(0);
    expect(screen.getByText(/Budget-Zusammenfassung:/)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: de.shell.resultRailCollapse })).toBeInTheDocument();
  });

  it("klappt zur Mini-Leiste ein: Kernwert, Warnungszähler, Ausklapp-Button — nie ganz weg", () => {
    render(<ResultRail />);
    fireEvent.click(screen.getByRole("button", { name: de.shell.resultRailCollapse }));

    const expandButton = screen.getByRole("button", { name: de.shell.resultRailExpand });
    expect(expandButton).toBeInTheDocument();
    // Persistierter Zustand im ui-store.
    expect(useUiStore.getState().resultRailCollapsed).toBe(true);
    // Warnungszähler bleibt sichtbar.
    expect(screen.getByText("1")).toBeInTheDocument();
    // Voller Wert bleibt über title erreichbar (Mini-Anzeige ist gekürzt).
    expect(screen.getByTitle(`${de.calculation.expanded}: 0,5385 mg/L`)).toBeInTheDocument();

    fireEvent.click(expandButton);
    expect(useUiStore.getState().resultRailCollapsed).toBe(false);
  });

  it("öffnet auf schmalen Fenstern ein Overlay und schließt es mit Escape mit Fokus-Rückgabe", async () => {
    const user = userEvent.setup();
    setWideLayout(false);
    render(<ResultRail />);

    // Schmal: nur Mini-Leiste, kein Inline-Panel.
    const trigger = screen.getByRole("button", { name: de.shell.resultRailExpand });
    await user.click(trigger);
    const dialog = screen.getByRole("dialog", { name: de.shell.resultRailLabel });
    expect(dialog).toBeInTheDocument();
    expect(dialog).toHaveFocus();
    expect(screen.getByText(de.calculation.combined)).toBeInTheDocument();

    await user.keyboard("{Escape}");
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(trigger).toHaveFocus();
  });

  it("zeigt ohne Ergebnis den Leerzustand", () => {
    useCalculationStore.setState({ result: null, explanation: null, calculatedAt: null });
    render(<ResultRail />);
    expect(screen.getByText(de.shell.resultRailEmpty)).toBeInTheDocument();
  });
});

describe("ResultRail Resize (docs/17 §2.3, UX-P2)", () => {
  beforeEach(() => {
    setWideLayout(true);
    useUiStore.setState({
      resultRailCollapsed: false,
      resultRailOverlayOpen: false,
      resultRailWidth: RESULT_RAIL_DEFAULT_WIDTH,
    });
    useCalculationStore.setState({ result: fakeResult, explanation: null, calculatedAt: null });
  });

  const getHandle = () => screen.getByRole("separator", { name: de.shell.resultRailResize });

  it("zeigt im ausgeklappten Inline-Zustand einen Resize-Handle mit ARIA-Werten", () => {
    render(<ResultRail />);
    const handle = getHandle();
    expect(handle).toHaveAttribute("aria-orientation", "vertical");
    expect(handle).toHaveAttribute("aria-valuemin", String(RESULT_RAIL_MIN_WIDTH));
    expect(handle).toHaveAttribute("aria-valuemax", String(RESULT_RAIL_MAX_WIDTH));
    expect(handle).toHaveAttribute("aria-valuenow", String(RESULT_RAIL_DEFAULT_WIDTH));
  });

  it("ändert die Breite per Tastatur (ArrowLeft/Right, Home, End) und persistiert sie", () => {
    render(<ResultRail />);
    const handle = getHandle();
    fireEvent.keyDown(handle, { key: "ArrowLeft" }); // breiter
    expect(useUiStore.getState().resultRailWidth).toBe(RESULT_RAIL_DEFAULT_WIDTH + 16);
    fireEvent.keyDown(handle, { key: "ArrowRight" }); // schmaler
    expect(useUiStore.getState().resultRailWidth).toBe(RESULT_RAIL_DEFAULT_WIDTH);
    fireEvent.keyDown(handle, { key: "Home" });
    expect(useUiStore.getState().resultRailWidth).toBe(RESULT_RAIL_MIN_WIDTH);
    fireEvent.keyDown(handle, { key: "End" });
    expect(useUiStore.getState().resultRailWidth).toBe(RESULT_RAIL_MAX_WIDTH);
    expect(getHandle()).toHaveAttribute("aria-valuenow", String(RESULT_RAIL_MAX_WIDTH));
  });

  it("hält die untere Grenze 280 ein (Clamp)", () => {
    useUiStore.setState({ resultRailWidth: RESULT_RAIL_MIN_WIDTH });
    render(<ResultRail />);
    fireEvent.keyDown(getHandle(), { key: "ArrowRight" }); // würde verschmälern
    expect(useUiStore.getState().resultRailWidth).toBe(RESULT_RAIL_MIN_WIDTH);
  });

  it("hält die obere Grenze 520 ein (Clamp)", () => {
    useUiStore.setState({ resultRailWidth: RESULT_RAIL_MAX_WIDTH });
    render(<ResultRail />);
    fireEvent.keyDown(getHandle(), { key: "ArrowLeft" }); // würde verbreitern
    expect(useUiStore.getState().resultRailWidth).toBe(RESULT_RAIL_MAX_WIDTH);
  });

  it("ändert die Breite per Pointer-Drag und persistiert beim Loslassen", () => {
    render(<ResultRail />);
    const handle = getHandle();
    fireEvent.pointerDown(handle, { button: 0, pointerId: 1, clientX: 1000 });
    fireEvent.pointerMove(handle, { pointerId: 1, clientX: 960 }); // 40 px nach links → breiter
    expect(getHandle()).toHaveAttribute("aria-valuenow", String(RESULT_RAIL_DEFAULT_WIDTH + 40));
    fireEvent.pointerUp(handle, { pointerId: 1, clientX: 960 });
    expect(useUiStore.getState().resultRailWidth).toBe(RESULT_RAIL_DEFAULT_WIDTH + 40);
  });

  it("zeigt im eingeklappten und im Overlay-Zustand keinen Resize-Handle", () => {
    useUiStore.setState({ resultRailCollapsed: true });
    const { unmount } = render(<ResultRail />);
    expect(screen.queryByRole("separator")).not.toBeInTheDocument();
    unmount();

    setWideLayout(false);
    useUiStore.setState({ resultRailCollapsed: false, resultRailOverlayOpen: true });
    render(<ResultRail />);
    expect(screen.queryByRole("separator")).not.toBeInTheDocument();
  });
});
