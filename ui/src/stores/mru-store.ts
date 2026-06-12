import { create } from "zustand";
import type { Store } from "@tauri-apps/plugin-store";
import type { UncertaintyProject } from "@/schemas";
import { isTauriRuntime } from "@/shared/lib/tauri";

export const MAX_RECENT_PROJECTS = 10;
export const RECENT_PROJECTS_STORAGE_KEY = "messunsicherheit.recentProjects";

const TAURI_STORE_FILE = "recent-projects.json";

export type RecentProjectAction = "opened" | "saved";

export interface RecentProjectEntry {
  path: string;
  projectName: string;
  analyte: string;
  matrix: string;
  lastUsedAt: string;
  lastAction: RecentProjectAction;
  exists: boolean;
}

interface RecentProjectsState {
  entries: RecentProjectEntry[];
  hydrated: boolean;
  hydrate: () => Promise<void>;
  upsertProject: (
    path: string,
    project: UncertaintyProject,
    action: RecentProjectAction,
    timestamp?: string,
  ) => void;
  remove: (path: string) => void;
  markMissing: (path: string) => void;
  clear: () => void;
}

let tauriStorePromise: Promise<Store> | null = null;

function normalizePath(path: string): string {
  return path.trim();
}

function projectLabel(project: UncertaintyProject): string {
  const name = project.name?.trim();
  return name && name.length > 0 ? name : "Unbenanntes Projekt";
}

function makeEntry(
  path: string,
  project: UncertaintyProject,
  action: RecentProjectAction,
  timestamp = new Date().toISOString(),
): RecentProjectEntry | null {
  const normalizedPath = normalizePath(path);
  if (normalizedPath.length === 0) return null;

  return {
    path: normalizedPath,
    projectName: projectLabel(project),
    analyte: project.method.parameter ?? "",
    matrix: project.method.matrix ?? "",
    lastUsedAt: timestamp,
    lastAction: action,
    exists: true,
  };
}

function isRecentProjectAction(value: unknown): value is RecentProjectAction {
  return value === "opened" || value === "saved";
}

function normalizeEntries(value: unknown): RecentProjectEntry[] {
  if (!Array.isArray(value)) return [];

  const seen = new Set<string>();
  const entries: RecentProjectEntry[] = [];

  for (const item of value) {
    if (!item || typeof item !== "object") continue;
    const candidate = item as Partial<RecentProjectEntry>;
    if (typeof candidate.path !== "string") continue;

    const path = normalizePath(candidate.path);
    if (path.length === 0 || seen.has(path)) continue;
    seen.add(path);

    entries.push({
      path,
      projectName:
        typeof candidate.projectName === "string" && candidate.projectName.trim().length > 0
          ? candidate.projectName
          : "Unbenanntes Projekt",
      analyte: typeof candidate.analyte === "string" ? candidate.analyte : "",
      matrix: typeof candidate.matrix === "string" ? candidate.matrix : "",
      lastUsedAt:
        typeof candidate.lastUsedAt === "string" && candidate.lastUsedAt.trim().length > 0
          ? candidate.lastUsedAt
          : new Date(0).toISOString(),
      lastAction: isRecentProjectAction(candidate.lastAction) ? candidate.lastAction : "opened",
      exists: typeof candidate.exists === "boolean" ? candidate.exists : true,
    });

    if (entries.length >= MAX_RECENT_PROJECTS) break;
  }

  return entries;
}

function readLocalStorageEntries(): RecentProjectEntry[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(RECENT_PROJECTS_STORAGE_KEY);
    return raw ? normalizeEntries(JSON.parse(raw)) : [];
  } catch {
    return [];
  }
}

function writeLocalStorageEntries(entries: RecentProjectEntry[]) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(RECENT_PROJECTS_STORAGE_KEY, JSON.stringify(entries));
  } catch {
    // Persistenz ist hilfreich, aber darf Projektbearbeitung nicht blockieren.
  }
}

async function getTauriStore(): Promise<Store> {
  if (!tauriStorePromise) {
    tauriStorePromise = import("@tauri-apps/plugin-store").then(({ load }) =>
      load(TAURI_STORE_FILE, {
        defaults: { [RECENT_PROJECTS_STORAGE_KEY]: [] },
        autoSave: false,
        overrideDefaults: true,
      }),
    );
  }
  return tauriStorePromise;
}

async function readPersistedEntries(): Promise<RecentProjectEntry[]> {
  if (isTauriRuntime()) {
    try {
      const store = await getTauriStore();
      return normalizeEntries(await store.get(RECENT_PROJECTS_STORAGE_KEY));
    } catch {
      return readLocalStorageEntries();
    }
  }

  return readLocalStorageEntries();
}

function persistEntries(entries: RecentProjectEntry[]) {
  void persistEntriesAsync(entries);
}

async function persistEntriesAsync(entries: RecentProjectEntry[]) {
  if (isTauriRuntime()) {
    try {
      const store = await getTauriStore();
      await store.set(RECENT_PROJECTS_STORAGE_KEY, entries);
      await store.save();
      return;
    } catch {
      writeLocalStorageEntries(entries);
      return;
    }
  }

  writeLocalStorageEntries(entries);
}

function putFirst(entries: RecentProjectEntry[], entry: RecentProjectEntry): RecentProjectEntry[] {
  return [entry, ...entries.filter((existing) => existing.path !== entry.path)].slice(
    0,
    MAX_RECENT_PROJECTS,
  );
}

function withoutPath(entries: RecentProjectEntry[], path: string): RecentProjectEntry[] {
  const normalizedPath = normalizePath(path);
  return entries.filter((entry) => entry.path !== normalizedPath);
}

const initialEntries = isTauriRuntime() ? [] : readLocalStorageEntries();

export const useRecentProjectsStore = create<RecentProjectsState>((set, get) => ({
  entries: initialEntries,
  hydrated: !isTauriRuntime(),
  hydrate: async () => {
    const entries = await readPersistedEntries();
    set({ entries, hydrated: true });
  },
  upsertProject: (path, project, action, timestamp) => {
    const entry = makeEntry(path, project, action, timestamp);
    if (!entry) return;
    const entries = putFirst(get().entries, entry);
    set({ entries });
    persistEntries(entries);
  },
  remove: (path) => {
    const entries = withoutPath(get().entries, path);
    set({ entries });
    persistEntries(entries);
  },
  markMissing: (path) => {
    const normalizedPath = normalizePath(path);
    const entries = get().entries.map((entry) =>
      entry.path === normalizedPath ? { ...entry, exists: false } : entry,
    );
    set({ entries });
    persistEntries(entries);
  },
  clear: () => {
    set({ entries: [] });
    persistEntries([]);
  },
}));

if (isTauriRuntime()) {
  void useRecentProjectsStore.getState().hydrate();
}
