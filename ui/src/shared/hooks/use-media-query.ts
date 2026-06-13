/**
 * Reaktiver Media-Query-Hook (Fensterbreite → Layoutstufe, docs/17 §2.2).
 * SSR-/Test-sicher: ohne `window.matchMedia` wird der Fallback geliefert.
 */
import { useSyncExternalStore } from "react";

export function useMediaQuery(query: string, fallback = true): boolean {
  return useSyncExternalStore(
    (onChange) => {
      if (typeof window === "undefined" || !window.matchMedia) return () => {};
      const mql = window.matchMedia(query);
      mql.addEventListener("change", onChange);
      return () => mql.removeEventListener("change", onChange);
    },
    () => {
      if (typeof window === "undefined" || !window.matchMedia) return fallback;
      return window.matchMedia(query).matches;
    },
    () => fallback,
  );
}

/** Breite Layoutstufe M/L (Rail inline statt Overlay), Grenze 1280 px. */
export function useIsWideLayout(): boolean {
  return useMediaQuery("(min-width: 1280px)");
}
