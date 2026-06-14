import { describe, expect, it, beforeEach } from "vitest";
import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { renderWithQuery } from "../test-utils";
import { HistoryTrendPanel } from "@/features/history";
import { useProjectStore } from "@/stores/project-store";
import { HISTORY_STORAGE_KEY, useHistoryStore } from "@/stores/history-store";
import { calculateRequestFixture, calculateResponseFixture } from "../fixtures";
import { de } from "@/shared/i18n/messages.de";
import type { CalculateResponse, UncertaintyProject } from "@/schemas";

const project = (calculateRequestFixture as { project: UncertaintyProject }).project;
const response = (calculateResponseFixture as { result: CalculateResponse }).result;

beforeEach(() => {
  window.localStorage.removeItem(HISTORY_STORAGE_KEY);
  useHistoryStore.getState().clearAll();
  useProjectStore.getState().clear();
});

describe("HistoryTrendPanel", () => {
  it("zeigt den Empty State mit Erklaerung ohne Eintraege", () => {
    useProjectStore.getState().setProject(project, "/p.json");
    renderWithQuery(<HistoryTrendPanel />);

    expect(screen.getByText(de.history.emptyTitle)).toBeInTheDocument();
    expect(screen.getByText(de.history.notice)).toBeInTheDocument();
  });

  it("listet die letzten Berechnungen und erlaubt das Loeschen", async () => {
    const user = userEvent.setup();
    useProjectStore.getState().setProject(project, "/p.json");
    useHistoryStore.getState().record(project, response, { profileVersion: "2025.1" });
    useHistoryStore.getState().record(project, response, { profileVersion: "2025.1" });

    renderWithQuery(<HistoryTrendPanel />);

    const panel = screen.getByTestId("history-trend-panel");
    expect(within(panel).getAllByRole("row").length).toBeGreaterThanOrEqual(3); // Kopf + 2 Daten

    await user.click(within(panel).getByRole("button", { name: de.history.clear }));
    await waitFor(() => expect(screen.getByText(de.history.emptyTitle)).toBeInTheDocument());
  });

  it("rendert nichts ohne geladenes Projekt", () => {
    const { container } = renderWithQuery(<HistoryTrendPanel />);
    expect(container).toBeEmptyDOMElement();
  });
});
