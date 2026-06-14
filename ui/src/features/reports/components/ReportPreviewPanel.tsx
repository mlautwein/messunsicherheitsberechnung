import { Fragment, useMemo, useState } from "react";
import { Eye, FileText, RefreshCw } from "lucide-react";
import { type ReportFormat, type ReportVariant } from "@/api";
import type { RenderReportResponse, ReportPreviewSection } from "@/schemas";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { EmptyState } from "@/components/EmptyState";
import { EngineErrorAlert } from "@/components/EngineErrorAlert";
import { InfoTip } from "@/components/InfoTip";
import { useRenderReport } from "@/features/reports/hooks/use-render-report";
import { useProjectStore } from "@/stores/project-store";
import { useCalculationStore } from "@/stores/calculation-store";
import { parseDelimited } from "@/shared/lib/csv";
import { useT, type Messages } from "@/shared/i18n";

const FORMATS: { id: ReportFormat; label: string }[] = [
  { id: "pdf", label: "PDF" },
  { id: "json", label: "JSON" },
  { id: "csv", label: "CSV" },
];

function variantOptions(t: Messages): { id: ReportVariant; label: string }[] {
  return [
    { id: "full", label: t.export.preview.variantFull },
    { id: "technical", label: t.export.preview.variantTechnical },
    { id: "management", label: t.export.preview.variantManagement },
  ];
}

/**
 * Berichts-Vorschau (Exportbereich). Der Nutzer waehlt Format und Variante und
 * laedt die Vorschau; der Inhalt (strukturierte Abschnitte + Rohinhalt) kommt
 * AUSSCHLIESSLICH aus der Engine (POST /v1/reports:render). Es wird im Frontend
 * nichts gerendert, gerechnet oder serialisiert — auch kein PDF/CSV/JSON. Bei
 * PDF wird nur der von der Engine gelieferte strukturierte Inhalt angezeigt; das
 * Binaerdokument wird NICHT im Browser erzeugt.
 */
export function ReportPreviewPanel() {
  const t = useT();
  const project = useProjectStore((s) => s.project);
  const result = useCalculationStore((s) => s.result);
  const [format, setFormat] = useState<ReportFormat>("pdf");
  const [variant, setVariant] = useState<ReportVariant>("full");
  const [requested, setRequested] = useState(false);

  const query = useRenderReport(format, variant, requested);

  // Voraussetzung (Projekt + Berechnung) wird vom Export-Panel als Leerzustand
  // angezeigt; die Vorschau bleibt dann unsichtbar, um Redundanz zu vermeiden.
  if (!project || !result) return null;

  const data = query.data;
  const loadLabel = requested
    ? query.isFetching
      ? t.export.preview.loading
      : t.export.preview.reload
    : t.export.preview.load;

  return (
    <Card data-testid="report-preview">
      <CardHeader>
        <CardTitle className="flex items-center gap-1.5 text-sm">
          {t.export.preview.title}
          <InfoTip label={t.export.preview.title}>{t.export.preview.description}</InfoTip>
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <fieldset>
          <legend className="mb-1 text-sm font-medium">{t.export.preview.formatLabel}</legend>
          <div className="flex gap-2" role="radiogroup" aria-label={t.export.preview.formatLabel}>
            {FORMATS.map((f) => (
              <Button
                key={f.id}
                type="button"
                size="sm"
                variant={format === f.id ? "default" : "outline"}
                role="radio"
                aria-checked={format === f.id}
                data-testid={`preview-format-${f.id}`}
                onClick={() => setFormat(f.id)}
              >
                {f.label}
              </Button>
            ))}
          </div>
        </fieldset>

        <fieldset>
          <legend className="mb-1 text-sm font-medium">{t.export.preview.variantLabel}</legend>
          <div className="flex flex-wrap gap-2" role="radiogroup" aria-label={t.export.preview.variantLabel}>
            {variantOptions(t).map((v) => (
              <Button
                key={v.id}
                type="button"
                size="sm"
                variant={variant === v.id ? "default" : "outline"}
                role="radio"
                aria-checked={variant === v.id}
                data-testid={`preview-variant-${v.id}`}
                onClick={() => setVariant(v.id)}
              >
                {v.label}
              </Button>
            ))}
          </div>
        </fieldset>

        <Button
          type="button"
          data-testid="report-preview-load"
          disabled={query.isFetching}
          onClick={() => {
            if (!requested) setRequested(true);
            else void query.refetch();
          }}
        >
          {requested && query.isFetching ? (
            <RefreshCw className="size-4 animate-spin" aria-hidden />
          ) : (
            <Eye className="size-4" aria-hidden />
          )}
          {loadLabel}
        </Button>

        <PreviewBody
          requested={requested}
          isFetching={query.isFetching}
          isError={query.isError}
          error={query.error}
          data={data}
        />
      </CardContent>
    </Card>
  );
}

function PreviewBody({
  requested,
  isFetching,
  isError,
  error,
  data,
}: {
  requested: boolean;
  isFetching: boolean;
  isError: boolean;
  error: unknown;
  data: RenderReportResponse | undefined;
}) {
  const t = useT();

  if (isError) {
    return (
      <div role="alert" className="space-y-2" data-testid="report-preview-error">
        <EngineErrorAlert error={error} />
      </div>
    );
  }

  if (!requested) {
    return (
      <EmptyState
        icon={Eye}
        title={t.export.preview.emptyTitle}
        description={t.export.preview.emptyHint}
      />
    );
  }

  if (isFetching && !data) {
    return <PreviewSkeleton />;
  }

  if (!data) {
    return (
      <EmptyState
        icon={Eye}
        title={t.export.preview.emptyTitle}
        description={t.export.preview.emptyHint}
      />
    );
  }

  return <PreviewContent data={data} />;
}

function PreviewSkeleton() {
  return (
    <div className="space-y-2" data-testid="report-preview-loading">
      <Skeleton className="h-4 w-2/3" />
      <Skeleton className="h-24 w-full" />
      <Skeleton className="h-24 w-full" />
    </div>
  );
}

function PreviewContent({ data }: { data: RenderReportResponse }) {
  const t = useT();
  const isPdf = data.contentEncoding === "base64";
  const isCsv = data.format.toUpperCase() === "CSV";

  return (
    <div className="space-y-4" data-testid="report-preview-content">
      <dl className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground">
        <MetaItem label={t.export.preview.metaFormat} value={data.format} />
        <MetaItem label={t.export.preview.metaVariant} value={data.variant} />
        <MetaItem label={t.export.preview.metaSize} value={`${data.bytes} ${t.export.bytes}`} />
        <MetaItem label={t.export.preview.metaType} value={data.contentType} />
      </dl>

      <section aria-label={t.export.preview.structuredTitle} className="space-y-2">
        <h4 className="text-sm font-semibold">{t.export.preview.structuredTitle}</h4>
        {data.sections.length === 0 ? (
          <p className="text-sm text-muted-foreground">{t.export.preview.sectionEmpty}</p>
        ) : (
          data.sections.map((section) => <SectionView key={section.id} section={section} />)
        )}
      </section>

      {isPdf ? (
        <PdfNotice bytes={data.bytes} />
      ) : isCsv ? (
        <CsvView content={data.content} />
      ) : (
        <JsonView content={data.content} />
      )}
    </div>
  );
}

function MetaItem({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="inline">{label}: </dt>
      <dd className="inline font-mono text-foreground">{value}</dd>
    </div>
  );
}

function SectionView({ section }: { section: ReportPreviewSection }) {
  return (
    <div className="rounded-md border border-border p-3" data-testid="report-preview-section">
      <h5 className="mb-2 text-sm font-medium">{section.title}</h5>
      {section.rows.length > 0 ? (
        <dl className="grid grid-cols-[minmax(8rem,auto)_1fr] gap-x-4 gap-y-0.5 text-sm">
          {section.rows.map((row, i) => (
            <Fragment key={i}>
              <dt className="text-muted-foreground">{row.label}</dt>
              <dd className="break-words font-medium">
                {row.unit ? `${row.value} ${row.unit}` : row.value}
              </dd>
            </Fragment>
          ))}
        </dl>
      ) : null}
      {section.text ? (
        <pre className="mt-2 overflow-x-auto whitespace-pre-wrap rounded bg-muted px-2 py-1 font-mono text-xs">
          {section.text}
        </pre>
      ) : null}
    </div>
  );
}

function JsonView({ content }: { content: string }) {
  const t = useT();
  return (
    <section className="space-y-1">
      <h4 className="text-sm font-semibold">{t.export.preview.rawJsonTitle}</h4>
      <pre
        data-testid="report-preview-json"
        className="max-h-96 overflow-auto rounded bg-muted px-3 py-2 font-mono text-xs"
      >
        {content}
      </pre>
    </section>
  );
}

function CsvView({ content }: { content: string }) {
  const t = useT();
  const [asText, setAsText] = useState(false);
  const rows = useMemo(() => parseDelimited(content, ";"), [content]);
  const header = rows[0] ?? [];
  const body = rows.slice(1);

  return (
    <section className="space-y-1">
      <div className="flex items-center justify-between gap-2">
        <h4 className="text-sm font-semibold">{t.export.preview.rawCsvTitle}</h4>
        <Button type="button" size="sm" variant="outline" onClick={() => setAsText((v) => !v)}>
          {asText ? t.export.preview.csvAsTable : t.export.preview.csvAsText}
        </Button>
      </div>
      {asText ? (
        <pre
          data-testid="report-preview-csv-text"
          className="max-h-96 overflow-auto rounded bg-muted px-3 py-2 font-mono text-xs"
        >
          {content}
        </pre>
      ) : (
        <div className="max-h-96 overflow-auto rounded border border-border">
          <table
            data-testid="report-preview-csv-table"
            className="w-full border-collapse text-left text-xs"
          >
            <thead className="sticky top-0 bg-muted">
              <tr>
                {header.map((cell, i) => (
                  <th key={i} className="border-b border-border px-2 py-1 font-medium">
                    {cell}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {body.map((r, ri) => (
                <tr key={ri} className="even:bg-muted/40">
                  {r.map((cell, ci) => (
                    <td key={ci} className="border-b border-border/50 px-2 py-1 align-top">
                      {cell}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}

function PdfNotice({ bytes }: { bytes: number }) {
  const t = useT();
  return (
    <section className="space-y-1">
      <h4 className="text-sm font-semibold">{t.export.preview.pdfNoticeTitle}</h4>
      <div
        role="note"
        data-testid="report-preview-pdf-notice"
        className="flex items-start gap-2 rounded-md border border-border bg-muted/40 px-3 py-2 text-sm text-muted-foreground"
      >
        <FileText className="mt-0.5 size-4 shrink-0" aria-hidden />
        <p>
          {t.export.preview.pdfNotice} ({bytes} {t.export.bytes})
        </p>
      </div>
    </section>
  );
}
