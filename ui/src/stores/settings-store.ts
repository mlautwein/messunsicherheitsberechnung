/**
 * Anwendungseinstellungen (Zustand, persistiert).
 * Phase 2.1: Persistenz ueber localStorage. Im Tauri-Betrieb wird der Adapter
 * spaeter auf @tauri-apps/plugin-store gewechselt (gleiche Schnittstelle).
 *
 * Wichtig: Die Anzeige-Locale beeinflusst NUR die Darstellung, niemals die
 * Berechnung (die bleibt invariant in der Engine).
 */
import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";

interface SettingsState {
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
  setLocale: (locale: string) => void;
  setReferenceDir: (dir: string | null) => void;
  setEnginePort: (port: number) => void;
  setFormulaProfilePath: (path: string | null) => void;
  setDefaultProjectDir: (dir: string | null) => void;
  setDefaultExportDir: (dir: string | null) => void;
  setDefaultProfileId: (id: string | null) => void;
}

export const useSettingsStore = create<SettingsState>()(
  persist(
    (set) => ({
      locale: "de-DE",
      referenceDir: null,
      enginePort: 5217,
      formulaProfilePath: null,
      defaultProjectDir: null,
      defaultExportDir: null,
      defaultProfileId: null,
      setLocale: (locale) => set({ locale }),
      setReferenceDir: (referenceDir) => set({ referenceDir }),
      setEnginePort: (enginePort) => set({ enginePort }),
      setFormulaProfilePath: (formulaProfilePath) => set({ formulaProfilePath }),
      setDefaultProjectDir: (defaultProjectDir) => set({ defaultProjectDir }),
      setDefaultExportDir: (defaultExportDir) => set({ defaultExportDir }),
      setDefaultProfileId: (defaultProfileId) => set({ defaultProfileId }),
    }),
    {
      name: "messunsicherheit.settings",
      storage: createJSONStorage(() => localStorage),
    },
  ),
);
