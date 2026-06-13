import { useEffect, useState } from "react";
import { FolderOpen, Save, CheckCircle2 } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { EngineErrorAlert } from "@/components/EngineErrorAlert";
import { useLoadProject, useSaveProject } from "@/features/project";
import { useProjectStore } from "@/stores/project-store";
import { useSettingsStore } from "@/stores/settings-store";
import { pickProjectToOpen, pickProjectToSave, isTauri } from "@/shared/lib/file-dialog";
import { useT } from "@/shared/i18n";

/**
 * Laden/Speichern eines Projekts gegen die echte Engine.
 * Pfad kommt im Tauri-Betrieb aus dem Dialog, im Browser-Dev aus dem Textfeld.
 */
export function ProjectIoPanel() {
  const t = useT();
  const project = useProjectStore((s) => s.project);
  const storePath = useProjectStore((s) => s.path);
  const isDirty = useProjectStore((s) => s.isDirty);
  const defaultProjectDir = useSettingsStore((s) => s.defaultProjectDir);

  const load = useLoadProject();
  const save = useSaveProject();

  const [openPath, setOpenPath] = useState("");
  const [savePath, setSavePath] = useState("");

  // Speicherpfad mit dem geladenen Pfad vorbelegen.
  useEffect(() => {
    if (storePath) setSavePath(storePath);
  }, [storePath]);

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader>
          <CardTitle className="text-sm">{t.project.load}</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="flex gap-2">
            <Input
              aria-label={t.project.pathLabel}
              placeholder={t.project.pathPlaceholder}
              value={openPath}
              onChange={(e) => setOpenPath(e.target.value)}
            />
            {isTauri() ? (
              <Button
                variant="outline"
                onClick={async () => {
                  const picked = await pickProjectToOpen(defaultProjectDir ?? undefined);
                  if (picked) setOpenPath(picked);
                }}
              >
                {t.common.browse}
              </Button>
            ) : null}
            <Button
              onClick={() => load.mutate(openPath)}
              disabled={openPath.trim() === "" || load.isPending}
            >
              <FolderOpen className="size-4" />
              {load.isPending ? t.project.loading : t.project.loadAction}
            </Button>
          </div>
          <EngineErrorAlert error={load.error} />
        </CardContent>
      </Card>

      {project ? (
        <>
          <Card>
            <CardHeader>
              <CardTitle className="text-sm">{t.project.loaded}</CardTitle>
            </CardHeader>
            <CardContent className="space-y-1 text-sm">
              <Row label={t.project.name} value={project.name ?? t.common.dash} />
              <Row label={t.project.profile} value={project.calculationProfileId} />
              <Row label={t.project.method} value={project.method.methodName} />
              <Row
                label={t.project.parameter}
                value={`${project.method.parameter} · ${project.method.matrix}`}
              />
              <Row label={t.project.unit} value={project.method.unit} />
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-sm">{t.project.saveTitle}</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="flex gap-2">
                <Input
                  aria-label={t.project.savePathLabel}
                  placeholder={t.project.pathPlaceholder}
                  value={savePath}
                  onChange={(e) => setSavePath(e.target.value)}
                />
                {isTauri() ? (
                  <Button
                    variant="outline"
                    onClick={async () => {
                      const picked = await pickProjectToSave(
                        savePath || storePath || defaultProjectDir || undefined,
                      );
                      if (picked) setSavePath(picked);
                    }}
                  >
                    {t.common.chooseTarget}
                  </Button>
                ) : null}
                <Button
                  variant="secondary"
                  onClick={() => save.mutate({ project, path: savePath })}
                  disabled={savePath.trim() === "" || save.isPending}
                >
                  <Save className="size-4" />
                  {save.isPending ? t.project.saving : t.project.saveAction}
                </Button>
              </div>
              {save.isSuccess && !isDirty ? (
                <p className="flex items-center gap-1.5 text-sm text-success">
                  <CheckCircle2 className="size-4" /> {t.project.saved(save.data.bytes)}
                </p>
              ) : null}
              <EngineErrorAlert error={save.error} />
            </CardContent>
          </Card>
        </>
      ) : null}
    </div>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between gap-4">
      <span className="text-muted-foreground">{label}</span>
      <span className="text-right font-medium">{value}</span>
    </div>
  );
}
