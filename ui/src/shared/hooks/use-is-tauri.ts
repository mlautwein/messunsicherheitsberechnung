/**
 * Erkennt, ob die UI in Tauri laeuft (vs. reiner Browser-Dev-Modus).
 * Steuert Fallbacks fuer Dateidialoge/Settings (docs/15, Abschnitt 7.1).
 */
export function useIsTauri(): boolean {
  return typeof window !== "undefined" && "__TAURI_INTERNALS__" in window;
}
