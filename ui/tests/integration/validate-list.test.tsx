import { describe, expect, it, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { calculateRequestFixture } from "../fixtures";
import type { UncertaintyProject } from "@/schemas";

const project = (calculateRequestFixture as { project: UncertaintyProject }).project;

// validate liefert Inline-Report (echtes Sample) + Referenzdetails wie die
// echte Engine mit referenceDir. Nichts nachgerechnet.
vi.mock("@/api", async (orig) => {
  const actual = await orig<typeof import("@/api")>();
  const fx = await import("../fixtures");
  const details = await import("../fixtures/reference-validation-details");
  const inline = (fx.validateResponseFixture as { result: { report: unknown } }).result.report;
  return {
    ...actual,
    validate: vi.fn().mockResolvedValue({
      report: inline,
      referenceReport: { status: "Passed", passed: true, suiteCount: 10, caseCount: 11 },
      referenceSuites: details.referenceSuitesFixture,
    }),
  };
});

import { AppProviders } from "@/app/providers/AppProviders";
import { ValidierungPage } from "@/pages/ValidierungPage";
import { useProjectStore } from "@/stores/project-store";

beforeEach(() => {
  useProjectStore.getState().clear();
  useProjectStore.getState().setProject(project, "/p.json");
});

describe("End-to-End (UI): Validate -> Ergebnisliste", () => {
  it("zeigt Inline-Faelle und Referenzdetails aus der Engine", async () => {
    render(
      <AppProviders>
        <MemoryRouter>
          <ValidierungPage />
        </MemoryRouter>
      </AppProviders>,
    );

    fireEvent.click(screen.getByRole("button", { name: /Validierung ausfuehren/ }));

    await waitFor(() => expect(screen.getByText("Inline-Projekt")).toBeInTheDocument());
    // Referenz-Aggregat, Details und Gesamtstatus
    expect(screen.getByText("11")).toBeInTheDocument();
    expect(screen.getByText("Gesamtstatus:")).toBeInTheDocument();
    expect(screen.getByText("Suites gesamt")).toBeInTheDocument();
    expect(screen.getByText("Cases gesamt")).toBeInTheDocument();
    expect(screen.getByText("Nordtest TR 537 Edition 4 - BOD CRM")).toBeInTheDocument();
    expect(screen.getByText("nordtest-tr537-bod-crm-001")).toBeInTheDocument();
    fireEvent.click(screen.getByText("BOD in wastewater, internal quality control plus one CRM"));
    expect(screen.getByText("relativeUncertaintyPercent")).toBeInTheDocument();
    expect(screen.getAllByText("precision.too-few-values").length).toBeGreaterThanOrEqual(2);
  });
});
