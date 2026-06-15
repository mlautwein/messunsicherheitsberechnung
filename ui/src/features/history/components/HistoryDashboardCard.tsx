import { History } from "lucide-react";
import { Link } from "react-router-dom";
import { ChartCard } from "@/components/charts/ChartCard";
import { Button } from "@/components/ui/button";
import { routes } from "@/app/routes";
import { useProjectStore } from "@/stores/project-store";
import { useSettingsStore } from "@/stores/settings-store";
import {
  historyProjectKey,
  useHistoryStore,
  type CalculationHistoryEntry,
} from "@/stores/history-store";
import { formatRounded, plainDecimals } from "@/shared/lib/rounding";
import { useRoundingPreferences } from "@/shared/hooks/use-rounding-preferences";
import { useT } from "@/shared/i18n";

const EMPTY: CalculationHistoryEntry[] = [];

/**
 * Dashboard-Karte „Verlauf": kompakte Zusammenfassung der lokalen
 * Berechnungshistorie des aktiven Projekts mit Link zum vollen Trendpanel.
 * Reine Anzeige lokaler Engine-Werte — kein Audit, kein Bericht.
 */
export function HistoryDashboardCard() {
  const t = useT();
  const project = useProjectStore((s) => s.project);
  const locale = useSettingsStore((s) => s.locale);
  const key = historyProjectKey(project);
  const entries = useHistoryStore((s) => s.byProject[key] ?? EMPTY);
  const dec = plainDecimals(useRoundingPreferences());

  if (!project) return null;

  const latest = entries[0];

  return (
    <ChartCard title={t.history.dashboardTitle} subtitle={t.history.dashboardSubtitle}>
      {entries.length === 0 ? (
        <div className="space-y-2">
          <p className="text-sm text-muted-foreground">{t.history.emptyHint}</p>
        </div>
      ) : (
        <div className="space-y-3" data-testid="dashboard-history">
          <p className="text-xs text-muted-foreground">{t.history.entryCount(entries.length)}</p>
          {latest ? (
            <dl className="grid grid-cols-2 gap-2 text-sm">
              <div>
                <dt className="text-xs text-muted-foreground">{t.history.latest}</dt>
                <dd className="tabular-nums">{formatTimestamp(latest.timestamp, locale)}</dd>
              </div>
              <div>
                <dt className="text-xs text-muted-foreground">{t.history.colExpanded}</dt>
                <dd className="font-mono tabular-nums">
                  {formatRounded(latest.expandedUncertainty, dec.absolute, locale)}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-muted-foreground">{t.history.colRelative}</dt>
                <dd className="font-mono tabular-nums">
                  {latest.relativeUncertaintyPercent === null
                    ? t.common.dash
                    : `${formatRounded(latest.relativeUncertaintyPercent, dec.relative, locale)} %`}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-muted-foreground">{t.history.colWarnings}</dt>
                <dd className="font-mono tabular-nums">{latest.warningCount}</dd>
              </div>
            </dl>
          ) : null}
          <Button asChild variant="outline" size="sm">
            <Link to={routes.berechnung}>
              <History className="size-4" />
              {t.history.openTrend}
            </Link>
          </Button>
        </div>
      )}
    </ChartCard>
  );
}

function formatTimestamp(value: string, locale: string): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return new Intl.DateTimeFormat(locale, { dateStyle: "short", timeStyle: "short" }).format(date);
}
