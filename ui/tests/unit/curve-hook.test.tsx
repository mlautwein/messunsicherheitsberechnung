import { describe, expect, it } from "vitest";
import type { ReactNode } from "react";
import { renderHook, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { useEvaluateCurve } from "@/features/analysis";
import { calculateRequestFixture } from "../fixtures";
import type { UncertaintyProject } from "@/schemas";

const project = (calculateRequestFixture as { project: UncertaintyProject }).project;

function wrapper({ children }: { children: ReactNode }) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false }, mutations: { retry: false } } });
  return <QueryClientProvider client={client}>{children}</QueryClientProvider>;
}

describe("useEvaluateCurve", () => {
  it("liefert die Engine-Kurve (Stuetzstellen + Crossover) verbatim", async () => {
    const { result } = renderHook(() => useEvaluateCurve(), { wrapper });

    result.current.mutate({ project, range: { min: 1, max: 100, points: 10 } });

    await waitFor(() => expect(result.current.isSuccess).toBe(true));

    const data = result.current.data!;
    expect(data.profileId).toBe("iso-11352-2025");
    expect(data.profileVersion).toBe("2025.1");
    expect(data.unit).toBe("mg/L");
    expect(data.points).toHaveLength(10);
    expect(data.points[0]?.x).toBe(1);
    expect(data.points.at(-1)?.x).toBe(100);
    // Crossover stammt aus der Engine (UI berechnet keinen Crossover).
    expect(data.crossoverPoint?.x).toBe(5);
    expect(data.crossoverPoint?.absoluteValue).toBeGreaterThan(0);
  });
});
