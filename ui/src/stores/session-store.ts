/**
 * Sitzungs-Flags für das Projektstatus-System (docs/17 §3.1).
 * Bewusst NICHT persistiert: „Validierung gelaufen" und „Export erfolgt"
 * sind Aussagen über diese Sitzung, kein Audit-Zustand (der Bericht selbst
 * ist der Audit-Nachweis).
 */
import { create } from "zustand";
import type { ExportMetadata, ValidationStatus } from "@/schemas";

interface SessionState {
  validationRan: boolean;
  validationStatus: ValidationStatus | null;
  lastValidationAt: string | null;
  exportedThisSession: boolean;
  lastExportMetadata: ExportMetadata | null;
  lastExportAt: string | null;
  markValidationRan: (status?: ValidationStatus | null) => void;
  markExported: (metadata?: ExportMetadata | null) => void;
  reset: () => void;
}

export const useSessionStore = create<SessionState>((set) => ({
  validationRan: false,
  validationStatus: null,
  lastValidationAt: null,
  exportedThisSession: false,
  lastExportMetadata: null,
  lastExportAt: null,
  markValidationRan: (status = null) =>
    set({ validationRan: true, validationStatus: status, lastValidationAt: new Date().toISOString() }),
  markExported: (metadata = null) =>
    set({
      exportedThisSession: true,
      lastExportMetadata: metadata,
      lastExportAt: new Date().toISOString(),
    }),
  reset: () =>
    set({
      validationRan: false,
      validationStatus: null,
      lastValidationAt: null,
      exportedThisSession: false,
      lastExportMetadata: null,
      lastExportAt: null,
    }),
}));
