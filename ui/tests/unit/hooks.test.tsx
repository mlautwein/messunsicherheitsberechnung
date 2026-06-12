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

import { useLoadProject, useSaveProject } from "@/features/project";
import { useCalculate } from "@/features/calculation";
import { useProjectStore } from "@/stores/project-store";
import { useCalculationStore } from "@/stores/calculation-store";
import { useRecentProjectsStore } from "@/stores/mru-store";

function wrapper({ children }: { children: ReactNode }) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return <QueryClientProvider client={client}>{children}</QueryClientProvider>;
}

beforeEach(() => {
  useProjectStore.getState().clear();
  useCalculationStore.getState().clear();
  useRecentProjectsStore.getState().clear();
});

describe("query hooks", () => {
  it("useLoadProject schreibt das geladene Projekt in den project-store", async () => {
    const { result } = renderHook(() => useLoadProject(), { wrapper });
    result.current.mutate("/p.json");
    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(useProjectStore.getState().project?.name).toBe(project.name);
  });

  it("useLoadProject aktualisiert die zuletzt geoeffneten Projekte", async () => {
    const { result } = renderHook(() => useLoadProject(), { wrapper });
    result.current.mutate("/p.json");
    await waitFor(() => expect(result.current.isSuccess).toBe(true));

    expect(useRecentProjectsStore.getState().entries[0]).toMatchObject({
      path: "/p.json",
      projectName: project.name,
      analyte: project.method.parameter,
      matrix: project.method.matrix,
      lastAction: "opened",
      exists: true,
    });
  });

  it("useLoadProject stellt uiMetadata im project-store wieder her", async () => {
    const { loadProject } = await import("@/api");
    vi.mocked(loadProject).mockResolvedValueOnce({
      project,
      path: "/p.json",
      uiMetadata: { description: "Beschreibung", remarks: "Bemerkung" },
    });
    const { result } = renderHook(() => useLoadProject(), { wrapper });
    result.current.mutate("/p.json");
    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(useProjectStore.getState().uiMetadata).toEqual({
      description: "Beschreibung",
      remarks: "Bemerkung",
    });
  });

  it("useLoadProject markiert einen MRU-Eintrag als fehlend, wenn die Engine die Projektdatei nicht findet", async () => {
    const { EngineError, loadProject } = await import("@/api");
    vi.mocked(loadProject).mockRejectedValueOnce(
      new EngineError({
        code: "project.not_found",
        message: "missing",
        endpoint: "load",
      }),
    );
    useRecentProjectsStore.getState().upsertProject("/missing.json", project, "opened");

    const { result } = renderHook(() => useLoadProject(), { wrapper });
    result.current.mutate("/missing.json");
    await waitFor(() => expect(result.current.isError).toBe(true));

    expect(useRecentProjectsStore.getState().entries[0]).toMatchObject({
      path: "/missing.json",
      exists: false,
    });
  });

  it("useSaveProject aktualisiert die zuletzt gespeicherten Projekte", async () => {
    const { saveProject } = await import("@/api");
    vi.mocked(saveProject).mockResolvedValueOnce({ path: "/saved.json", bytes: 42 });

    const { result } = renderHook(() => useSaveProject(), { wrapper });
    result.current.mutate({ project, path: "/saved.json" });
    await waitFor(() => expect(result.current.isSuccess).toBe(true));

    expect(useRecentProjectsStore.getState().entries[0]).toMatchObject({
      path: "/saved.json",
      projectName: project.name,
      lastAction: "saved",
      exists: true,
    });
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
