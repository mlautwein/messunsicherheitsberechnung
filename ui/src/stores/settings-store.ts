/**
 * Anwendungseinstellungen (Zustand, persistiert).
 *
 * Browser/Dev nutzt weiterhin localStorage. Im Tauri-Betrieb werden die Werte
 * ueber tauri-plugin-store in settings.json persistiert; alte localStorage-
 * Werte werden beim ersten Desktop-Start in den Plugin-Store migriert.
 *
 * Wichtig: Die Anzeige-Locale beeinflusst NUR die Darstellung, niemals die
 * Berechnung (die bleibt invariant in der Engine).
 */
import { create } from "zustand";
import type { Store } from "@tauri-apps/plugin-store";
import { isTauriRuntime } from "@/shared/lib/tauri";
import {
  type RoundingMode,
  DEFAULT_ROUNDING_MODE,
  DEFAULT_ROUNDING_DECIMALS,
  clampDecimals,
} from "@/shared/lib/rounding";

export const SETTINGS_STORAGE_KEY = "messunsicherheit.settings";
export const SETTINGS_TAURI_STORE_FILE = "settings.json";
const SETTINGS_PERSISTENCE_VERSION = 0;

export type SettingsPersistenceBackend = "localStorage" | "tauri-store";

/** UI-Sprache (nur Oberflächentexte; strikt getrennt von der Anzeige-Locale). */
export type AppLanguage = "de" | "en";

export interface PersistedSettings {
  /** UI-Sprache (de/en). Beeinflusst nur Oberflächentexte, nie Engine-Strings. */
  language: AppLanguage;
  /** Anzeige-Locale (z. B. "de-DE"). Nur Darstellung. */
  locale: string;
  /** Referenzverzeichnis fuer die optionale Referenzvalidierung. */
  referenceDir: string | null;
  /** Loopback-Port der Engine.Host-Sidecar-Instanz. */
  enginePort: number;
  /** Verzeichnis mit Formelprofilen fuer die Engine. */
  formulaProfilePath: string | null;
  /** Vorbelegung fuer native Projekt-Dialoge. */
  defaultProjectDir: string | null;
  /** Vorbelegung fuer native Export-Dialoge. */
  defaultExportDir: string | null;
  /** Vorbelegtes Berechnungsprofil fuer neue Projekte. */
  defaultProfileId: string | null;
  /** Rundungsmodus der Anzeige (auto = GUM-Engine-Stellen; manual = feste Stellen). */
  roundingMode: RoundingMode;
  /** Nachkommastellen im Manuellmodus (nur Darstellung). */
  roundingDecimals: number;
}

interface SettingsState extends PersistedSettings {
  hydrated: boolean;
  persistenceBackend: SettingsPersistenceBackend;
  persistenceError: string | null;
  hydrate: () => Promise<void>;
  clearPersistenceError: () => void;
  setLanguage: (language: AppLanguage) => void;
  setLocale: (locale: string) => void;
  setReferenceDir: (dir: string | null) => void;
  setEnginePort: (port: number) => void;
  setFormulaProfilePath: (path: string | null) => void;
  setDefaultProjectDir: (dir: string | null) => void;
  setDefaultExportDir: (dir: string | null) => void;
  setDefaultProfileId: (id: string | null) => void;
  setRoundingMode: (mode: RoundingMode) => void;
  setRoundingDecimals: (decimals: number) => void;
}

type SettingsStoreSet = (
  partial:
    | Partial<SettingsState>
    | SettingsState
    | ((state: SettingsState) => Partial<SettingsState> | SettingsState),
  replace?: false,
) => void;

type SettingsStoreGet = () => SettingsState;

const DEFAULT_SETTINGS: PersistedSettings = {
  language: "de",
  locale: "de-DE",
  referenceDir: null,
  enginePort: 5217,
  formulaProfilePath: null,
  defaultProjectDir: null,
  defaultExportDir: null,
  defaultProfileId: null,
  roundingMode: DEFAULT_ROUNDING_MODE,
  roundingDecimals: DEFAULT_ROUNDING_DECIMALS,
};

const persistedSettingKeys = Object.keys(DEFAULT_SETTINGS) as Array<keyof PersistedSettings>;

let tauriStorePromise: Promise<Store> | null = null;
let persistQueue: Promise<void> = Promise.resolve();
let persistRevision = 0;

function getTauriBackend(): SettingsPersistenceBackend {
  return isTauriRuntime() ? "tauri-store" : "localStorage";
}

function nullableString(value: unknown): string | null {
  return typeof value === "string" ? value : null;
}

function hasPersistedSettingsKeys(value: Record<string, unknown>): boolean {
  return persistedSettingKeys.some((key) => key in value);
}

function extractPersistedSettings(value: unknown): PersistedSettings | null {
  if (!value || typeof value !== "object") return null;

  const raw = value as Record<string, unknown>;
  const candidate =
    raw.state && typeof raw.state === "object" ? (raw.state as Record<string, unknown>) : raw;

  if (!hasPersistedSettingsKeys(candidate)) return null;

  return {
    language: candidate.language === "en" ? "en" : "de",
    locale: typeof candidate.locale === "string" ? candidate.locale : DEFAULT_SETTINGS.locale,
    referenceDir: nullableString(candidate.referenceDir),
    enginePort:
      typeof candidate.enginePort === "number" && Number.isFinite(candidate.enginePort)
        ? candidate.enginePort
        : DEFAULT_SETTINGS.enginePort,
    formulaProfilePath: nullableString(candidate.formulaProfilePath),
    defaultProjectDir: nullableString(candidate.defaultProjectDir),
    defaultExportDir: nullableString(candidate.defaultExportDir),
    defaultProfileId: nullableString(candidate.defaultProfileId),
    roundingMode: candidate.roundingMode === "manual" ? "manual" : DEFAULT_ROUNDING_MODE,
    roundingDecimals:
      typeof candidate.roundingDecimals === "number"
        ? clampDecimals(candidate.roundingDecimals)
        : DEFAULT_ROUNDING_DECIMALS,
  };
}

function snapshotSettings(state: PersistedSettings): PersistedSettings {
  return {
    language: state.language,
    locale: state.locale,
    referenceDir: state.referenceDir,
    enginePort: state.enginePort,
    formulaProfilePath: state.formulaProfilePath,
    defaultProjectDir: state.defaultProjectDir,
    defaultExportDir: state.defaultExportDir,
    defaultProfileId: state.defaultProfileId,
    roundingMode: state.roundingMode,
    roundingDecimals: state.roundingDecimals,
  };
}

function readLocalStorageSettings(): PersistedSettings | null {
  if (typeof window === "undefined") return null;

  try {
    const raw = window.localStorage.getItem(SETTINGS_STORAGE_KEY);
    if (!raw) return null;

    return extractPersistedSettings(JSON.parse(raw));
  } catch {
    return null;
  }
}

function writeLocalStorageSettings(settings: PersistedSettings) {
  if (typeof window === "undefined") return;

  window.localStorage.setItem(
    SETTINGS_STORAGE_KEY,
    JSON.stringify({
      state: settings,
      version: SETTINGS_PERSISTENCE_VERSION,
    }),
  );
}

function removeLocalStorageSettings() {
  if (typeof window === "undefined") return;

  try {
    window.localStorage.removeItem(SETTINGS_STORAGE_KEY);
  } catch {
    // Die Migration ist bereits im Plugin-Store gespeichert; ein fehlgeschlagenes
    // Aufraeumen des Legacy-Keys darf die Desktop-Einstellungen nicht blockieren.
  }
}

async function getTauriStore(): Promise<Store> {
  if (!tauriStorePromise) {
    tauriStorePromise = import("@tauri-apps/plugin-store").then(({ load }) =>
      load(SETTINGS_TAURI_STORE_FILE, { autoSave: false, defaults: {} }),
    );
  }

  return tauriStorePromise;
}

async function readTauriStoreSettings(): Promise<PersistedSettings | null> {
  const store = await getTauriStore();
  return extractPersistedSettings(await store.get(SETTINGS_STORAGE_KEY));
}

async function writeTauriStoreSettings(settings: PersistedSettings) {
  const store = await getTauriStore();
  await store.set(SETTINGS_STORAGE_KEY, settings);
  await store.save();
}

async function writePersistedSettings(settings: PersistedSettings) {
  if (isTauriRuntime()) {
    await writeTauriStoreSettings(settings);
    return;
  }

  writeLocalStorageSettings(settings);
}

function persistenceError(operation: "geladen" | "gespeichert", error: unknown): string {
  const message = error instanceof Error ? error.message : String(error);
  return `Einstellungen konnten nicht ${operation} werden: ${message}`;
}

function queuePersist(settings: PersistedSettings, set: SettingsStoreSet) {
  const revision = ++persistRevision;

  persistQueue = persistQueue.then(
    () =>
      writePersistedSettings(settings).then(
        () => {
          if (revision === persistRevision) {
            set({
              persistenceBackend: getTauriBackend(),
              persistenceError: null,
            });
          }
        },
        (error) => {
          if (revision === persistRevision) {
            set({ persistenceError: persistenceError("gespeichert", error) });
          }
        },
      ),
  );
}

function updateSetting(
  patch: Partial<PersistedSettings>,
  set: SettingsStoreSet,
  get: SettingsStoreGet,
) {
  const settings = { ...snapshotSettings(get()), ...patch };
  set(patch);
  queuePersist(settings, set);
}

async function hydrateSettings(set: SettingsStoreSet): Promise<void> {
  if (!isTauriRuntime()) {
    const settings = readLocalStorageSettings() ?? DEFAULT_SETTINGS;
    set({
      ...settings,
      hydrated: true,
      persistenceBackend: "localStorage",
      persistenceError: null,
    });
    return;
  }

  try {
    const storedSettings = await readTauriStoreSettings();
    if (storedSettings) {
      set({
        ...storedSettings,
        hydrated: true,
        persistenceBackend: "tauri-store",
        persistenceError: null,
      });
      return;
    }

    const legacySettings = readLocalStorageSettings();
    if (legacySettings) {
      set({
        ...legacySettings,
        hydrated: true,
        persistenceBackend: "tauri-store",
        persistenceError: null,
      });

      try {
        await writeTauriStoreSettings(legacySettings);
        removeLocalStorageSettings();
      } catch (error) {
        set({ persistenceError: persistenceError("gespeichert", error) });
      }
      return;
    }

    set({
      ...DEFAULT_SETTINGS,
      hydrated: true,
      persistenceBackend: "tauri-store",
      persistenceError: null,
    });
  } catch (error) {
    const legacySettings = readLocalStorageSettings();
    set({
      ...(legacySettings ?? DEFAULT_SETTINGS),
      hydrated: true,
      persistenceBackend: "tauri-store",
      persistenceError: persistenceError("geladen", error),
    });
  }
}

const initialSettings = isTauriRuntime()
  ? DEFAULT_SETTINGS
  : (readLocalStorageSettings() ?? DEFAULT_SETTINGS);

export const useSettingsStore = create<SettingsState>((set, get) => ({
  ...initialSettings,
  hydrated: !isTauriRuntime(),
  persistenceBackend: getTauriBackend(),
  persistenceError: null,
  hydrate: () => hydrateSettings(set),
  clearPersistenceError: () => set({ persistenceError: null }),
  setLanguage: (language) => updateSetting({ language }, set, get),
  setLocale: (locale) => updateSetting({ locale }, set, get),
  setReferenceDir: (referenceDir) => updateSetting({ referenceDir }, set, get),
  setEnginePort: (enginePort) => updateSetting({ enginePort }, set, get),
  setFormulaProfilePath: (formulaProfilePath) => updateSetting({ formulaProfilePath }, set, get),
  setDefaultProjectDir: (defaultProjectDir) => updateSetting({ defaultProjectDir }, set, get),
  setDefaultExportDir: (defaultExportDir) => updateSetting({ defaultExportDir }, set, get),
  setDefaultProfileId: (defaultProfileId) => updateSetting({ defaultProfileId }, set, get),
  setRoundingMode: (roundingMode) => updateSetting({ roundingMode }, set, get),
  setRoundingDecimals: (roundingDecimals) =>
    updateSetting({ roundingDecimals: clampDecimals(roundingDecimals) }, set, get),
}));

export async function waitForSettingsPersistence(): Promise<void> {
  await persistQueue;
}

export function resetSettingsPersistenceForTests() {
  tauriStorePromise = null;
  persistQueue = Promise.resolve();
  persistRevision = 0;
}

if (isTauriRuntime()) {
  void useSettingsStore.getState().hydrate();
}
