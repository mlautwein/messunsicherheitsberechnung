import { FilePlus2, FolderOpen, FlaskConical, Save, SaveAll, X } from "lucide-react";
import { useShallow } from "zustand/react/shallow";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { EngineErrorAlert } from "@/components/EngineErrorAlert";
import { useProjectStore } from "@/stores/project-store";
import { useUiStore } from "@/stores/ui-store";
import { useT } from "@/shared/i18n";
import { useWorkspaceStatus } from "../use-workspace-status";
import { useWorkspaceActions } from "../use-workspace-actions";
import { WorkspaceStatusBadge } from "./WorkspaceStatusBadge";

/**
 * Dashboard-Arbeitsbereichskarte (docs/20): einziger sichtbarer Ort für den
 * Projektlebenszyklus und den Workspace-Status. Im projektlosen Zustand bietet
 * sie Neu/Öffnen/Demo (echter „Kein Projekt geöffnet"-Zustand); mit aktivem
 * Projekt Speichern/Speichern unter/Schließen. Keine Berechnung, keine
 * Engine-/Formel-Änderung.
 */
export function WorkspaceCard() {
  const t = useT();
  const status = useWorkspaceStatus();
  const { hasProject, projectName } = useProjectStore(
    useShallow((s) => ({ hasProject: s.project !== null, projectName: s.project?.name ?? null })),
  );
  const showDemoData = useUiStore((s) => s.showDemoData);
  const actions = useWorkspaceActions();

  return (
    <Card data-testid="workspace-card">
      <CardHeader>
        <div className="flex items-center justify-between gap-2">
          <CardTitle className="text-sm">{t.workspace.title}</CardTitle>
          <WorkspaceStatusBadge status={status} />
        </div>
      </CardHeader>
      <CardContent className="space-y-3">
        {hasProject ? (
          <>
            <div>
              <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                {t.workspace.loadedLabel}
              </p>
              <p className="mt-1 break-words text-sm font-semibold leading-snug">
                {projectName ?? t.common.none}
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <Button size="sm" onClick={actions.saveProject} disabled={actions.save.isPending}>
                <Save className="size-4" />
                {t.workspace.actions.save}
              </Button>
              <Button
                size="sm"
                variant="outline"
                onClick={() => void actions.saveProjectAs()}
                disabled={actions.save.isPending}
              >
                <SaveAll className="size-4" />
                {t.workspace.actions.saveAs}
              </Button>
              <Button size="sm" variant="outline" onClick={actions.closeProject}>
                <X className="size-4" />
                {t.workspace.actions.close}
              </Button>
            </div>
            <EngineErrorAlert error={actions.save.error} />
          </>
        ) : (
          <>
            <p className="text-sm text-muted-foreground" data-testid="workspace-empty">
              {t.workspace.noProjectHint}
            </p>
            <div className="flex flex-wrap gap-2">
              <Button size="sm" onClick={actions.newProject}>
                <FilePlus2 className="size-4" />
                {t.workspace.actions.new}
              </Button>
              <Button size="sm" variant="outline" onClick={actions.openProject}>
                <FolderOpen className="size-4" />
                {t.workspace.actions.open}
              </Button>
              {showDemoData ? (
                <Button size="sm" variant="outline" onClick={actions.startDemo}>
                  <FlaskConical className="size-4" />
                  {t.workspace.actions.demo}
                </Button>
              ) : null}
            </div>
          </>
        )}
      </CardContent>
    </Card>
  );
}
