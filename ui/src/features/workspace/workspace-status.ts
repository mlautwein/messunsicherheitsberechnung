/**
 * Workspace-/Lebenszyklus-Status (docs/20).
 *
 * REINE Ableitung aus dem vorhandenen project-store — kein neuer persistierter
 * Zustand, keine Berechnung, keine Engine-Aufrufe. Unterscheidet sichtbar
 * zwischen „kein Projekt", Demo-Projekt und den Persistenzstaenden des
 * Benutzerprojekts.
 */
export type WorkspaceStatus = "none" | "demo" | "new" | "modified" | "saved";

export interface WorkspaceStatusInput {
  hasProject: boolean;
  /** Speicherpfad; null = noch nie gespeichert. */
  path: string | null;
  isDirty: boolean;
  /** Datenherkunft synthetisch (Demo-Projekt). */
  isDemo: boolean;
}

/**
 * Prioritaet: kein Projekt → Demo (Herkunft) → Persistenzstand
 * (neu = nie gespeichert + geaendert, geaendert = gespeichert + erneut
 * geaendert, sonst gespeichert).
 */
export function getWorkspaceStatus(input: WorkspaceStatusInput): WorkspaceStatus {
  if (!input.hasProject) return "none";
  if (input.isDemo) return "demo";
  if (input.isDirty) return input.path ? "modified" : "new";
  return "saved";
}
