import { describe, expect, it, beforeEach } from "vitest";
import {
  HISTORY_STORAGE_KEY,
  MAX_HISTORY_ENTRIES,
  historyProjectKey,
  useHistoryStore,
} from "@/stores/history-store";
import { calculateRequestFixture, calculateResponseFixture } from "../fixtures";
import type { CalculateResponse, UncertaintyProject } from "@/schemas";

const project = (calculateRequestFixture as { project: UncertaintyProject }).project;
const response = (calculateResponseFixture as { result: CalculateResponse }).result;

beforeEach(() => {
  window.localStorage.removeItem(HISTORY_STORAGE_KEY);
  useHistoryStore.getState().clearAll();
});

describe("history-store", () => {
  it("speichert ausschliesslich Engine-Werte aus der Antwort", () => {
    useHistoryStore.getState().record(project, response, {
      profileVersion: "2025.1",
      dataProvenance: "synthetic",
    });

    const entries = useHistoryStore.getState().entriesFor(project);
    expect(entries).toHaveLength(1);
    const entry = entries[0];
    expect(entry.projectName).toBe(project.name);
    expect(entry.profileId).toBe(response.result.calculationProfileId);
    expect(entry.profileVersion).toBe("2025.1");
    expect(entry.measuredValue).toBe(project.resultContext.measuredValue);
    expect(entry.combinedStandardUncertainty).toBe(response.result.combinedStandardUncertainty);
    expect(entry.expandedUncertainty).toBe(response.result.expandedUncertainty);
    expect(entry.relativeUncertaintyPercent).toBe(response.result.relativeUncertaintyPercent);
    expect(entry.coverageFactor).toBe(response.result.coverageFactor);
    expect(entry.warningCount).toBe(response.warnings.length);
    expect(entry.methodKind).toBe(response.result.methodKind);
    expect(entry.dataProvenance).toBe("synthetic");
    expect(typeof entry.id).toBe("string");
    expect(typeof entry.timestamp).toBe("string");
  });

  it("legt neue Eintraege vorne an (neueste zuerst)", () => {
    useHistoryStore.getState().record(project, response, { profileVersion: "a" });
    useHistoryStore.getState().record(project, response, { profileVersion: "b" });

    const entries = useHistoryStore.getState().entriesFor(project);
    expect(entries).toHaveLength(2);
    expect(entries[0].profileVersion).toBe("b");
    expect(entries[1].profileVersion).toBe("a");
  });

  it("haelt Historien verschiedener Projekte getrennt (projektbezogen)", () => {
    const other: UncertaintyProject = { ...project, id: "other-id", name: "Anderes Projekt" };
    useHistoryStore.getState().record(project, response);
    useHistoryStore.getState().record(other, response);

    expect(useHistoryStore.getState().entriesFor(project)).toHaveLength(1);
    expect(useHistoryStore.getState().entriesFor(other)).toHaveLength(1);
    expect(useHistoryStore.getState().entriesFor(other)[0].projectName).toBe("Anderes Projekt");
  });

  it(`begrenzt die Historie pro Projekt auf ${MAX_HISTORY_ENTRIES} Eintraege`, () => {
    for (let i = 0; i < MAX_HISTORY_ENTRIES + 5; i += 1) {
      useHistoryStore.getState().record(project, response, { profileVersion: `v${i}` });
    }
    const entries = useHistoryStore.getState().entriesFor(project);
    expect(entries).toHaveLength(MAX_HISTORY_ENTRIES);
    // Neuester Eintrag ist erhalten, aelteste wurden verworfen.
    expect(entries[0].profileVersion).toBe(`v${MAX_HISTORY_ENTRIES + 4}`);
  });

  it("entfernt einzelne Eintraege (loeschbar)", () => {
    useHistoryStore.getState().record(project, response);
    useHistoryStore.getState().record(project, response);
    const key = historyProjectKey(project);
    const id = useHistoryStore.getState().entriesFor(project)[0].id;

    useHistoryStore.getState().removeEntry(key, id);
    const entries = useHistoryStore.getState().entriesFor(project);
    expect(entries).toHaveLength(1);
    expect(entries.some((entry) => entry.id === id)).toBe(false);
  });

  it("loescht die gesamte Historie eines Projekts", () => {
    useHistoryStore.getState().record(project, response);
    useHistoryStore.getState().clearProject(historyProjectKey(project));
    expect(useHistoryStore.getState().entriesFor(project)).toEqual([]);
  });

  it("persistiert in localStorage", () => {
    useHistoryStore.getState().record(project, response);
    const raw = window.localStorage.getItem(HISTORY_STORAGE_KEY);
    expect(raw).not.toBeNull();
    const parsed = JSON.parse(raw!);
    expect(parsed[historyProjectKey(project)]).toHaveLength(1);
  });

  it("faellt fuer Projekte ohne id auf den Namen als Schluessel zurueck", () => {
    const noId: UncertaintyProject = { ...project, id: "", name: "Namensprojekt" };
    expect(historyProjectKey(noId)).toBe("name:Namensprojekt");
  });
});
