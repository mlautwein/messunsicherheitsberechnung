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
  /** Vorbelegtes Berechnungsprofil fuer neue Projekte. */
  defaultProfileId: string | null;
  setLocale: (locale: string) => void;
  setReferenceDir: (dir: string | null) => void;
  setDefaultProfileId: (id: string | null) => void;
}

export const useSettingsStore = create<SettingsState>()(
  persist(
    (set) => ({
      locale: "de-DE",
      referenceDir: null,
      defaultProfileId: null,
      setLocale: (locale) => set({ locale }),
      setReferenceDir: (referenceDir) => set({ referenceDir }),
      setDefaultProfileId: (defaultProfileId) => set({ defaultProfileId }),
    }),
    {
      name: "messunsicherheit.settings",
      storage: createJSONStorage(() => localStorage),
    },
  ),
);
