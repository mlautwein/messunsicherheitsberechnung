import { beforeEach, describe, expect, it, vi } from "vitest";

const SETTINGS_STORAGE_KEY = "messunsicherheit.settings";

interface MockStoreOptions {
  saveError?: Error;
}

function mockTauriStore(initialData: Record<string, unknown>, options: MockStoreOptions = {}) {
  const data = { ...initialData };
  const store = {
    get: vi.fn(async (key: string) => data[key]),
    set: vi.fn(async (key: string, value: unknown) => {
      data[key] = value;
    }),
    save: vi.fn(async () => {
      if (options.saveError) throw options.saveError;
    }),
  };
  const load = vi.fn(async () => store);

  vi.doMock("@/shared/lib/tauri", () => ({ isTauriRuntime: () => true }));
  vi.doMock("@tauri-apps/plugin-store", () => ({ load }));

  return { data, load, store };
}

async function waitUntil(assertion: () => void) {
  let lastError: unknown;

  for (let attempt = 0; attempt < 30; attempt += 1) {
    try {
      assertion();
      return;
    } catch (error) {
      lastError = error;
      await new Promise((resolve) => setTimeout(resolve, 0));
    }
  }

  throw lastError;
}

describe("settings-store persistence", () => {
  beforeEach(() => {
    vi.resetModules();
    vi.restoreAllMocks();
    vi.unmock("@/shared/lib/tauri");
    vi.unmock("@tauri-apps/plugin-store");
    window.localStorage.clear();
  });

  it("nutzt localStorage als Web/Dev-Fallback", async () => {
    const { useSettingsStore, waitForSettingsPersistence } = await import(
      "@/stores/settings-store"
    );

    useSettingsStore.getState().setEnginePort(5333);
    useSettingsStore.getState().setFormulaProfilePath("/formulas");
    await waitForSettingsPersistence();

    const raw = window.localStorage.getItem(SETTINGS_STORAGE_KEY);
    expect(raw).not.toBeNull();
    expect(JSON.parse(raw ?? "{}")).toMatchObject({
      state: {
        enginePort: 5333,
        formulaProfilePath: "/formulas",
      },
      version: 0,
    });
    expect(useSettingsStore.getState().persistenceBackend).toBe("localStorage");
    expect(useSettingsStore.getState().persistenceError).toBeNull();
  });

  it("laedt und speichert Einstellungen ueber den Tauri-Store", async () => {
    const mock = mockTauriStore({
      [SETTINGS_STORAGE_KEY]: {
        locale: "en-US",
        enginePort: 6123,
        referenceDir: "/references",
      },
    });

    const { SETTINGS_TAURI_STORE_FILE, useSettingsStore, waitForSettingsPersistence } =
      await import("@/stores/settings-store");

    await waitUntil(() => expect(useSettingsStore.getState().hydrated).toBe(true));

    expect(mock.load).toHaveBeenCalledWith(SETTINGS_TAURI_STORE_FILE, {
      autoSave: false,
      defaults: {},
    });
    expect(useSettingsStore.getState()).toMatchObject({
      locale: "en-US",
      enginePort: 6123,
      referenceDir: "/references",
      persistenceBackend: "tauri-store",
      persistenceError: null,
    });

    useSettingsStore.getState().setDefaultExportDir("/exports");
    await waitForSettingsPersistence();

    expect(mock.store.set).toHaveBeenLastCalledWith(
      SETTINGS_STORAGE_KEY,
      expect.objectContaining({
        enginePort: 6123,
        defaultExportDir: "/exports",
      }),
    );
    expect(mock.store.save).toHaveBeenCalled();
    expect(mock.data[SETTINGS_STORAGE_KEY]).toMatchObject({
      enginePort: 6123,
      defaultExportDir: "/exports",
    });
  });

  it("migriert alte localStorage-Werte einmalig in den Tauri-Store", async () => {
    window.localStorage.setItem(
      SETTINGS_STORAGE_KEY,
      JSON.stringify({
        state: {
          locale: "en-US",
          referenceDir: "/legacy-references",
          enginePort: 6001,
          formulaProfilePath: "/legacy-formulas",
          defaultProjectDir: "/legacy-projects",
          defaultExportDir: "/legacy-exports",
          defaultProfileId: "legacy-profile",
        },
        version: 0,
      }),
    );
    const mock = mockTauriStore({});

    const { useSettingsStore } = await import("@/stores/settings-store");

    await waitUntil(() =>
      expect(mock.data[SETTINGS_STORAGE_KEY]).toMatchObject({
        enginePort: 6001,
        formulaProfilePath: "/legacy-formulas",
      }),
    );

    expect(useSettingsStore.getState()).toMatchObject({
      locale: "en-US",
      referenceDir: "/legacy-references",
      enginePort: 6001,
      defaultProfileId: "legacy-profile",
      persistenceError: null,
    });
    expect(window.localStorage.getItem(SETTINGS_STORAGE_KEY)).toBeNull();
    expect(mock.store.save).toHaveBeenCalled();
  });

  it("faengt Speicherfehler ab und behaelt den UI-Zustand", async () => {
    mockTauriStore(
      {
        [SETTINGS_STORAGE_KEY]: {
          enginePort: 5217,
        },
      },
      { saveError: new Error("disk full") },
    );

    const { useSettingsStore, waitForSettingsPersistence } = await import(
      "@/stores/settings-store"
    );

    await waitUntil(() => expect(useSettingsStore.getState().hydrated).toBe(true));

    useSettingsStore.getState().setReferenceDir("/references-after-error");
    await waitForSettingsPersistence();

    expect(useSettingsStore.getState().referenceDir).toBe("/references-after-error");
    expect(useSettingsStore.getState().persistenceError).toContain(
      "Einstellungen konnten nicht gespeichert werden",
    );
  });
});
