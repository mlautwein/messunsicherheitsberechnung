import { describe, it, expect, vi, beforeEach } from "vitest";
import type { ReactNode } from "react";
import { render, screen, fireEvent, waitFor, within, renderHook, act } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import type { CalculateResponse, GumEvaluationResponse, UncertaintyProject } from "@/schemas";

// --- @/api mocken: nur evaluateGum, Rest unveraendert -----------------------
const apiMocks = vi.hoisted(() => ({ evaluateGum: vi.fn() }));
vi.mock("@/api", async (orig) => {
  const actual = await orig<typeof import("@/api")>();
  return { ...actual, evaluateGum: apiMocks.evaluateGum };
});

import { GufEvaluatePanel, useEvaluateGum } from "@/features/gum";
import { ResultRail } from "@/app/layout/ResultRail";
import { useGumStore } from "@/stores/gum-store";
import { useCalculationStore } from "@/stores/calculation-store";
import { useUiStore } from "@/stores/ui-store";
import { de } from "@/shared/i18n/messages.de";

const gumResult: GumEvaluationResponse = {
  methodKind: "GumGuf",
  measurand: { symbol: "y", name: "Summe", unit: "mg/L", value: 30 },
  standardUncertainty: 5,
  expandedUncertainty: 10,
  coverageFactor: 2,
  equation: "a + b",
  sensitivityCoefficients: [
    { symbol: "a", name: "Komponente A", sensitivityCoefficient: 1, evaluationPoint: 10 },
    { symbol: "b", name: "Komponente B", sensitivityCoefficient: 1, evaluationPoint: 20 },
  ],
  uncertaintyBudget: [
    {
      symbol: "a",
      name: "Komponente A",
      standardUncertainty: 4,
      sensitivityCoefficient: 1,
      contribution: 4,
      varianceContribution: 16,
      varianceSharePercent: 64,
    },
    {
      symbol: "b",
      name: "Komponente B",
      standardUncertainty: 3,
      sensitivityCoefficient: 1,
      contribution: 3,
      varianceContribution: 9,
      varianceSharePercent: 36,
    },
  ],
  warnings: [{ code: "gum.coverage-factor-defaulted", severity: "Info", message: "k = 2" }],
};

const project = {} as unknown as UncertaintyProject;

function wrapper({ children }: { children: ReactNode }) {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });
  return <QueryClientProvider client={client}>{children}</QueryClientProvider>;
}

beforeEach(() => {
  apiMocks.evaluateGum.mockReset();
  useGumStore.getState().clear();
  useCalculationStore.getState().clear();
});

describe("useEvaluateGum (Welle 2)", () => {
  it("speichert das GUF-Ergebnis und raeumt das Top-down-Ergebnis (eine aktive Methode)", async () => {
    apiMocks.evaluateGum.mockResolvedValue(gumResult);
    // Bestehendes Top-down-Ergebnis simulieren.
    useCalculationStore.setState({
      result: {} as unknown as CalculateResponse,
      explanation: null,
      calculatedAt: "x",
    });

    const { result } = renderHook(() => useEvaluateGum(), { wrapper });
    await act(async () => {
      await result.current.mutateAsync(project);
    });

    expect(apiMocks.evaluateGum).toHaveBeenCalledWith(project);
    expect(useGumStore.getState().result).toEqual(gumResult);
    expect(useCalculationStore.getState().result).toBeNull();
  });
});

describe("GufEvaluatePanel (Welle 2)", () => {
  it("loest die GUF-Berechnung aus und zeigt Sensitivitaeten, Budget und Trace", async () => {
    apiMocks.evaluateGum.mockResolvedValue(gumResult);
    render(<GufEvaluatePanel project={project} />, { wrapper });

    fireEvent.click(screen.getByRole("button", { name: de.gum.guf.evaluate }));

    await waitFor(() => expect(screen.getByTestId("gum-budget")).toBeInTheDocument());

    // Sensitivitaeten-Tabelle.
    const sens = screen.getByTestId("gum-sensitivities");
    expect(within(sens).getByText("Komponente A")).toBeInTheDocument();

    // Budget-Tabelle inkl. Varianzanteil.
    const budget = screen.getByTestId("gum-budget");
    expect(within(budget).getByText(/64\s*%/)).toBeInTheDocument();
    expect(within(budget).getByText(/36\s*%/)).toBeInTheDocument();

    // Trace zeigt die Gleichung.
    const trace = screen.getByTestId("gum-trace");
    expect(within(trace).getByText(/a \+ b/)).toBeInTheDocument();
  });

  it("zeigt vor der Berechnung den Leerzustand und keinen Budget-Block", () => {
    render(<GufEvaluatePanel project={project} />, { wrapper });
    expect(screen.getByText(de.gum.guf.noResult)).toBeInTheDocument();
    expect(screen.queryByTestId("gum-budget")).not.toBeInTheDocument();
  });
});

describe("ResultRail mit GUF-Ergebnis (Welle 2)", () => {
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

  it("zeigt das GUF-Ergebnis mit GUM/GUF-Badge in der Rail", () => {
    useGumStore.setState({ result: gumResult, evaluatedAt: "x" });
    render(<ResultRail />);
    expect(screen.getByText(de.gum.guf.badge)).toBeInTheDocument();
    expect(screen.getByText(de.gum.guf.combined)).toBeInTheDocument();
    // Erweiterte Unsicherheit (10) erscheint im Rail-Inhalt.
    expect(screen.getAllByText(/\b10\b/).length).toBeGreaterThan(0);
  });
});
