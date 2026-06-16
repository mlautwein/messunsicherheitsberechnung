import { describe, it, expect, vi, beforeEach } from "vitest";
import type { ReactNode } from "react";
import { render, screen, fireEvent, waitFor, renderHook, act } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import type { CalculateResponse, MonteCarloRunResponse, UncertaintyProject } from "@/schemas";

// --- @/api mocken: nur runMonteCarlo, Rest unveraendert ---------------------
const apiMocks = vi.hoisted(() => ({ runMonteCarlo: vi.fn() }));
vi.mock("@/api", async (orig) => {
  const actual = await orig<typeof import("@/api")>();
  return { ...actual, runMonteCarlo: apiMocks.runMonteCarlo };
});

// recharts in jsdom: ResponsiveContainer braucht eine Groesse — stubben.
vi.mock("@/components/charts/MonteCarloHistogramChart", () => ({
  MonteCarloHistogramChart: ({ bins }: { bins: unknown[] }) => (
    <div data-testid="histogram-chart-stub">bins: {bins.length}</div>
  ),
}));

import { MonteCarloEvaluatePanel, useRunMonteCarlo } from "@/features/gum";
import { ResultRail } from "@/app/layout/ResultRail";
import { useMonteCarloStore } from "@/stores/mc-store";
import { useGumStore } from "@/stores/gum-store";
import { useCalculationStore } from "@/stores/calculation-store";
import { useUiStore } from "@/stores/ui-store";
import { de } from "@/shared/i18n/messages.de";

const mcResult: MonteCarloRunResponse = {
  methodKind: "GumMonteCarlo",
  measurand: { symbol: "y", name: "Summe", unit: "mg/L", value: 30 },
  mean: 30,
  standardUncertainty: 5,
  expandedUncertainty: 9.8,
  coverageInterval95: { lower: 20.2, upper: 39.8 },
  quantile2_5: 20.2,
  quantile97_5: 39.8,
  sampleCount: 100000,
  seed: 12345,
  equation: "a + b",
  histogram: [
    { lowerBound: 8, upperBound: 18.7, frequency: 2280 },
    { lowerBound: 18.7, upperBound: 29.3, frequency: 47720 },
    { lowerBound: 29.3, upperBound: 40, frequency: 50000 },
  ],
  warnings: [{ code: "mc.fixed-sample-count", severity: "Info", message: "fixed 100000" }],
};

const project = {} as unknown as UncertaintyProject;

function wrapper({ children }: { children: ReactNode }) {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });
  return <QueryClientProvider client={client}>{children}</QueryClientProvider>;
}

beforeEach(() => {
  apiMocks.runMonteCarlo.mockReset();
  useMonteCarloStore.getState().clear();
  useGumStore.getState().clear();
  useCalculationStore.getState().clear();
});

describe("useRunMonteCarlo (Welle 3)", () => {
  it("speichert das MC-Ergebnis und raeumt Top-down- und GUF-Ergebnis", async () => {
    apiMocks.runMonteCarlo.mockResolvedValue(mcResult);
    useCalculationStore.setState({
      result: {} as unknown as CalculateResponse,
      explanation: null,
      calculatedAt: "x",
    });
    useGumStore.setState({ result: { foo: 1 } as never, evaluatedAt: "x" });

    const { result } = renderHook(() => useRunMonteCarlo(), { wrapper });
    await act(async () => {
      await result.current.mutateAsync(project);
    });

    expect(apiMocks.runMonteCarlo).toHaveBeenCalledWith(project);
    expect(useMonteCarloStore.getState().result).toEqual(mcResult);
    expect(useCalculationStore.getState().result).toBeNull();
    expect(useGumStore.getState().result).toBeNull();
  });
});

describe("MonteCarloEvaluatePanel (Welle 3)", () => {
  it("loest die Simulation aus und zeigt Mittelwert, Intervall und Histogramm", async () => {
    apiMocks.runMonteCarlo.mockResolvedValue(mcResult);
    render(<MonteCarloEvaluatePanel project={project} />, { wrapper });

    fireEvent.click(screen.getByRole("button", { name: de.gum.mc.run }));

    await waitFor(() => expect(screen.getByTestId("mc-histogram")).toBeInTheDocument());
    expect(screen.getByText(de.gum.mc.mean)).toBeInTheDocument();
    expect(screen.getByText(de.gum.mc.interval95)).toBeInTheDocument();
    expect(screen.getByText(de.gum.mc.sampleCount)).toBeInTheDocument();
    expect(screen.getByTestId("histogram-chart-stub")).toBeInTheDocument();
  });

  it("zeigt vor der Simulation den Leerzustand und kein Histogramm", () => {
    render(<MonteCarloEvaluatePanel project={project} />, { wrapper });
    expect(screen.getByText(de.gum.mc.noResult)).toBeInTheDocument();
    expect(screen.queryByTestId("mc-histogram")).not.toBeInTheDocument();
  });
});

describe("ResultRail mit Monte-Carlo-Ergebnis (Welle 3)", () => {
  beforeEach(() => {
    window.matchMedia = ((query: string) =>
      ({
        matches: query.includes("min-width: 1280px"),
        media: query,
        onchange: null,
        addEventListener: () => {},
        removeEventListener: () => {},
        addListener: () => {},
        removeListener: () => {},
        dispatchEvent: () => false,
      }) as unknown as MediaQueryList) as typeof window.matchMedia;
    useUiStore.setState({ resultRailCollapsed: false, resultRailOverlayOpen: false });
  });

  it("zeigt das MC-Ergebnis mit Monte-Carlo-Badge, klar getrennt von TopDown/GUF", () => {
    useMonteCarloStore.setState({ result: mcResult, evaluatedAt: "x" });
    render(<ResultRail />);
    expect(screen.getByText(de.gum.mc.badge)).toBeInTheDocument();
    expect(screen.getByText(de.gum.mc.mean)).toBeInTheDocument();
    // GUF-spezifische Kennzeichnung darf NICHT erscheinen.
    expect(screen.queryByText(de.gum.guf.badge)).not.toBeInTheDocument();
  });
});
