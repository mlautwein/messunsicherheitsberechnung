import { useEffect, useState } from "react";
import { FileDown, CheckCircle2, FolderOpen, RefreshCw } from "lucide-react";
import { Link } from "react-router-dom";
import { EngineError, type ReportFormat } from "@/api";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { EmptyState } from "@/components/EmptyState";
import { EngineErrorAlert } from "@/components/EngineErrorAlert";
import { useExportReport } from "@/features/reports";
import { useExplainCalculation } from "@/features/calculation";
import { useProjectStore } from "@/stores/project-store";
import { useCalculationStore } from "@/stores/calculation-store";
import { useSettingsStore } from "@/stores/settings-store";
import { formatNumber } from "@/shared/lib/number-format";
import { pickReportToSave, isTauri } from "@/shared/lib/file-dialog";
import { routes } from "@/app/routes";

const FORMATS: { id: ReportFormat; label: string }[] = [
  { id: "pdf", label: "PDF" },
  { id: "json", label: "JSON" },
  { id: "csv", label: "CSV" },
];

type ExplainExportStatus = "loading" | "ready" | "failed";

/**
 * Berichtsexport. Voraussetzung: Projekt geladen, Berechnung vorhanden und der
 * Rechenweg (Explain) geladen — Letzterer wird automatisch nachgeladen. Der
 * Bericht selbst kommt ausschliesslich aus der Engine.
 */
export function ReportExportPanel() {
  const project = useProjectStore((s) => s.project);
  const result = useCalculationStore((s) => s.result);
  const explanation = useCalculationStore((s) => s.explanation);
  const setExplanation = useCalculationStore((s) => s.setExplanation);
  const locale = useSettingsStore((s) => s.locale);
  const defaultExportDir = useSettingsStore((s) => s.defaultExportDir);

  // Erklaerung automatisch nachladen (Export-Voraussetzung).
  const explainQuery = useExplainCalculation();
  useEffect(() => {
    if (explainQuery.data) setExplanation(explainQuery.data.explanation);
  }, [explainQuery.data, setExplanation]);

  const exportMut = useExportReport();
  const [format, setFormat] = useState<ReportFormat>("pdf");
  const [path, setPath] = useState("");

  if (!project || !result) {
    return (
      <EmptyState
        icon={FileDown}
        title="Export nicht moeglich"
        description="Erst ein Projekt laden und berechnen."
        action={
          <Button asChild variant="outline">
            <Link to={routes.berechnung}>Zur Berechnung</Link>
          </Button>
        }
      />
    );
  }

  const r = result.result;
  const show = (n: number) => formatNumber(n, locale, { maximumFractionDigits: 20 });
  const explanationReady = explanation !== null || explainQuery.data !== undefined;
  const explainStatus = getExplainStatus(explanationReady, explainQuery);
  const exportBlockReason = getExportBlockReason({
    explainStatus,
    path,
    exportPending: exportMut.isPending,
  });
  const canExport = exportBlockReason === null;

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader>
          <CardTitle className="text-sm">Aktuelles Projekt &amp; Ergebnis</CardTitle>
        </CardHeader>
        <CardContent className="space-y-1 text-sm">
          <Row label="Projekt" value={project.name ?? "—"} />
          <Row label="Profil" value={project.calculationProfileId} />
          <Row
            label="Kombinierte Standardunsicherheit"
            value={`${show(r.combinedStandardUncertainty)} ${r.unit}`}
          />
          <Row
            label="Erweiterte Unsicherheit"
            value={`${show(r.expandedUncertainty)} ${r.unit} (k=${show(r.coverageFactor)})`}
          />
          <Row label="Warnungen" value={String(result.warnings.length)} />
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-sm">Bericht exportieren</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <fieldset>
            <legend className="mb-1 text-sm font-medium">Format</legend>
            <div className="flex gap-2" role="radiogroup" aria-label="Format">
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
              Zielpfad
            </label>
            <div className="flex gap-2">
              <Input
                id="export-path"
                aria-label="Zielpfad"
                placeholder={`/Pfad/zu/bericht.${format}`}
                value={path}
                onChange={(e) => setPath(e.target.value)}
              />
              {isTauri() ? (
                <Button
                  variant="outline"
                  onClick={async () => {
                    const picked = await pickReportToSave(format, path || defaultExportDir || undefined);
                    if (picked) setPath(picked);
                  }}
                >
                  Ziel waehlen …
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
              Export nicht moeglich: {exportBlockReason}
            </p>
          ) : null}

          <Button
            onClick={() => exportMut.mutate({ format, path })}
            disabled={!canExport}
            aria-describedby={exportBlockReason ? "export-block-reason" : undefined}
            title={exportBlockReason ?? undefined}
          >
            <FileDown className="size-4" />
            {exportMut.isPending ? "Exportiert …" : "Bericht exportieren"}
          </Button>

          {exportMut.isSuccess ? (
            <div className="space-y-2 rounded-md border border-success/40 bg-success/10 px-3 py-2 text-sm">
              <p className="flex items-center gap-1.5 text-success">
                <CheckCircle2 className="size-4" /> Bericht geschrieben.
              </p>
              <dl className="grid grid-cols-[5rem_1fr] gap-x-3 gap-y-0.5 text-xs">
                <dt className="text-muted-foreground">Pfad</dt>
                <dd className="break-all font-mono">{exportMut.data.path}</dd>
                <dt className="text-muted-foreground">Format</dt>
                <dd className="font-mono">{exportMut.data.format}</dd>
                <dt className="text-muted-foreground">Groesse</dt>
                <dd className="font-mono">{exportMut.data.bytes} Bytes</dd>
              </dl>
              {isTauri() ? (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={async () => {
                    const { revealItemInDir } = await import("@tauri-apps/plugin-opener");
                    await revealItemInDir(exportMut.data.path);
                  }}
                >
                  <FolderOpen className="size-4" />
                  Im Ordner zeigen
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

function getExplainStatus(
  explanationReady: boolean,
  explainQuery: ReturnType<typeof useExplainCalculation>,
): ExplainExportStatus {
  if (explanationReady) return "ready";
  if (explainQuery.isFetching || explainQuery.isPending) return "loading";
  if (explainQuery.isError) return "failed";
  return "loading";
}

function getExportBlockReason({
  explainStatus,
  path,
  exportPending,
}: {
  explainStatus: ExplainExportStatus;
  path: string;
  exportPending: boolean;
}): string | null {
  if (explainStatus === "loading") return "Rechenweg wird noch geladen.";
  if (explainStatus === "failed") {
    return "Rechenweg konnte nicht geladen werden. Bitte erneut laden.";
  }
  if (path.trim() === "") return "Zielpfad fehlt.";
  if (exportPending) return "Export laeuft bereits.";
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
  if (status === "ready") {
    return (
      <div className="flex items-center gap-2 text-xs text-muted-foreground">
        <Badge variant="success">Rechenweg verfuegbar</Badge>
        Export kann den Engine-Bericht erzeugen.
      </div>
    );
  }

  if (status === "loading") {
    return (
      <div className="flex items-center gap-2 text-xs text-muted-foreground" aria-live="polite">
        <Badge variant="warning">Rechenweg wird geladen</Badge>
        Voraussetzung fuer den Export.
      </div>
    );
  }

  return (
    <div className="space-y-2 rounded-md border border-danger/40 bg-danger/5 p-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-xs text-muted-foreground">
          <Badge variant="danger">{explainFailureLabel(error)}</Badge>
          Rechenweg fehlgeschlagen. Export bleibt deaktiviert.
        </div>
        <Button type="button" size="sm" variant="outline" onClick={onRetry} disabled={isFetching}>
          <RefreshCw className="size-3.5" aria-hidden />
          {isFetching ? "Laedt …" : "Rechenweg erneut laden"}
        </Button>
      </div>
      <EngineErrorAlert error={error} />
    </div>
  );
}

function explainFailureLabel(error: unknown): string {
  if (error instanceof EngineError) {
    if (error.code === "engine.timeout") return "Timeout";
    if (error.code === "engine.unreachable") return "Engine getrennt";
    return "API-Fehler";
  }
  return "Fehler";
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between gap-4">
      <span className="text-muted-foreground">{label}</span>
      <span className="text-right font-medium">{value}</span>
    </div>
  );
}
