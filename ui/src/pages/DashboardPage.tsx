import { PageHeader } from "@/components/PageHeader";
import { MetricCard, type MetricTone } from "@/components/MetricCard";
import { RecentProjectsList } from "@/components/RecentProjectsList";
import { useEngineConnection, type ConnectionState } from "@/shared/hooks/use-engine-connection";
import { useProjectStore } from "@/stores/project-store";
import { useCalculationStore } from "@/stores/calculation-store";
import { useSettingsStore } from "@/stores/settings-store";
import { strings } from "@/shared/i18n/strings";

const CONNECTION: Record<ConnectionState, { label: string; tone: MetricTone }> = {
  connected: { label: strings.shell.engineConnected, tone: "success" },
  connecting: { label: strings.shell.engineConnecting, tone: "warning" },
  disconnected: { label: strings.shell.engineDisconnected, tone: "danger" },
};

export function DashboardPage() {
  const state = useEngineConnection();
  const project = useProjectStore((s) => s.project);
  const result = useCalculationStore((s) => s.result);
  const calculatedAt = useCalculationStore((s) => s.calculatedAt);
  const locale = useSettingsStore((s) => s.locale);

  const lastCalc = calculatedAt
    ? new Intl.DateTimeFormat(locale, { dateStyle: "short", timeStyle: "medium" }).format(
        new Date(calculatedAt),
      )
    : "—";

  return (
    <div>
      <PageHeader title="Dashboard" subtitle="Status auf einen Blick." />
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <MetricCard label="Engine-Status" value={CONNECTION[state].label} tone={CONNECTION[state].tone} />
        <MetricCard label="Geladenes Projekt" value={project?.name ?? "Keins"} />
        <MetricCard label="Letzte Berechnung" value={lastCalc} />
        <MetricCard
          label="Anzahl Warnungen"
          value={result ? String(result.warnings.length) : "—"}
          tone={result && result.warnings.length > 0 ? "warning" : "default"}
        />
      </div>
      <RecentProjectsList className="mt-4" />
    </div>
  );
}
