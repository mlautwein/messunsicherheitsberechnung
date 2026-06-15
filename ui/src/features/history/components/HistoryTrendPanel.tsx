import { Suspense } from "react";
import { History, Trash2 } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { EmptyState } from "@/components/EmptyState";
import { LazyHistoryTrendChart } from "@/components/charts/lazy";
import { useProjectStore } from "@/stores/project-store";
import { useSettingsStore } from "@/stores/settings-store";
import { useDescribeProfile } from "@/shared/hooks/use-describe-profile";
import {
  historyProjectKey,
  useHistoryStore,
  type CalculationHistoryEntry,
} from "@/stores/history-store";
import { formatNumber } from "@/shared/lib/number-format";
import { formatRounded, plainDecimals } from "@/shared/lib/rounding";
import { useRoundingPreferences } from "@/shared/hooks/use-rounding-preferences";
import { useT, type Messages } from "@/shared/i18n";

const EMPTY: CalculationHistoryEntry[] = [];

/**
 * Trendpanel der lokalen Berechnungshistorie auf der Berechnungsseite.
 * Zeigt die letzten Berechnungen als Tabelle und Mini-Trend an, projektbezogen,
 * loeschbar. Reine Anzeige lokaler Engine-Werte — kein Audit, kein Bericht.
 */
export function HistoryTrendPanel() {
  const t = useT();
  const project = useProjectStore((s) => s.project);
  const locale = useSettingsStore((s) => s.locale);
  // Profil-Metadaten (inkl. Version) vorwaermen, damit neue Eintraege die
  // Profil-Version best effort fuehren koennen. Rein lesend, gecached.
  useDescribeProfile();
  const key = historyProjectKey(project);
  const entries = useHistoryStore((s) => s.byProject[key] ?? EMPTY);
  const removeEntry = useHistoryStore((s) => s.removeEntry);
  const clearProject = useHistoryStore((s) => s.clearProject);

  if (!project) return null;

  return (
    <Card data-testid="history-trend-panel">
      <CardHeader>
        <div className="flex items-start justify-between gap-2">
          <div>
            <CardTitle className="text-sm">{t.history.trendTitle}</CardTitle>
            <p className="mt-1 text-xs text-muted-foreground">{t.history.trendSubtitle}</p>
          </div>
          {entries.length > 0 ? (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => clearProject(key)}
              className="shrink-0"
            >
              <Trash2 className="size-4" />
              {t.history.clear}
            </Button>
          ) : null}
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        <p className="rounded-md border border-border bg-muted/40 px-3 py-2 text-xs text-muted-foreground">
          {t.history.notice}
        </p>

        {entries.length === 0 ? (
          <EmptyState
            icon={History}
            title={t.history.emptyTitle}
            description={t.history.emptyHint}
          />
        ) : (
          <>
            <Suspense
              fallback={<div className="animate-pulse rounded-md bg-muted/50" style={{ height: 200 }} aria-hidden />}
            >
              <LazyHistoryTrendChart entries={entries} locale={locale} />
            </Suspense>

            <HistoryTable
              entries={entries}
              locale={locale}
              t={t}
              onRemove={(id) => removeEntry(key, id)}
            />
          </>
        )}
      </CardContent>
    </Card>
  );
}

function HistoryTable({
  entries,
  locale,
  t,
  onRemove,
}: {
  entries: CalculationHistoryEntry[];
  locale: string;
  t: Messages;
  onRemove: (id: string) => void;
}) {
  // Lokale Historie führt keinen Engine-Deskriptor → einheitliche Stellen aus
  // den Einstellungen (Fallback in Automatik, feste Stellen in Manuell).
  const dec = plainDecimals(useRoundingPreferences());
  return (
    <div className="w-full overflow-x-auto">
      <table className="w-full text-xs">
        <caption className="sr-only">{t.history.trendTitle}</caption>
        <thead>
          <tr className="text-left text-muted-foreground">
            <th className="py-1 pr-2 font-medium">{t.history.colTime}</th>
            <th className="py-1 pr-2 font-medium">{t.history.colMeasured}</th>
            <th className="py-1 pr-2 font-medium">{t.history.colCombined}</th>
            <th className="py-1 pr-2 font-medium">{t.history.colExpanded}</th>
            <th className="py-1 pr-2 font-medium">{t.history.colRelative}</th>
            <th className="py-1 pr-2 font-medium">{t.history.colCoverage}</th>
            <th className="py-1 pr-2 font-medium">{t.history.colWarnings}</th>
            <th className="py-1 pr-2 font-medium">{t.history.colProfileVersion}</th>
            <th className="py-1 font-medium">
              <span className="sr-only">{t.history.colActions}</span>
            </th>
          </tr>
        </thead>
        <tbody>
          {entries.map((entry) => (
            <tr key={entry.id} className="border-t border-border/60 align-top">
              <th scope="row" className="py-1 pr-2 text-left font-normal">
                <span className="block tabular-nums">{formatTimestamp(entry.timestamp, locale)}</span>
                <span className="mt-0.5 flex flex-wrap gap-1">
                  {entry.methodKind ? (
                    <Badge variant="secondary" className="px-1 py-0 text-[0.65rem]">
                      {t.methodKind.values[entry.methodKind as keyof typeof t.methodKind.values] ?? entry.methodKind}
                    </Badge>
                  ) : null}
                  {entry.dataProvenance === "synthetic" ? (
                    <Badge variant="info" className="px-1 py-0 text-[0.65rem]">
                      {t.shell.statusBar.sourceDemo}
                    </Badge>
                  ) : null}
                </span>
              </th>
              <td className="py-1 pr-2 text-right font-mono tabular-nums">
                {formatRounded(entry.measuredValue, dec.absolute, locale)}
              </td>
              <td className="py-1 pr-2 text-right font-mono tabular-nums">
                {formatRounded(entry.combinedStandardUncertainty, dec.absolute, locale)}
              </td>
              <td className="py-1 pr-2 text-right font-mono tabular-nums">
                {formatRounded(entry.expandedUncertainty, dec.absolute, locale)}
              </td>
              <td className="py-1 pr-2 text-right font-mono tabular-nums">
                {entry.relativeUncertaintyPercent === null
                  ? t.common.dash
                  : `${formatRounded(entry.relativeUncertaintyPercent, dec.relative, locale)} %`}
              </td>
              <td className="py-1 pr-2 text-right font-mono tabular-nums">
                {formatNumber(entry.coverageFactor, locale, { maximumFractionDigits: 2 })}
              </td>
              <td className="py-1 pr-2 text-right font-mono tabular-nums">{entry.warningCount}</td>
              <td className="py-1 pr-2 font-mono tabular-nums">
                {entry.profileVersion ?? t.common.dash}
              </td>
              <td className="py-1 text-right">
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => onRemove(entry.id)}
                  aria-label={t.history.removeEntry}
                >
                  <Trash2 className="size-4" />
                </Button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function formatTimestamp(value: string, locale: string): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return new Intl.DateTimeFormat(locale, { dateStyle: "short", timeStyle: "short" }).format(date);
}
