/**
 * Letztes Monte-Carlo-Auswertungsergebnis (Welle 3, Zustand).
 *
 * Haelt AUSSCHLIESSLICH die Engine-Antwort von montecarlo:run plus einen
 * Zeitstempel. Es wird im Frontend NICHTS gerechnet — auch das Histogramm kommt
 * fertig aus der Engine. Getrennt von Top-down (calculation-store) und GUF
 * (gum-store).
 */
import { create } from "zustand";
import type { MonteCarloRunResponse } from "@/schemas";

interface MonteCarloState {
  result: MonteCarloRunResponse | null;
  /** ISO-Zeitpunkt der Simulation (reine Anzeige-Info). */
  evaluatedAt: string | null;
  setResult: (result: MonteCarloRunResponse) => void;
  clear: () => void;
}

export const useMonteCarloStore = create<MonteCarloState>((set) => ({
  result: null,
  evaluatedAt: null,
  setResult: (result) => set({ result, evaluatedAt: new Date().toISOString() }),
  clear: () => set({ result: null, evaluatedAt: null }),
}));
