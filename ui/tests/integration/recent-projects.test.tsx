import { describe, expect, it, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { calculateRequestFixture } from "../fixtures";
import type { UncertaintyProject } from "@/schemas";

const project = (calculateRequestFixture as { project: UncertaintyProject }).project;

vi.mock("@/api", async (orig) => {
  const actual = await orig<typeof import("@/api")>();
  const fx = await import("../fixtures");
  const p = (fx.calculateRequestFixture as { project: UncertaintyProject }).project;
  return {
    ...actual,
    loadProject: vi.fn().mockResolvedValue({ project: p, path: "/p.json" }),
    saveProject: vi.fn().mockResolvedValue({ path: "/saved.json", bytes: 42 }),
  };
});

import { AppProviders } from "@/app/providers/AppProviders";
import { ProjektPage } from "@/pages/ProjektPage";
import { useProjectStore } from "@/stores/project-store";
import { useCalculationStore } from "@/stores/calculation-store";
import { useRecentProjectsStore } from "@/stores/mru-store";

beforeEach(() => {
  useProjectStore.getState().clear();
  useCalculationStore.getState().clear();
  useRecentProjectsStore.getState().clear();
});

describe("MRU-Projektliste", () => {
  it("Projekt laden aktualisiert die zuletzt geoeffneten Projekte", async () => {
    render(
      <AppProviders>
        <MemoryRouter initialEntries={["/projekt"]}>
          <ProjektPage />
        </MemoryRouter>
      </AppProviders>,
    );

    fireEvent.change(screen.getByLabelText("Projektpfad"), { target: { value: "/p.json" } });
    fireEvent.click(screen.getByRole("button", { name: /^Laden$/ }));

    await waitFor(() =>
      expect(screen.getAllByText(project.name as string).length).toBeGreaterThan(0),
    );
    expect(screen.getByRole("button", { name: /Projekt oeffnen Synthetisches Beispielprojekt/ })).toBeInTheDocument();
    expect(screen.getByText("/p.json")).toBeInTheDocument();
    expect(screen.getByText("Geoeffnet")).toBeInTheDocument();
  });

  it("Projekt speichern aktualisiert die zuletzt gespeicherten Projekte", async () => {
    render(
      <AppProviders>
        <MemoryRouter initialEntries={["/projekt"]}>
          <ProjektPage />
        </MemoryRouter>
      </AppProviders>,
    );

    fireEvent.change(screen.getByLabelText("Projektpfad"), { target: { value: "/p.json" } });
    fireEvent.click(screen.getByRole("button", { name: /^Laden$/ }));
    await waitFor(() =>
      expect(screen.getAllByText(project.name as string).length).toBeGreaterThan(0),
    );

    fireEvent.change(screen.getByLabelText("Speicherpfad"), { target: { value: "/saved.json" } });
    fireEvent.click(screen.getByRole("button", { name: /^Speichern$/ }));

    await waitFor(() => expect(screen.getByText("Gespeichert")).toBeInTheDocument());
    expect(screen.getByText("/saved.json")).toBeInTheDocument();
  });
});
