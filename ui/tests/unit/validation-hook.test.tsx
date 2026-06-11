import { describe, expect, it, vi, beforeEach } from "vitest";
import type { ReactNode } from "react";
import { renderHook, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { calculateRequestFixture, validateResponseFixture } from "../fixtures";
import type { UncertaintyProject, ValidateResponse } from "@/schemas";

const project = (calculateRequestFixture as { project: UncertaintyProject }).project;

vi.mock("@/api", async (orig) => {
  const actual = await orig<typeof import("@/api")>();
  const fx = await import("../fixtures");
  const res = (fx.validateResponseFixture as { result: ValidateResponse }).result;
  return { ...actual, validate: vi.fn().mockResolvedValue(res) };
});

import { useRunValidation } from "@/features/validation";
import { useProjectStore } from "@/stores/project-store";

function wrapper({ children }: { children: ReactNode }) {
  const client = new QueryClient({ defaultOptions: { mutations: { retry: false } } });
  return <QueryClientProvider client={client}>{children}</QueryClientProvider>;
}

beforeEach(() => useProjectStore.getState().clear());

describe("useRunValidation", () => {
  it("liefert den Validierungsbericht der Engine", async () => {
    useProjectStore.getState().setProject(project, "/p.json");
    const { result } = renderHook(() => useRunValidation(), { wrapper });
    result.current.mutate(null);
    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    const expected = (validateResponseFixture as { result: ValidateResponse }).result;
    expect(result.current.data?.report?.status).toBe(expected.report?.status);
  });

  it("schlaegt fehl ohne geladenes Projekt", async () => {
    const { result } = renderHook(() => useRunValidation(), { wrapper });
    result.current.mutate(null);
    await waitFor(() => expect(result.current.isError).toBe(true));
  });
});
