/**
 * UI-/Client-State (Zustand). Keine Engine-Daten, keine Fachlogik.
 *
 * Sidebar-/Rail-Kollaps sind TRI-STATE (docs/17 §2.2, Abschlussdurchgang):
 *  - `null`  = automatisch — in Layoutstufe S (<1280 px) initial eingeklappt,
 *  - `true`/`false` = explizite Nutzerentscheidung (persistiert, übersteuert
 *    die Automatik dauerhaft).
 */
import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";

export type ThemeMode = "light" | "dark";
export type Density = "comfortable" | "compact";
export type TraceMode = "trace" | "explain";

/**
 * Breiten der resizable Ergebnis-Rail (docs/17 §2.3, „Resizable (Ausbaustufe 2)").
 * Nur Anzeige-/Layoutwerte — keine Fachlogik. Default entspricht dem bisherigen
 * festen `w-80` (320 px), damit Bestandsnutzer keinen Sprung sehen.
 */
export const RESULT_RAIL_MIN_WIDTH = 280;
export const RESULT_RAIL_MAX_WIDTH = 520;
export const RESULT_RAIL_DEFAULT_WIDTH = 320;

/** Hält die Rail-Breite im erlaubten Bereich; fehlerhafte Werte → Default. */
export function clampResultRailWidth(width: number): number {
  if (!Number.isFinite(width)) return RESULT_RAIL_DEFAULT_WIDTH;
  return Math.min(RESULT_RAIL_MAX_WIDTH, Math.max(RESULT_RAIL_MIN_WIDTH, Math.round(width)));
}

interface UiState {
  theme: ThemeMode;
  density: Density;
  /** null = automatisch (Stufe S eingeklappt); boolean = Nutzerentscheidung. */
  sidebarCollapsed: boolean | null;
  warningHubOpen: boolean;
  traceMode: TraceMode;
  /** null = automatisch (Stufe S eingeklappt); boolean = Nutzerentscheidung. */
  resultRailCollapsed: boolean | null;
  /** Overlay-Zustand der Rail auf schmalen Fenstern. Nicht persistiert. */
  resultRailOverlayOpen: boolean;
  /** Breite der ausgeklappten Rail in px (Desktop, inline). Persistiert. */
  resultRailWidth: number;
  /** First-Run-Einstieg bereits gesehen/weggeklickt. Persistiert. */
  firstRunSeen: boolean;
  /** Onboarding-Karten dauerhaft weggeklickt. Persistiert. */
  onboardingDismissed: boolean;
  /** Alle Onboarding-Schritte einmal abgeschlossen (bleibt danach aus). Persistiert. */
  onboardingCompleted: boolean;
  /** Eingeklappte „Was muss ich hier eintragen?"-Boxen je Bereich. Persistiert. */
  helpBoxCollapsed: Record<string, boolean>;
  /**
   * Demodaten/Demo-Projekt im Einstieg anbieten. Standard: aus — das
   * synthetische Demoprojekt ist Werkzeug für den Einstieg, nicht für den
   * Produktivbetrieb. Über die Einstellungen einschaltbar. Persistiert.
   */
  showDemoData: boolean;
  setTheme: (theme: ThemeMode) => void;
  toggleTheme: () => void;
  setDensity: (density: Density) => void;
  setSidebarCollapsed: (collapsed: boolean) => void;
  setWarningHubOpen: (open: boolean) => void;
  setTraceMode: (mode: TraceMode) => void;
  setResultRailCollapsed: (collapsed: boolean) => void;
  setResultRailOverlayOpen: (open: boolean) => void;
  setResultRailWidth: (width: number) => void;
  markFirstRunSeen: () => void;
  setOnboardingDismissed: (dismissed: boolean) => void;
  markOnboardingCompleted: () => void;
  setHelpBoxCollapsed: (id: string, collapsed: boolean) => void;
  setShowDemoData: (show: boolean) => void;
}

export const useUiStore = create<UiState>()(
  persist(
    (set) => ({
      theme: "light",
      density: "comfortable",
      sidebarCollapsed: null,
      warningHubOpen: false,
      traceMode: "trace",
      resultRailCollapsed: null,
      resultRailOverlayOpen: false,
      resultRailWidth: RESULT_RAIL_DEFAULT_WIDTH,
      firstRunSeen: false,
      onboardingDismissed: false,
      onboardingCompleted: false,
      helpBoxCollapsed: {},
      showDemoData: false,
      setTheme: (theme) => set({ theme }),
      toggleTheme: () => set((s) => ({ theme: s.theme === "light" ? "dark" : "light" })),
      setDensity: (density) => set({ density }),
      setSidebarCollapsed: (sidebarCollapsed) => set({ sidebarCollapsed }),
      setWarningHubOpen: (warningHubOpen) => set({ warningHubOpen }),
      setTraceMode: (traceMode) => set({ traceMode }),
      setResultRailCollapsed: (resultRailCollapsed) =>
        set({ resultRailCollapsed, resultRailOverlayOpen: false }),
      setResultRailOverlayOpen: (resultRailOverlayOpen) => set({ resultRailOverlayOpen }),
      setResultRailWidth: (width) => set({ resultRailWidth: clampResultRailWidth(width) }),
      markFirstRunSeen: () => set({ firstRunSeen: true }),
      setOnboardingDismissed: (onboardingDismissed) => set({ onboardingDismissed }),
      markOnboardingCompleted: () => set({ onboardingCompleted: true }),
      setHelpBoxCollapsed: (id, collapsed) =>
        set((s) => ({ helpBoxCollapsed: { ...s.helpBoxCollapsed, [id]: collapsed } })),
      setShowDemoData: (showDemoData) => set({ showDemoData }),
    }),
    {
      name: "messunsicherheit.ui",
      storage: createJSONStorage(() => localStorage),
      version: 1,
      // v0 persistierte `false` als Default ohne Nutzerentscheidung — auf
      // `null` (automatisch) migrieren; explizites `true` bleibt erhalten.
      migrate: (persisted, version) => {
        if (version === 0 && persisted && typeof persisted === "object") {
          const state = persisted as Record<string, unknown>;
          if (state.sidebarCollapsed === false) state.sidebarCollapsed = null;
          if (state.resultRailCollapsed === false) state.resultRailCollapsed = null;
          return state;
        }
        return persisted;
      },
      partialize: (s) => ({
        theme: s.theme,
        density: s.density,
        sidebarCollapsed: s.sidebarCollapsed,
        resultRailCollapsed: s.resultRailCollapsed,
        resultRailWidth: s.resultRailWidth,
        firstRunSeen: s.firstRunSeen,
        onboardingDismissed: s.onboardingDismissed,
        onboardingCompleted: s.onboardingCompleted,
        helpBoxCollapsed: s.helpBoxCollapsed,
        showDemoData: s.showDemoData,
      }),
    },
  ),
);

/** Effektiver Kollaps-Zustand: Nutzerentscheidung vor Automatik (Stufe S). */
export function effectiveCollapsed(stored: boolean | null, isWide: boolean): boolean {
  return stored ?? !isWide;
}
