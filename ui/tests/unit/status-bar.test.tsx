import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, within } from "@testing-library/react";
import { calculateRequestFixture, calculateResponseFixture } from "../fixtures";
import type { UncertaintyProject, CalculateResponse } from "@/schemas";

// Engine-Datenquellen mocken: der Test prüft nur die Anzeige-Logik der
// StatusBar (kein Netzwerk, kein QueryClient nötig).
vi.mock("@/shared/hooks/use-engine-version", () => ({
  useEngineVersion: vi.fn(() => ({ data: undefined })),
}));
vi.mock("@/shared/hooks/use-engine-connection", () => ({
  useEngineConnection: vi.fn(() => "connected"),
}));

import { StatusBar } from "@/app/layout/StatusBar";
import { useProjectStore } from "@/stores/project-store";
import { useCalculationStore } from "@/stores/calculation-store";
import { useSessionStore } from "@/stores/session-store";
import { useSettingsStore } from "@/stores/settings-store";
import { de } from "@/shared/i18n/messages.de";

const fullProject = (calculateRequestFixture as { project: UncertaintyProject }).project;
const calcResult = (calculateResponseFixture as { result: CalculateResponse }).result;
const sb = de.shell.statusBar;

describe("StatusBar 2.0 (docs/17 §2/§3, reine Anzeige)", () => {
  beforeEach(() => {
    useProjectStore.getState().clear();
    useCalculationStore.setState({ result: null, explanation: null, calculatedAt: null });
    useSessionStore.getState().reset();
    useSettingsStore.setState({ language: "de" });
  });

  it("ohne Projekt: Datenquelle/Profil leer, berechnet/validiert = Nein", () => {
    render(<StatusBar />);
    const info = screen.getByTestId("status-bar-info");
    expect(within(info).getByText(`${sb.calculated}:`)).toBeInTheDocument();
    // berechnet und validiert beide "Nein".
    expect(within(info).getAllByText(de.common.no).length).toBe(2);
    expect(within(info).getByText("DE")).toBeInTheDocument();
  });

  it("mit synthetischem, berechnetem und validiertem Projekt", () => {
    useProjectStore.getState().createProject(fullProject, { dataProvenance: "synthetic" });
    useCalculationStore.setState({ result: calcResult, explanation: null, calculatedAt: null });
    useSessionStore.getState().markValidationRan("Passed");

    render(<StatusBar />);
    const info = screen.getByTestId("status-bar-info");

    expect(within(info).getByText(fullProject.calculationProfileId)).toBeInTheDocument();
    expect(within(info).getByText(sb.sourceDemo)).toBeInTheDocument();
    // berechnet = Ja UND validiert = Ja.
    expect(within(info).getAllByText(de.common.yes).length).toBe(2);
  });

  it("spiegelt die UI-Sprache wider", () => {
    useSettingsStore.setState({ language: "en" });
    render(<StatusBar />);
    expect(within(screen.getByTestId("status-bar-info")).getByText("EN")).toBeInTheDocument();
  });
});
