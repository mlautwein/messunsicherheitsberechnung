import type { ReactNode } from "react";
import { describe, expect, it, beforeEach } from "vitest";
import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { AppProviders } from "@/app/providers/AppProviders";
import { BerechnungPage } from "@/pages/BerechnungPage";
import { DashboardPage } from "@/pages/DashboardPage";
import { ExportPage } from "@/pages/ExportPage";
import { RechenwegPage } from "@/pages/RechenwegPage";
import { normalizeMethodKind } from "@/components/MethodKindBadge";
import { useProjectStore } from "@/stores/project-store";
import { useCalculationStore } from "@/stores/calculation-store";
import { calculateRequestFixture } from "../fixtures";
import type { UncertaintyProject } from "@/schemas";
import { de } from "@/shared/i18n/messages.de";

const project = (calculateRequestFixture as { project: UncertaintyProject }).project;

function renderWithProviders(children: ReactNode) {
  return render(
    <AppProviders>
      <MemoryRouter>{children}</MemoryRouter>
    </AppProviders>,
  );
}

function expectBadge() {
  expect(
    screen.getByLabelText(`Unsicherheitsmethode ${de.methodKind.values.TopDown}`),
  ).toHaveTextContent(`${de.methodKind.label}: ${de.methodKind.values.TopDown}`);
}

beforeEach(() => {
  useProjectStore.getState().clear();
  useCalculationStore.getState().clear();
  useProjectStore.getState().setProject({ ...project, methodKind: "TopDown" }, "/p.json");
});

describe("MethodKindBadge", () => {
  it("normalisiert Altwerte ohne methodKind auf TopDown", () => {
    expect(normalizeMethodKind(undefined)).toBe("TopDown");
    expect(normalizeMethodKind("unbekannt")).toBe("TopDown");
    expect(normalizeMethodKind("GumMonteCarlo")).toBe("GumMonteCarlo");
  });

  it("erscheint im Dashboard", () => {
    renderWithProviders(<DashboardPage />);
    expectBadge();
  });

  it("erscheint in der Berechnung", () => {
    renderWithProviders(<BerechnungPage />);
    expectBadge();
  });

  it("erscheint im Rechenweg", () => {
    renderWithProviders(<RechenwegPage />);
    expectBadge();
  });

  it("erscheint im Export", () => {
    renderWithProviders(<ExportPage />);
    expectBadge();
  });
});
