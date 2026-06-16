/**
 * Letztes GUM/GUF-Auswertungsergebnis (Welle 2, Zustand).
 *
 * Haelt AUSSCHLIESSLICH die Engine-Antwort von gum:evaluate plus einen
 * Zeitstempel. Es wird im Frontend NICHTS gerechnet — nur das gespeichert, was
 * die Engine geliefert hat. Getrennt vom Top-down-Ergebnis (calculation-store).
 */
import { create } from "zustand";
import type { GumEvaluationResponse } from "@/schemas";

interface GumState {
  result: GumEvaluationResponse | null;
  /** ISO-Zeitpunkt der GUF-Auswertung (reine Anzeige-Info). */
  evaluatedAt: string | null;
  setResult: (result: GumEvaluationResponse) => void;
  clear: () => void;
}

export const useGumStore = create<GumState>((set) => ({
  result: null,
  evaluatedAt: null,
  setResult: (result) => set({ result, evaluatedAt: new Date().toISOString() }),
  clear: () => set({ result: null, evaluatedAt: null }),
}));
