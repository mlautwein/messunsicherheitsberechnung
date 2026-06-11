import { describe, expect, it, vi, beforeEach } from "vitest";
import type { ReactNode } from "react";
import { renderHook, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { calculateRequestFixture, calculateResponseFixture } from "../fixtures";
import type { UncertaintyProject, CalculateResponse } from "@/schemas";

const project = (calculateRequestFixture as { project: UncertaintyProject }).project;
const calcResponse = (calculateResponseFixture as { result: CalculateResponse }).result;

// Endpunkt-Funktionen mocken (kein Netzwerk im DOM-Env); queryKeys/EngineError real.
// Fixtures werden INNERHALB der Factory geladen (vi.mock wird hochgezogen).
vi.mock("@/api", async (orig) => {
  const actual = await orig<typeof import("@/api")>();
  const fx = await import("../fixtures");
  const p = (fx.calculateRequestFixture as { project: UncertaintyProject }).project;
  const c = (fx.calculateResponseFixture as { result: CalculateResponse }).result;
  return {
    ...actual,
    loadProject: vi.fn().mockResolvedValue({ project: p, path: "/p.json" }),
    saveProject: vi.fn().mockResolvedValue({ path: "/p.json", bytes: 42 }),
    calculate: vi.fn().mockResolvedValue(c),
  };
});

import { useLoadProject } from "@/features/project";
import { useCalculate } from "@/features/calculation";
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

describe("query hooks", () => {
  it("useLoadProject schreibt das geladene Projekt in den project-store", async () => {
    const { result } = renderHook(() => useLoadProject(), { wrapper });
    result.current.mutate("/p.json");
    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(useProjectStore.getState().project?.name).toBe(project.name);
  });

  it("useCalculate legt die Engine-Antwort im calculation-store ab", async () => {
    const { result } = renderHook(() => useCalculate(), { wrapper });
    result.current.mutate(project);
    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(useCalculationStore.getState().result?.result.combinedStandardUncertainty).toBe(
      calcResponse.result.combinedStandardUncertainty,
    );
  });
});
