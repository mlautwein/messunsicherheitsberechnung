/**
 * Lokale Berechnungshistorie pro Projekt (Zustand, persistiert).
 *
 * Zweck (docs/17 Analyse-Welle, Teil A): lokale Komfortfunktion, mit der Nutzer
 * lokale Berechnungsstaende eines Projekts vergleichen koennen. Es ist KEIN
 * Audit-Nachweis und fliesst NICHT in Berichte ein. Es werden ausschliesslich
 * Werte gespeichert, die die Engine geliefert hat — es wird im Frontend nichts
 * gerechnet und es werden keine neuen Berechnungen aus historischen Daten
 * abgeleitet.
 *
 * Persistenz analog mru-store: Tauri-Plugin-Store im Desktop, sonst
 * localStorage. Die Liste ist projektbezogen und pro Projekt auf
 * MAX_HISTORY_ENTRIES begrenzt; Eintraege sind loeschbar.
 */
import { create } from "zustand";
import type { Store } from "@tauri-apps/plugin-store";
import type { CalculateResponse, UncertaintyProject } from "@/schemas";
import { isTauriRuntime } from "@/shared/lib/tauri";

export const MAX_HISTORY_ENTRIES = 50;
export const HISTORY_STORAGE_KEY = "messunsicherheit.calculationHistory";
const TAURI_STORE_FILE = "calculation-history.json";

export interface CalculationHistoryEntry {
  /** Lokale Eintrags-ID (nur fuer Liste/Loeschen, kein fachlicher Bezug). */
  id: string;
  /** ISO-Zeitpunkt der erfolgreichen Berechnung. */
  timestamp: string;
  projectName: string;
  profileId: string;
  /** Profil-Version (best effort aus profiles:describe); null wenn unbekannt. */
  profileVersion: string | null;
  measuredValue: number;
  combinedStandardUncertainty: number;
  expandedUncertainty: number;
  relativeUncertaintyPercent: number | null;
  coverageFactor: number;
  warningCount: number;
  /** Optional, falls von der Engine geliefert. */
  methodKind?: string;
  /** Optional, rein beschreibende Datenherkunft (synthetic/real). */
  dataProvenance?: string;
}

export interface RecordHistoryExtras {
  profileVersion?: string | null;
  dataProvenance?: string | null;
}

interface HistoryState {
  byProject: Record<string, CalculationHistoryEntry[]>;
  hydrated: boolean;
  hydrate: () => Promise<void>;
  /** Speichert einen Eintrag aus einer erfolgreichen Engine-Antwort. */
  record: (
    project: UncertaintyProject,
    response: CalculateResponse,
    extras?: RecordHistoryExtras,
  ) => void;
  /** Eintraege eines Projekts (neueste zuerst). */
  entriesFor: (project: UncertaintyProject | null) => CalculationHistoryEntry[];
  removeEntry: (projectKey: string, id: string) => void;
  clearProject: (projectKey: string) => void;
  clearAll: () => void;
}

/** Stabiler, projektbezogener Schluessel (Projekt-ID, sonst Name als Fallback). */
export function historyProjectKey(project: UncertaintyProject | null | undefined): string {
  if (!project) return "";
  const id = typeof project.id === "string" ? project.id.trim() : "";
  if (id.length > 0) return id;
  const name = typeof project.name === "string" ? project.name.trim() : "";
  return name.length > 0 ? `name:${name}` : "unknown";
}

let tauriStorePromise: Promise<Store> | null = null;

function newId(): string {
  try {
    if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
      return crypto.randomUUID();
    }
  } catch {
    // Fallback unten.
  }
  return `${Date.now()}-${Math.random().toString(36).slice(2)}`;
}

function buildEntry(
  project: UncertaintyProject,
  response: CalculateResponse,
  extras?: RecordHistoryExtras,
): CalculationHistoryEntry {
  const result = response.result;
  const name = project.name?.trim();
  return {
    id: newId(),
    timestamp: new Date().toISOString(),
    projectName: name && name.length > 0 ? name : "Unbenanntes Projekt",
    profileId: result.calculationProfileId ?? response.profile?.id ?? "",
    profileVersion: extras?.profileVersion ?? null,
    measuredValue: project.resultContext.measuredValue,
    combinedStandardUncertainty: result.combinedStandardUncertainty,
    expandedUncertainty: result.expandedUncertainty,
    relativeUncertaintyPercent: result.relativeUncertaintyPercent ?? null,
    coverageFactor: result.coverageFactor,
    warningCount: response.warnings?.length ?? result.warnings?.length ?? 0,
    ...(result.methodKind ? { methodKind: result.methodKind } : {}),
    ...(extras?.dataProvenance ? { dataProvenance: extras.dataProvenance } : {}),
  };
}

function isEntry(value: unknown): value is CalculationHistoryEntry {
  if (!value || typeof value !== "object") return false;
  const c = value as Partial<CalculationHistoryEntry>;
  return (
    typeof c.id === "string" &&
    typeof c.timestamp === "string" &&
    typeof c.measuredValue === "number" &&
    typeof c.combinedStandardUncertainty === "number" &&
    typeof c.expandedUncertainty === "number"
  );
}

function normalize(value: unknown): Record<string, CalculationHistoryEntry[]> {
  if (!value || typeof value !== "object") return {};
  const out: Record<string, CalculationHistoryEntry[]> = {};
  for (const [key, list] of Object.entries(value as Record<string, unknown>)) {
    if (!Array.isArray(list)) continue;
    const entries = list.filter(isEntry).slice(0, MAX_HISTORY_ENTRIES);
    if (entries.length > 0) out[key] = entries;
  }
  return out;
}

function readLocalStorage(): Record<string, CalculationHistoryEntry[]> {
  if (typeof window === "undefined") return {};
  try {
    const raw = window.localStorage.getItem(HISTORY_STORAGE_KEY);
    return raw ? normalize(JSON.parse(raw)) : {};
  } catch {
    return {};
  }
}

function writeLocalStorage(byProject: Record<string, CalculationHistoryEntry[]>) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(HISTORY_STORAGE_KEY, JSON.stringify(byProject));
  } catch {
    // Persistenz ist Komfort; ein Fehler darf die Bearbeitung nicht blockieren.
  }
}

async function getTauriStore(): Promise<Store> {
  if (!tauriStorePromise) {
    tauriStorePromise = import("@tauri-apps/plugin-store").then(({ load }) =>
      load(TAURI_STORE_FILE, {
        defaults: { [HISTORY_STORAGE_KEY]: {} },
        autoSave: false,
        overrideDefaults: true,
      }),
    );
  }
  return tauriStorePromise;
}

async function readPersisted(): Promise<Record<string, CalculationHistoryEntry[]>> {
  if (isTauriRuntime()) {
    try {
      const store = await getTauriStore();
      return normalize(await store.get(HISTORY_STORAGE_KEY));
    } catch {
      return readLocalStorage();
    }
  }
  return readLocalStorage();
}

function persist(byProject: Record<string, CalculationHistoryEntry[]>) {
  void persistAsync(byProject);
}

async function persistAsync(byProject: Record<string, CalculationHistoryEntry[]>) {
  if (isTauriRuntime()) {
    try {
      const store = await getTauriStore();
      await store.set(HISTORY_STORAGE_KEY, byProject);
      await store.save();
      return;
    } catch {
      writeLocalStorage(byProject);
      return;
    }
  }
  writeLocalStorage(byProject);
}

const initialByProject = isTauriRuntime() ? {} : readLocalStorage();

export const useHistoryStore = create<HistoryState>((set, get) => ({
  byProject: initialByProject,
  hydrated: !isTauriRuntime(),
  hydrate: async () => {
    const byProject = await readPersisted();
    set({ byProject, hydrated: true });
  },
  record: (project, response, extras) => {
    const key = historyProjectKey(project);
    if (key.length === 0) return;
    const entry = buildEntry(project, response, extras);
    const existing = get().byProject[key] ?? [];
    const next = [entry, ...existing].slice(0, MAX_HISTORY_ENTRIES);
    const byProject = { ...get().byProject, [key]: next };
    set({ byProject });
    persist(byProject);
  },
  entriesFor: (project) => {
    const key = historyProjectKey(project);
    if (key.length === 0) return [];
    return get().byProject[key] ?? [];
  },
  removeEntry: (projectKey, id) => {
    const existing = get().byProject[projectKey];
    if (!existing) return;
    const filtered = existing.filter((entry) => entry.id !== id);
    const byProject = { ...get().byProject };
    if (filtered.length > 0) {
      byProject[projectKey] = filtered;
    } else {
      delete byProject[projectKey];
    }
    set({ byProject });
    persist(byProject);
  },
  clearProject: (projectKey) => {
    if (!get().byProject[projectKey]) return;
    const byProject = { ...get().byProject };
    delete byProject[projectKey];
    set({ byProject });
    persist(byProject);
  },
  clearAll: () => {
    set({ byProject: {} });
    persist({});
  },
}));

if (isTauriRuntime()) {
  void useHistoryStore.getState().hydrate();
}
