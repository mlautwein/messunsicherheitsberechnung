/**
 * Letztes Berechnungsergebnis (Zustand).
 *
 * Haelt AUSSCHLIESSLICH die Engine-Antwort (CalculateResponse) plus einen
 * Zeitstempel der Anzeige. Es werden KEINE Werte berechnet oder umgerechnet —
 * nur das gespeichert, was die Engine geliefert hat (docs/15, Abschnitt 8).
 */
import { create } from "zustand";
import type { CalculateResponse } from "@/schemas";

interface CalculationState {
  result: CalculateResponse | null;
  /** ISO-Zeitpunkt, wann das Ergebnis empfangen wurde (reine Anzeige-Info). */
  calculatedAt: string | null;
  setResult: (result: CalculateResponse) => void;
  clear: () => void;
}

export const useCalculationStore = create<CalculationState>((set) => ({
  result: null,
  calculatedAt: null,
  setResult: (result) => set({ result, calculatedAt: new Date().toISOString() }),
  clear: () => set({ result: null, calculatedAt: null }),
}));
