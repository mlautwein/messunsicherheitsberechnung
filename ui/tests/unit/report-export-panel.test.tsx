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
const explanation = (explainResponseFixture as { result: ExplainResponse }).result.explanation;

vi.mock("@/api", async (orig) => {
  const actual = await orig<typeof import("@/api")>();
  const fx = await import("../fixtures");
  const exp = (fx.explainResponseFixture as { result: ExplainResponse }).result;
  return {
    ...actual,
    explain: vi.fn().mockResolvedValue(exp),
    exportReport: vi.fn().mockResolvedValue({ path: "/tmp/report.pdf", format: "PDF", bytes: 4096 }),
  };
});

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
});

describe("ReportExportPanel", () => {
  it("blockiert Export ohne Ergebnis (Leerzustand)", () => {
    useProjectStore.getState().setProject(project, "/p.json");
    renderPanel();
    expect(screen.getByText("Export nicht moeglich")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /Bericht exportieren/ })).toBeNull();
  });

  it("exportiert ueber die Engine und zeigt Pfad/Format/Bytes", async () => {
    useProjectStore.getState().setProject(project, "/p.json");
    useCalculationStore.getState().setResult(calcResponse);
    useCalculationStore.getState().setExplanation(explanation); // Voraussetzung erfuellt

    renderPanel();

    fireEvent.change(screen.getByLabelText("Zielpfad"), { target: { value: "/tmp/report.pdf" } });
    fireEvent.click(screen.getByRole("button", { name: /Bericht exportieren/ }));

    await waitFor(() => expect(screen.getByText("Bericht geschrieben.")).toBeInTheDocument());
    expect(screen.getByText("/tmp/report.pdf")).toBeInTheDocument();
    expect(screen.getByText("4096 Bytes")).toBeInTheDocument();
  });
});
