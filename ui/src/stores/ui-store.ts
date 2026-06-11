/**
 * UI-/Client-State (Zustand). Keine Engine-Daten, keine Fachlogik.
 */
import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";

export type ThemeMode = "light" | "dark";
export type Density = "comfortable" | "compact";
export type TraceMode = "trace" | "explain";

interface UiState {
  theme: ThemeMode;
  density: Density;
  sidebarCollapsed: boolean;
  warningHubOpen: boolean;
  traceMode: TraceMode;
  setTheme: (theme: ThemeMode) => void;
  toggleTheme: () => void;
  setDensity: (density: Density) => void;
  toggleSidebar: () => void;
  setWarningHubOpen: (open: boolean) => void;
  setTraceMode: (mode: TraceMode) => void;
}

export const useUiStore = create<UiState>()(
  persist(
    (set) => ({
      theme: "light",
      density: "comfortable",
      sidebarCollapsed: false,
      warningHubOpen: false,
      traceMode: "trace",
      setTheme: (theme) => set({ theme }),
      toggleTheme: () => set((s) => ({ theme: s.theme === "light" ? "dark" : "light" })),
      setDensity: (density) => set({ density }),
      toggleSidebar: () => set((s) => ({ sidebarCollapsed: !s.sidebarCollapsed })),
      setWarningHubOpen: (warningHubOpen) => set({ warningHubOpen }),
      setTraceMode: (traceMode) => set({ traceMode }),
    }),
    {
      name: "messunsicherheit.ui",
      storage: createJSONStorage(() => localStorage),
      partialize: (s) => ({ theme: s.theme, density: s.density }),
    },
  ),
);
