import { describe, expect, it, vi, beforeEach } from "vitest";
import type { ReactNode } from "react";
import { render, screen, fireEvent, waitFor, within } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { MemoryRouter } from "react-router-dom";
import { calculateRequestFixture, calculateResponseFixture } from "../fixtures";
import type {
  UncertaintyProject,
  CalculateResponse,
  RenderReportResponse,
  ReportVariant,
} from "@/schemas";
import type { ReportFormat } from "@/api";

const project = (calculateRequestFixture as { project: UncertaintyProject }).project;
const calcResponse = (calculateResponseFixture as { result: CalculateResponse }).result;

const apiMocks = vi.hoisted(() => ({ renderReport: vi.fn() }));

vi.mock("@/api", async (orig) => {
  const actual = await orig<typeof import("@/api")>();
  return { ...actual, renderReport: apiMocks.renderReport };
});

import { EngineError } from "@/api";
import { ReportPreviewPanel } from "@/features/reports";
import { useProjectStore } from "@/stores/project-store";
import { useCalculationStore } from "@/stores/calculation-store";

const sections: RenderReportResponse["sections"] = [
  {
    id: "result",
    title: "Ergebnis",
    kind: "result",
    rows: [{ label: "Wert", value: "10.15", unit: "mg/L" }],
    text: null,
  },
  {
    id: "trace",
    title: "Rechenweg",
    kind: "trace",
    rows: [{ label: "Schritte", value: "5", unit: null }],
    text: "S1: foo [f1]",
  },
];

function buildResponse(format: ReportFormat, variant: ReportVariant): RenderReportResponse {
  if (format === "csv") {
    return {
      format: "CSV",
      variant,
      contentType: "text/csv",
      contentEncoding: "utf-8",
      content:
        'Section;Key;Value;Unit\nErgebnis;Wert;10.15;mg/L\nErgebnis;"Wert; mit Semikolon";x;\n',
      bytes: 64,
      sections,
      metadata: null,
    };
  }
  if (format === "pdf") {
    return {
      format: "PDF",
      variant,
      contentType: "application/pdf",
      contentEncoding: "base64",
      content: "JVBERi0xLjQK",
      bytes: 2048,
      sections,
      metadata: null,
    };
  }
  return {
    format: "JSON",
    variant,
    contentType: "application/json",
    contentEncoding: "utf-8",
    content: '{\n  "reportId": "abc123",\n  "variant": "' + variant + '"\n}',
    bytes: 42,
    sections,
    metadata: null,
  };
}

function renderPanel() {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });
  function Wrap({ children }: { children: ReactNode }) {
    return (
      <QueryClientProvider client={client}>
        <MemoryRouter>{children}</MemoryRouter>
      </QueryClientProvider>
    );
  }
  return render(<ReportPreviewPanel />, { wrapper: Wrap });
}

beforeEach(() => {
  useProjectStore.getState().clear();
  useCalculationStore.getState().clear();
  apiMocks.renderReport.mockReset();
  apiMocks.renderReport.mockImplementation((_p: UncertaintyProject, f: ReportFormat, v: ReportVariant) =>
    Promise.resolve(buildResponse(f, v)),
  );
});

describe("ReportPreviewPanel", () => {
  it("rendert nichts ohne Projekt/Ergebnis", () => {
    useProjectStore.getState().setProject(project, "/p.json");
    renderPanel();
    expect(screen.queryByTestId("report-preview")).toBeNull();
  });

  it("zeigt den Leerzustand vor dem Laden und ruft die Engine nicht auf", () => {
    useProjectStore.getState().setProject(project, "/p.json");
    useCalculationStore.getState().setResult(calcResponse);
    renderPanel();

    expect(screen.getByTestId("report-preview")).toBeInTheDocument();
    expect(screen.getByText("Noch keine Vorschau")).toBeInTheDocument();
    expect(apiMocks.renderReport).not.toHaveBeenCalled();
  });

  it("laedt die JSON-Vorschau strukturiert aus der Engine", async () => {
    useProjectStore.getState().setProject(project, "/p.json");
    useCalculationStore.getState().setResult(calcResponse);
    renderPanel();

    fireEvent.click(screen.getByTestId("preview-format-json"));
    fireEvent.click(screen.getByTestId("report-preview-load"));

    await waitFor(() =>
      expect(screen.getByTestId("report-preview-content")).toBeInTheDocument(),
    );
    // Strukturierte Abschnitte (immer vorhanden)
    expect(screen.getByText("Ergebnis")).toBeInTheDocument();
    expect(screen.getByText("Rechenweg")).toBeInTheDocument();
    expect(screen.getByText("S1: foo [f1]")).toBeInTheDocument();
    // Roh-JSON strukturiert angezeigt
    expect(screen.getByTestId("report-preview-json").textContent).toContain("reportId");

    expect(apiMocks.renderReport).toHaveBeenCalledWith(
      expect.anything(),
      "json",
      "full",
      expect.anything(),
    );
  });

  it("wechselt das Format und zeigt CSV als Tabelle und als Text", async () => {
    useProjectStore.getState().setProject(project, "/p.json");
    useCalculationStore.getState().setResult(calcResponse);
    renderPanel();

    fireEvent.click(screen.getByTestId("preview-format-json"));
    fireEvent.click(screen.getByTestId("report-preview-load"));
    await waitFor(() => expect(screen.getByTestId("report-preview-json")).toBeInTheDocument());

    // Format auf CSV wechseln -> automatisches Nachladen (inhaltsadressiert).
    fireEvent.click(screen.getByTestId("preview-format-csv"));

    const table = await screen.findByTestId("report-preview-csv-table");
    // Header + Quoting (eingebettetes Semikolon) korrekt geparst.
    expect(within(table).getByText("Section")).toBeInTheDocument();
    expect(within(table).getByText("Wert; mit Semikolon")).toBeInTheDocument();

    // Auf Textansicht umschalten.
    fireEvent.click(screen.getByRole("button", { name: "Als Text anzeigen" }));
    expect(screen.getByTestId("report-preview-csv-text").textContent).toContain("Section;Key;Value;Unit");

    expect(apiMocks.renderReport).toHaveBeenCalledWith(
      expect.anything(),
      "csv",
      "full",
      expect.anything(),
    );
  });

  it("zeigt fuer PDF nur den Engine-Hinweis, kein Client-PDF", async () => {
    useProjectStore.getState().setProject(project, "/p.json");
    useCalculationStore.getState().setResult(calcResponse);
    renderPanel();

    // pdf ist Default-Format.
    fireEvent.click(screen.getByTestId("report-preview-load"));

    expect(await screen.findByTestId("report-preview-pdf-notice")).toBeInTheDocument();
    // Strukturierte Abschnitte trotzdem sichtbar.
    expect(screen.getByText("Ergebnis")).toBeInTheDocument();
    // Kein Roh-JSON/CSV fuer PDF.
    expect(screen.queryByTestId("report-preview-json")).toBeNull();
    expect(screen.queryByTestId("report-preview-csv-table")).toBeNull();
  });

  it("waehlt die Variante und uebergibt sie an die Engine", async () => {
    useProjectStore.getState().setProject(project, "/p.json");
    useCalculationStore.getState().setResult(calcResponse);
    renderPanel();

    fireEvent.click(screen.getByTestId("preview-variant-management"));
    fireEvent.click(screen.getByTestId("report-preview-load"));

    await waitFor(() =>
      expect(apiMocks.renderReport).toHaveBeenCalledWith(
        expect.anything(),
        "pdf",
        "management",
        expect.anything(),
      ),
    );
  });

  it("zeigt einen Engine-Fehler mit Handlungsempfehlung", async () => {
    apiMocks.renderReport.mockRejectedValueOnce(
      new EngineError({ code: "engine.unreachable", message: "Engine down" }),
    );
    useProjectStore.getState().setProject(project, "/p.json");
    useCalculationStore.getState().setResult(calcResponse);
    renderPanel();

    fireEvent.click(screen.getByTestId("report-preview-load"));

    expect(await screen.findByTestId("report-preview-error")).toBeInTheDocument();
    expect(screen.getByText("Engine nicht erreichbar.")).toBeInTheDocument();
  });
});
