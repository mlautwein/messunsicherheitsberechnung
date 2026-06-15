/**
 * Projektlebenszyklus-Aktionen (docs/20): Neu, Öffnen, Demo, Speichern,
 * Speichern unter, Schließen.
 *
 * Eine gemeinsame Quelle für alle Lifecycle-Übergänge, damit Dashboard und
 * sonstige Einstiegspunkte denselben Pfad (inkl. Unsaved-Guard und Navigation)
 * nutzen. Reine UI-/State-/Navigations-Logik — keine Berechnung, keine
 * Formel-/Engine-Änderung. Speichern delegiert an die bestehende
 * `useSaveProject`-Mutation (echte Engine).
 */
import { useCallback } from "react";
import { useNavigate } from "react-router-dom";
import { useShallow } from "zustand/react/shallow";
import { routes } from "@/app/routes";
import { useProjectStore } from "@/stores/project-store";
import { useSettingsStore } from "@/stores/settings-store";
import { useSaveProject } from "@/features/project";
import { useOpenDemoProject } from "@/features/project/use-open-demo";
import { pickProjectToSave, isTauri } from "@/shared/lib/file-dialog";
import { useT } from "@/shared/i18n";

export interface WorkspaceActions {
  newProject: () => void;
  openProject: () => void;
  startDemo: () => void;
  saveProject: () => void;
  saveProjectAs: () => Promise<void>;
  closeProject: () => void;
  /** Status der zugrunde liegenden Speicher-Mutation (für Pending/Fehler-UI). */
  save: ReturnType<typeof useSaveProject>;
}

export function useWorkspaceActions(): WorkspaceActions {
  const t = useT();
  const navigate = useNavigate();
  const { project, path, isDirty, clear } = useProjectStore(
    useShallow((s) => ({
      project: s.project,
      path: s.path,
      isDirty: s.isDirty,
      clear: s.clear,
    })),
  );
  const defaultProjectDir = useSettingsStore((s) => s.defaultProjectDir);
  const save = useSaveProject();
  const openDemo = useOpenDemoProject();

  // Vor verwerfenden Übergängen bei ungespeicherten Änderungen bestätigen.
  const confirmDiscard = useCallback((): boolean => {
    if (!isDirty) return true;
    if (typeof window === "undefined") return true;
    return window.confirm(t.workspace.unsavedConfirm);
  }, [isDirty, t.workspace.unsavedConfirm]);

  const newProject = useCallback(() => {
    if (confirmDiscard()) navigate(routes.projektWizard);
  }, [confirmDiscard, navigate]);

  const openProject = useCallback(() => {
    if (confirmDiscard()) navigate(routes.projekt);
  }, [confirmDiscard, navigate]);

  const startDemo = useCallback(() => {
    if (confirmDiscard()) openDemo();
  }, [confirmDiscard, openDemo]);

  const closeProject = useCallback(() => {
    if (!project) return;
    if (!confirmDiscard()) return;
    clear();
    navigate(routes.dashboard);
  }, [project, confirmDiscard, clear, navigate]);

  const saveProjectAs = useCallback(async () => {
    if (!project) return;
    const picked = await pickProjectToSave(path ?? defaultProjectDir ?? undefined);
    if (picked) {
      save.mutate({ project, path: picked });
      return;
    }
    // Browser/Dev ohne FS-Dialog: Pfad im IO-Panel der Projekt-Seite wählen.
    if (!isTauri()) navigate(routes.projekt);
  }, [project, path, defaultProjectDir, save, navigate]);

  const saveProject = useCallback(() => {
    if (!project) return;
    if (path) {
      save.mutate({ project, path });
      return;
    }
    // Noch kein Pfad → wie „Speichern unter".
    void saveProjectAs();
  }, [project, path, save, saveProjectAs]);

  return { newProject, openProject, startDemo, saveProject, saveProjectAs, closeProject, save };
}
