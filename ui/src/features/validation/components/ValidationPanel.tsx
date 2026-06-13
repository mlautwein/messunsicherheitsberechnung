import { ShieldCheck, FolderOpen, Play } from "lucide-react";
import { Link } from "react-router-dom";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge, type BadgeProps } from "@/components/ui/badge";
import { EmptyState } from "@/components/EmptyState";
import { EngineErrorAlert } from "@/components/EngineErrorAlert";
import { InfoTip } from "@/components/InfoTip";
import { ValidationRunView } from "@/components/ValidationRunView";
import { ReferenceReportSummary } from "@/components/ReferenceReportSummary";
import {
  ChartSuspense,
  LazyValidationErrorNavigator,
  LazyValidationFailureHotspots,
  LazyValidationMatrix,
  LazyValidationSummaryChart,
  LazyValidationToleranceChart,
} from "@/components/charts/lazy";
import { ChartCard } from "@/components/charts/ChartCard";
import { ValidationOverview } from "@/components/charts/ValidationOverview";
import { useRunValidation } from "@/features/validation/hooks/use-run-validation";
import { useProjectStore } from "@/stores/project-store";
import { useSettingsStore } from "@/stores/settings-store";
import { pickDirectory, isTauri } from "@/shared/lib/file-dialog";
import { routes } from "@/app/routes";
import { useT, tokenLabel } from "@/shared/i18n";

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
  const t = useT();
  const project = useProjectStore((s) => s.project);
  const referenceDir = useSettingsStore((s) => s.referenceDir);
  const setReferenceDir = useSettingsStore((s) => s.setReferenceDir);
  const run = useRunValidation();

  if (!project) {
    return (
      <EmptyState
        icon={ShieldCheck}
        title={t.calculation.noProjectTitle}
        description={t.calculation.noProjectHint}
        action={
          <Button asChild variant="outline">
            <Link to={routes.projekt}>{t.calculation.toProject}</Link>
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
          <CardTitle className="text-sm">{t.validation.title}</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="space-y-1">
            <label className="flex items-center gap-1.5 text-sm font-medium" htmlFor="reference-dir">
              {t.validation.referenceDir}
              <InfoTip label={t.help.validation.title}>{t.help.validation.tip}</InfoTip>
            </label>
            <div className="flex gap-2">
              <Input
                id="reference-dir"
                aria-label={t.validation.referenceDir}
                placeholder={t.settings.referenceDirPlaceholder}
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
                  {t.common.choose}
                </Button>
              ) : null}
            </div>
            <p className="text-xs text-muted-foreground">{t.validation.referenceDirHint}</p>
          </div>

          <Button onClick={() => run.mutate(referenceDir ?? null)} disabled={run.isPending}>
            <Play className="size-4" />
            {run.isPending ? t.validation.running : t.validation.run}
          </Button>

          <EngineErrorAlert error={run.error} />
        </CardContent>
      </Card>

      {data ? (
        <>
          {overall ? (
            <div className="flex items-center gap-2">
              <span className="text-sm font-medium">{t.validation.overall}:</span>
              {/* Lokalisiertes Label; der Vertrags-Token bleibt im title sichtbar. */}
              <Badge variant={STATUS_VARIANT[overall] ?? "secondary"} title={overall}>
                {tokenLabel(t, overall)}
              </Badge>
            </div>
          ) : null}

          {data.report || (data.referenceSuites ?? []).length > 0 ? (
            <div className="grid grid-cols-1 gap-3 xl:grid-cols-2">
              <ChartCard title={t.charts.validationSummaryTitle}>
                <ChartSuspense>
                  <LazyValidationSummaryChart
                    report={data.report}
                    suites={data.referenceSuites ?? []}
                  />
                </ChartSuspense>
              </ChartCard>
              {(data.referenceSuites ?? []).length > 0 ? (
                <>
                  <ChartCard title={t.charts.validationOverviewTitle}>
                    <ValidationOverview suites={data.referenceSuites ?? []} />
                  </ChartCard>
                  <ChartCard title={t.charts.validationNavigationTitle} className="xl:col-span-2">
                    <ChartSuspense>
                      <LazyValidationErrorNavigator suites={data.referenceSuites ?? []} />
                    </ChartSuspense>
                  </ChartCard>
                  <ChartCard title={t.charts.validationHotspotsTitle} className="xl:col-span-2">
                    <ChartSuspense>
                      <LazyValidationFailureHotspots suites={data.referenceSuites ?? []} />
                    </ChartSuspense>
                  </ChartCard>
                  <ChartCard title={t.charts.validationMatrixTitle} className="xl:col-span-2">
                    <ChartSuspense>
                      <LazyValidationMatrix suites={data.referenceSuites ?? []} />
                    </ChartSuspense>
                  </ChartCard>
                  <ChartCard title={t.charts.validationToleranceTitle} className="xl:col-span-2">
                    <ChartSuspense>
                      <LazyValidationToleranceChart suites={data.referenceSuites ?? []} />
                    </ChartSuspense>
                  </ChartCard>
                </>
              ) : null}
            </div>
          ) : null}

          <Card>
            <CardHeader>
              <CardTitle className="text-sm">{t.validation.inlineTitle}</CardTitle>
            </CardHeader>
            <CardContent>
              <ValidationRunView report={data.report} />
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-sm">{t.validation.referenceTitle}</CardTitle>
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
