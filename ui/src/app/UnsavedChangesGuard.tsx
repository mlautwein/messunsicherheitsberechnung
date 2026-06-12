import { useUnsavedChangesGuard } from "@/shared/hooks/use-unsaved-changes-guard";

/**
 * Mountet den Datenverlust-Schutz (beforeunload + Tauri CloseRequested).
 * Rendert nichts; reine Lifecycle-Verdrahtung.
 */
export function UnsavedChangesGuard() {
  useUnsavedChangesGuard();
  return null;
}
