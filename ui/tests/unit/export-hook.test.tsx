import { describe, expect, it, vi, beforeEach } from "vitest";
import type { ReactNode } from "react";
import { renderHook, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { calculateRequestFixture } from "../fixtures";
import type { UncertaintyProject } from "@/schemas";

const project = (calculateRequestFixture as { project: UncertaintyProject }).project;

vi.mock("@/api", async (orig) => {
  const actual = await orig<typeof import("@/api")>();
  return {
    ...actual,
    exportReport: vi.fn().mockResolvedValue({ path: "/out/report.pdf", format: "PDF", bytes: 2048 }),
  };
});

import { useExportReport } from "@/features/reports";
import { useProjectStore } from "@/stores/project-store";

function wrapper({ children }: { children: ReactNode }) {
  const client = new QueryClient({ defaultOptions: { mutations: { retry: false } } });
  return <QueryClientProvider client={client}>{children}</QueryClientProvider>;
}

beforeEach(() => useProjectStore.getState().clear());

describe("useExportReport", () => {
  it("liefert Pfad/Format/Bytes der Engine zurueck", async () => {
    useProjectStore.getState().setProject(project, "/p.json");
    const { result } = renderHook(() => useExportReport(), { wrapper });
    result.current.mutate({ format: "pdf", path: "/out/report.pdf" });
    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(result.current.data).toMatchObject({ format: "PDF", bytes: 2048 });
  });

  it("schlaegt fehl, wenn kein Projekt geladen ist", async () => {
    const { result } = renderHook(() => useExportReport(), { wrapper });
    result.current.mutate({ format: "pdf", path: "/out/report.pdf" });
    await waitFor(() => expect(result.current.isError).toBe(true));
  });
});
