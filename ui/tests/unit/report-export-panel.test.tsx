import { describe, expect, it, vi, beforeEach } from "vitest";
import type { ReactNode } from "react";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { MemoryRouter } from "react-router-dom";
import {
  calculateRequestFixture,
  calculateResponseFixture,
  explainResponseFixture,
} from "../fixtures";
import type {
  UncertaintyProject,
  CalculateResponse,
  ExplainResponse,
} from "@/schemas";

const project = (calculateRequestFixture as { project: UncertaintyProject }).project;
const calcResponse = (calculateResponseFixture as { result: CalculateResponse }).result;
const explainResponse = (explainResponseFixture as { result: ExplainResponse }).result;

const apiMocks = vi.hoisted(() => ({
  explain: vi.fn(),
  exportReport: vi.fn(),
}));

vi.mock("@/api", async (orig) => {
  const actual = await orig<typeof import("@/api")>();
  return {
    ...actual,
    explain: apiMocks.explain,
    exportReport: apiMocks.exportReport,
  };
});

import { EngineError } from "@/api";
import { ReportExportPanel } from "@/features/reports";
import { useProjectStore } from "@/stores/project-store";
import { useCalculationStore } from "@/stores/calculation-store";

function renderPanel() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false }, mutations: { retry: false } } });
  function Wrap({ children }: { children: ReactNode }) {
    return (
      <QueryClientProvider client={client}>
        <MemoryRouter>{children}</MemoryRouter>
      </QueryClientProvider>
    );
  }
  return render(<ReportExportPanel />, { wrapper: Wrap });
}

beforeEach(() => {
  useProjectStore.getState().clear();
  useCalculationStore.getState().clear();
  apiMocks.explain.mockReset();
  apiMocks.exportReport.mockReset();
  apiMocks.explain.mockResolvedValue(explainResponse);
  apiMocks.exportReport.mockResolvedValue({ path: "/tmp/report.pdf", format: "PDF", bytes: 4096 });
});

describe("ReportExportPanel", () => {
  it("blockiert Export ohne Ergebnis (Leerzustand)", () => {
    useProjectStore.getState().setProject(project, "/p.json");
    renderPanel();
    expect(screen.getByText("Export nicht möglich")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /Bericht exportieren/ })).toBeNull();
  });

  it("laedt Explain automatisch und exportiert ueber die Engine", async () => {
    useProjectStore.getState().setProject(project, "/p.json");
    useCalculationStore.getState().setResult(calcResponse);

    renderPanel();

    expect(screen.getByText("Top-down")).toBeInTheDocument();
    fireEvent.change(screen.getByLabelText("Zielpfad"), { target: { value: "/tmp/report.pdf" } });
    const exportButton = screen.getByRole("button", { name: /Bericht exportieren/ });

    await waitFor(() => expect(screen.getByText("Rechenweg verfügbar")).toBeInTheDocument());
    await waitFor(() => expect(exportButton).toBeEnabled());

    fireEvent.click(exportButton);

    await waitFor(() => expect(screen.getByText("Bericht geschrieben.")).toBeInTheDocument());
    expect(screen.getByText("/tmp/report.pdf")).toBeInTheDocument();
    expect(screen.getByText("4096 Bytes")).toBeInTheDocument();
  });

  it("zeigt Explain-Fehler sichtbar und deaktiviert den Export", async () => {
    apiMocks.explain.mockRejectedValueOnce(
      new EngineError({ code: "engine.unreachable", message: "Engine down" }),
    );
    useProjectStore.getState().setProject(project, "/p.json");
    useCalculationStore.getState().setResult(calcResponse);

    renderPanel();

    fireEvent.change(screen.getByLabelText("Zielpfad"), { target: { value: "/tmp/report.pdf" } });

    expect(await screen.findByText("Engine getrennt")).toBeInTheDocument();
    expect(screen.getByText("Engine nicht erreichbar.")).toBeInTheDocument();
    expect(screen.getByText(/Rechenweg konnte nicht geladen werden/)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Bericht exportieren/ })).toBeDisabled();
    expect(apiMocks.exportReport).not.toHaveBeenCalled();
  });

  it("zeigt Explain-Timeout als Timeout und bietet Retry an", async () => {
    apiMocks.explain.mockRejectedValueOnce(
      new EngineError({ code: "engine.timeout", message: "Zeitueberschreitung" }),
    );
    useProjectStore.getState().setProject(project, "/p.json");
    useCalculationStore.getState().setResult(calcResponse);

    renderPanel();

    expect(await screen.findByText("Timeout")).toBeInTheDocument();
    expect(screen.getByText("Zeitüberschreitung bei der Engine.")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Rechenweg erneut laden" })).toBeEnabled();
    expect(screen.getByRole("button", { name: /Bericht exportieren/ })).toBeDisabled();
  });

  it("laedt Explain per Retry erneut und aktiviert danach den Export", async () => {
    apiMocks.explain
      .mockRejectedValueOnce(new EngineError({ code: "engine.timeout", message: "Timeout" }))
      .mockResolvedValueOnce(explainResponse);
    useProjectStore.getState().setProject(project, "/p.json");
    useCalculationStore.getState().setResult(calcResponse);

    renderPanel();
    fireEvent.change(screen.getByLabelText("Zielpfad"), { target: { value: "/tmp/report.pdf" } });

    const retry = await screen.findByRole("button", { name: "Rechenweg erneut laden" });
    fireEvent.click(retry);

    await waitFor(() => expect(screen.getByText("Rechenweg verfügbar")).toBeInTheDocument());
    expect(screen.getByRole("button", { name: /Bericht exportieren/ })).toBeEnabled();
  });
});
