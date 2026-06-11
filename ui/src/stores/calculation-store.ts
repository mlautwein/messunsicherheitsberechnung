/**
 * Letztes Berechnungsergebnis + Rechenweg (Zustand).
 *
 * Haelt AUSSCHLIESSLICH Engine-Antworten (CalculateResponse / Explain-Dokument)
 * plus einen Zeitstempel. Es werden KEINE Werte berechnet oder umgerechnet —
 * nur das gespeichert, was die Engine geliefert hat (docs/15, Abschnitt 8).
 */
import { create } from "zustand";
import type { CalculateResponse, CalculationExplanationDocument } from "@/schemas";

interface CalculationState {
  result: CalculateResponse | null;
  /** Rechenweg/Explain-Dokument der Engine (POST /v1/calculate:explain). */
  explanation: CalculationExplanationDocument | null;
  /** ISO-Zeitpunkt, wann das Ergebnis empfangen wurde (reine Anzeige-Info). */
  calculatedAt: string | null;
  setResult: (result: CalculateResponse) => void;
  setExplanation: (explanation: CalculationExplanationDocument) => void;
  clear: () => void;
}

export const useCalculationStore = create<CalculationState>((set) => ({
  result: null,
  explanation: null,
  calculatedAt: null,
  // Neue Berechnung → alter Rechenweg ist nicht mehr gueltig.
  setResult: (result) => set({ result, calculatedAt: new Date().toISOString(), explanation: null }),
  setExplanation: (explanation) => set({ explanation }),
  clear: () => set({ result: null, explanation: null, calculatedAt: null }),
}));
