import { act, fireEvent, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it } from "vitest";
import { renderWithQuery } from "../test-utils";
import { EinstellungenPage } from "@/pages/EinstellungenPage";
import {
  SETTINGS_STORAGE_KEY,
  resetSettingsPersistenceForTests,
  useSettingsStore,
  waitForSettingsPersistence,
} from "@/stores/settings-store";

const defaultSettingsState = {
  locale: "de-DE",
  referenceDir: null,
  enginePort: 5217,
  formulaProfilePath: null,
  defaultProjectDir: null,
  defaultExportDir: null,
  defaultProfileId: null,
  hydrated: true,
  persistenceBackend: "localStorage" as const,
  persistenceError: null,
};

describe("settings persistence integration", () => {
  beforeEach(() => {
    window.localStorage.removeItem(SETTINGS_STORAGE_KEY);
    resetSettingsPersistenceForTests();
    useSettingsStore.setState(defaultSettingsState);
  });

  it("persistiert geaenderte Einstellungen nach Neuinitialisierung", async () => {
    // EinstellungenPage konsumiert profiles:describe (Diagnose-Karte) → QueryClient noetig.
    renderWithQuery(<EinstellungenPage />);

    const enginePort = screen.getByLabelText("Engine-Port");
    fireEvent.change(enginePort, { target: { value: "5333" } });
    await waitForSettingsPersistence();

    act(() => {
      useSettingsStore.setState(defaultSettingsState);
    });
    await act(async () => {
      await useSettingsStore.getState().hydrate();
    });

    expect(useSettingsStore.getState().enginePort).toBe(5333);
    expect(screen.getByLabelText("Engine-Port")).toHaveValue(5333);
  });
});
