import { ShieldCheck, FolderOpen, Play } from "lucide-react";
import { Link } from "react-router-dom";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge, type BadgeProps } from "@/components/ui/badge";
import { EmptyState } from "@/components/EmptyState";
import { EngineErrorAlert } from "@/components/EngineErrorAlert";
import { ValidationRunView } from "@/components/ValidationRunView";
import { ReferenceReportSummary } from "@/components/ReferenceReportSummary";
import { useRunValidation } from "@/features/validation";
import { useProjectStore } from "@/stores/project-store";
import { useSettingsStore } from "@/stores/settings-store";
import { pickDirectory, isTauri } from "@/shared/lib/file-dialog";
import { routes } from "@/app/routes";

const STATUS_VARIANT: Record<string, NonNullable<BadgeProps["variant"]>> = {
  Passed: "success",
  Failed: "danger",
  Invalid: "warning",
};

/** Gesamtstatus = schlechtester der von der Engine gemeldeten Stati (reine Anzeige). */
function overallStatus(statuses: string[]): string | null {
  if (statuses.includes("Invalid")) return "Invalid";
  if (statuses.includes("Failed")) return "Failed";
  return statuses.length > 0 ? "Passed" : null;
}

export function ValidationPanel() {
  const project = useProjectStore((s) => s.project);
  const referenceDir = useSettingsStore((s) => s.referenceDir);
  const setReferenceDir = useSettingsStore((s) => s.setReferenceDir);
  const run = useRunValidation();

  if (!project) {
    return (
      <EmptyState
        icon={ShieldCheck}
        title="Kein Projekt geladen"
        description="Lade zuerst ein Projekt, dann kann die Validierung laufen."
        action={
          <Button asChild variant="outline">
            <Link to={routes.projekt}>Zur Projekt-Seite</Link>
          </Button>
        }
      />
    );
  }

  const data = run.data;
  const overall = data
    ? overallStatus([data.report?.status, data.referenceReport?.status].filter(Boolean) as string[])
    : null;

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader>
          <CardTitle className="text-sm">Referenzvalidierung</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="space-y-1">
            <label className="text-sm font-medium" htmlFor="reference-dir">
              Referenzverzeichnis (optional)
            </label>
            <div className="flex gap-2">
              <Input
                id="reference-dir"
                aria-label="Referenzverzeichnis"
                placeholder="z. B. samples/reference-validation"
                value={referenceDir ?? ""}
                onChange={(e) => setReferenceDir(e.target.value === "" ? null : e.target.value)}
              />
              {isTauri() ? (
                <Button
                  variant="outline"
                  onClick={async () => {
                    const dir = await pickDirectory(referenceDir ?? undefined);
                    if (dir) setReferenceDir(dir);
                  }}
                >
                  <FolderOpen className="size-4" />
                  Waehlen …
                </Button>
              ) : null}
            </div>
            <p className="text-xs text-muted-foreground">
              Ohne Verzeichnis laeuft nur die Inline-Validierung des geladenen Projekts.
            </p>
          </div>

          <Button onClick={() => run.mutate(referenceDir ?? null)} disabled={run.isPending}>
            <Play className="size-4" />
            {run.isPending ? "Validiert …" : "Validierung ausfuehren"}
          </Button>

          <EngineErrorAlert error={run.error} />
        </CardContent>
      </Card>

      {data ? (
        <>
          {overall ? (
            <div className="flex items-center gap-2">
              <span className="text-sm font-medium">Gesamtstatus:</span>
              <Badge variant={STATUS_VARIANT[overall] ?? "secondary"}>{overall}</Badge>
            </div>
          ) : null}

          <Card>
            <CardHeader>
              <CardTitle className="text-sm">Inline-Validierung</CardTitle>
            </CardHeader>
            <CardContent>
              <ValidationRunView report={data.report} />
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-sm">Referenzvalidierung</CardTitle>
            </CardHeader>
            <CardContent>
              <ReferenceReportSummary
                report={data.referenceReport}
                suites={data.referenceSuites ?? []}
                referenceDir={referenceDir}
              />
            </CardContent>
          </Card>
        </>
      ) : null}
    </div>
  );
}
