import { useEffect, useState } from "react";
import { FileDown, CheckCircle2, Circle, FolderOpen, RefreshCw } from "lucide-react";
import { Link } from "react-router-dom";
import { EngineError, type ReportFormat } from "@/api";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { PrerequisiteNotice } from "@/components/PrerequisiteNotice";
import { EngineErrorAlert } from "@/components/EngineErrorAlert";
import { InfoTip } from "@/components/InfoTip";
import { useExportReport } from "@/features/reports/hooks/use-export-report";
import { useExplainCalculation } from "@/features/calculation/hooks/use-explain-calculation";
import { useProjectStore } from "@/stores/project-store";
import { useCalculationStore } from "@/stores/calculation-store";
import { useSettingsStore } from "@/stores/settings-store";
import { formatMeasurement } from "@/shared/lib/rounding";
import { useRoundingPreferences } from "@/shared/hooks/use-rounding-preferences";
import { pickReportToSave, isTauri } from "@/shared/lib/file-dialog";
import { routes } from "@/app/routes";
import { useT, type Messages } from "@/shared/i18n";
import { cn } from "@/shared/lib/utils";
import { normalizeMethodKind } from "@/components/MethodKindBadge";

const FORMATS: { id: ReportFormat; label: string }[] = [
  { id: "pdf", label: "PDF" },
  { id: "json", label: "JSON" },
  { id: "csv", label: "CSV" },
];

type ExplainExportStatus = "loading" | "ready" | "failed";

/**
 * Berichtsexport (Teil G). Voraussetzungen werden sichtbar als Checkliste
 * gezeigt: Projekt geladen, Berechnung vorhanden, Rechenweg (Explain)
 * geladen — Letzterer wird automatisch nachgeladen. Der Bericht selbst
 * kommt ausschließlich aus der Engine.
 */
export function ReportExportPanel() {
  const t = useT();
  const project = useProjectStore((s) => s.project);
  const result = useCalculationStore((s) => s.result);
  const explanation = useCalculationStore((s) => s.explanation);
  const setExplanation = useCalculationStore((s) => s.setExplanation);
  const locale = useSettingsStore((s) => s.locale);
  const prefs = useRoundingPreferences();
  const defaultExportDir = useSettingsStore((s) => s.defaultExportDir);

  // Erklärung automatisch nachladen (Export-Voraussetzung).
  const explainQuery = useExplainCalculation();
  useEffect(() => {
    if (explainQuery.data) setExplanation(explainQuery.data.explanation);
  }, [explainQuery.data, setExplanation]);

  const exportMut = useExportReport();
  const [format, setFormat] = useState<ReportFormat>("pdf");
  const [path, setPath] = useState("");

  if (!project || !result) {
    return (
      <PrerequisiteNotice
        icon={FileDown}
        testId="no-result-notice"
        title={t.export.notPossibleTitle}
        reason={t.export.notPossibleReason}
        hint={t.export.notPossibleHint}
        action={
          <Button asChild variant="outline">
            <Link to={routes.berechnung}>{t.export.toCalculation}</Link>
          </Button>
        }
      />
    );
  }

  const r = result.result;
  const display = formatMeasurement(r, prefs, locale);
  const explanationReady = explanation !== null || explainQuery.data !== undefined;
  const explainStatus = getExplainStatus(explanationReady, explainQuery);
  const exportBlockReason = getExportBlockReason(t, {
    explainStatus,
    path,
    exportPending: exportMut.isPending,
  });
  const canExport = exportBlockReason === null;

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader>
          <CardTitle className="text-sm">{t.export.currentTitle}</CardTitle>
        </CardHeader>
        <CardContent className="space-y-1 text-sm">
          <Row label={t.project.name} value={project.name ?? t.common.dash} />
          <Row label={t.project.profile} value={project.calculationProfileId} />
          <Row
            label={t.methodKind.label}
            value={t.methodKind.values[normalizeMethodKind(project.methodKind)]}
          />
          <Row
            label={t.calculation.combined}
            value={`${display.combinedStandardUncertainty} ${r.unit}`}
          />
          <Row
            label={t.calculation.expanded}
            value={`${display.expandedUncertainty} ${r.unit} (k=${display.coverageFactor})`}
          />
          <Row label={t.warnings.title} value={String(result.warnings.length)} />
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-sm">{t.export.prerequisitesTitle}</CardTitle>
        </CardHeader>
        <CardContent>
          <ul className="space-y-1 text-sm" data-testid="export-prerequisites">
            <PrereqRow ok label={t.export.prereqProject} />
            <PrereqRow ok label={t.export.prereqResult} />
            <PrereqRow ok={explainStatus === "ready"} label={t.export.prereqExplanation} />
          </ul>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-sm">{t.export.exportTitle}</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <fieldset>
            <legend className="mb-1 flex items-center gap-1.5 text-sm font-medium">
              {t.export.format}
              <InfoTip label={t.export.contentsTitle}>{t.export.contentsBody}</InfoTip>
            </legend>
            <div className="flex gap-2" role="radiogroup" aria-label={t.export.format}>
              {FORMATS.map((f) => (
                <Button
                  key={f.id}
                  type="button"
                  size="sm"
                  variant={format === f.id ? "default" : "outline"}
                  role="radio"
                  aria-checked={format === f.id}
                  onClick={() => setFormat(f.id)}
                >
                  {f.label}
                </Button>
              ))}
            </div>
          </fieldset>

          <div className="space-y-1">
            <label className="text-sm font-medium" htmlFor="export-path">
              {t.export.targetPath}
            </label>
            <div className="flex gap-2">
              <Input
                id="export-path"
                aria-label={t.export.targetPath}
                placeholder={`/Pfad/zu/bericht.${format}`}
                value={path}
                onChange={(e) => setPath(e.target.value)}
              />
              {isTauri() ? (
                <Button
                  type="button"
                  variant="outline"
                  onClick={async () => {
                    const picked = await pickReportToSave(format, path || defaultExportDir || undefined);
                    if (picked) setPath(picked);
                  }}
                >
                  {t.common.chooseTarget}
                </Button>
              ) : null}
            </div>
          </div>

          <ExplainExportStatusNotice
            status={explainStatus}
            error={explainQuery.error}
            isFetching={explainQuery.isFetching}
            onRetry={() => void explainQuery.refetch()}
          />

          {exportBlockReason ? (
            <p id="export-block-reason" className="text-xs text-muted-foreground">
              {t.export.blockPrefix}: {exportBlockReason}
            </p>
          ) : null}

          <Button
            type="button"
            onClick={() => exportMut.mutate({ format, path })}
            disabled={!canExport}
            aria-describedby={exportBlockReason ? "export-block-reason" : undefined}
            title={exportBlockReason ?? undefined}
          >
            <FileDown className="size-4" />
            {exportMut.isPending ? t.export.exporting : t.export.exportAction}
          </Button>

          {exportMut.isSuccess ? (
            <div
              role="status"
              className="space-y-2 rounded-md border border-success/40 bg-success/10 px-3 py-2 text-sm"
            >
              <p className="flex items-center gap-1.5 text-success">
                <CheckCircle2 className="size-4" /> {t.export.written}
              </p>
              <dl className="grid grid-cols-[5rem_1fr] gap-x-3 gap-y-0.5 text-xs">
                <dt className="text-muted-foreground">{t.export.path}</dt>
                <dd className="break-all font-mono">{exportMut.data.path}</dd>
                <dt className="text-muted-foreground">{t.export.format}</dt>
                <dd className="font-mono">{exportMut.data.format}</dd>
                <dt className="text-muted-foreground">{t.export.size}</dt>
                <dd className="font-mono">
                  {exportMut.data.bytes} {t.export.bytes}
                </dd>
              </dl>
              {isTauri() ? (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={async () => {
                    const { revealItemInDir } = await import("@tauri-apps/plugin-opener");
                    await revealItemInDir(exportMut.data.path);
                  }}
                >
                  <FolderOpen className="size-4" />
                  {t.common.showInFolder}
                </Button>
              ) : null}
            </div>
          ) : null}

          <EngineErrorAlert error={exportMut.error} />
        </CardContent>
      </Card>
    </div>
  );
}

function PrereqRow({ ok, label }: { ok: boolean; label: string }) {
  return (
    <li className="flex items-center gap-2">
      {ok ? (
        <CheckCircle2 className="size-4 shrink-0 text-success" aria-hidden />
      ) : (
        <Circle className="size-4 shrink-0 text-muted-foreground" aria-hidden />
      )}
      <span className={cn(!ok && "text-muted-foreground")}>{label}</span>
    </li>
  );
}

function getExplainStatus(
  explanationReady: boolean,
  explainQuery: ReturnType<typeof useExplainCalculation>,
): ExplainExportStatus {
  if (explanationReady) return "ready";
  if (explainQuery.isFetching || explainQuery.isPending) return "loading";
  if (explainQuery.isError) return "failed";
  return "loading";
}

function getExportBlockReason(
  t: Messages,
  {
    explainStatus,
    path,
    exportPending,
  }: {
    explainStatus: ExplainExportStatus;
    path: string;
    exportPending: boolean;
  },
): string | null {
  if (explainStatus === "loading") return t.export.blockExplainLoading;
  if (explainStatus === "failed") return t.export.blockExplainFailed;
  if (path.trim() === "") return t.export.blockPathMissing;
  if (exportPending) return t.export.blockExportRunning;
  return null;
}

function ExplainExportStatusNotice({
  status,
  error,
  isFetching,
  onRetry,
}: {
  status: ExplainExportStatus;
  error: unknown;
  isFetching: boolean;
  onRetry: () => void;
}) {
  const t = useT();

  if (status === "ready") {
    return (
      <div role="status" className="flex items-center gap-2 text-xs text-muted-foreground">
        <Badge variant="success">{t.export.explainReadyBadge}</Badge>
        {t.export.explainReadyHint}
      </div>
    );
  }

  if (status === "loading") {
    return (
      <div role="status" className="flex items-center gap-2 text-xs text-muted-foreground">
        <Badge variant="warning">{t.export.explainLoadingBadge}</Badge>
        {t.export.explainLoadingHint}
      </div>
    );
  }

  return (
    <div role="alert" className="space-y-2 rounded-md border border-danger/40 bg-danger/5 p-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-xs text-muted-foreground">
          <Badge variant="danger">{explainFailureLabel(t, error)}</Badge>
          {t.export.explainFailedHint}
        </div>
        <Button type="button" size="sm" variant="outline" onClick={onRetry} disabled={isFetching}>
          <RefreshCw className="size-3.5" aria-hidden />
          {isFetching ? t.common.loading : t.export.explainRetry}
        </Button>
      </div>
      <EngineErrorAlert error={error} />
    </div>
  );
}

function explainFailureLabel(t: Messages, error: unknown): string {
  if (error instanceof EngineError) {
    if (error.code === "engine.timeout") return t.export.failureTimeout;
    if (error.code === "engine.unreachable") return t.export.failureDisconnected;
    return t.export.failureApi;
  }
  return t.export.failureGeneric;
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between gap-4">
      <span className="text-muted-foreground">{label}</span>
      <span className="text-right font-medium">{value}</span>
    </div>
  );
}
