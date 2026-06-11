import { describe, expect, it, vi, beforeEach } from "vitest";
import type { ReactNode } from "react";
import { renderHook, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { calculateRequestFixture, calculateResponseFixture, explainResponseFixture } from "../fixtures";
import type { UncertaintyProject, CalculateResponse, ExplainResponse } from "@/schemas";

const project = (calculateRequestFixture as { project: UncertaintyProject }).project;
const calcResponse = (calculateResponseFixture as { result: CalculateResponse }).result;

// explain-Endpunkt mocken (kein Netzwerk im DOM-Env); Fixtures in der Factory.
vi.mock("@/api", async (orig) => {
  const actual = await orig<typeof import("@/api")>();
  const fx = await import("../fixtures");
  const exp = (fx.explainResponseFixture as { result: ExplainResponse }).result;
  return { ...actual, explain: vi.fn().mockResolvedValue(exp) };
});

import { useExplainCalculation } from "@/features/calculation";
import { useProjectStore } from "@/stores/project-store";
import { useCalculationStore } from "@/stores/calculation-store";

function wrapper({ children }: { children: ReactNode }) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return <QueryClientProvider client={client}>{children}</QueryClientProvider>;
}

beforeEach(() => {
  useProjectStore.getState().clear();
  useCalculationStore.getState().clear();
});

describe("useExplainCalculation", () => {
  it("ist inaktiv, solange keine Berechnung vorliegt", () => {
    useProjectStore.getState().setProject(project, "/p.json");
    const { result } = renderHook(() => useExplainCalculation(), { wrapper });
    expect(result.current.fetchStatus).toBe("idle");
    expect(result.current.data).toBeUndefined();
  });

  it("laedt das Explain-Dokument, wenn Projekt + Ergebnis vorhanden sind", async () => {
    useProjectStore.getState().setProject(project, "/p.json");
    useCalculationStore.getState().setResult(calcResponse);

    const { result } = renderHook(() => useExplainCalculation(), { wrapper });
    await waitFor(() => expect(result.current.isSuccess).toBe(true));

    const expected = (explainResponseFixture as { result: ExplainResponse }).result;
    expect(result.current.data?.explanation.items.length).toBe(expected.explanation.items.length);
    expect(result.current.data?.explanation.items[0]?.finalResult).toBe(
      expected.explanation.items[0]?.finalResult,
    );
  });
});
