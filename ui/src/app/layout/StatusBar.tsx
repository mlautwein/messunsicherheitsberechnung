import { TriangleAlert } from "lucide-react";
import { EngineStatusBadge } from "@/components/EngineStatusBadge";
import { useEngineVersion } from "@/shared/hooks/use-engine-version";
import { useUiStore } from "@/stores/ui-store";
import { useCalculationStore } from "@/stores/calculation-store";
import { cn } from "@/shared/lib/utils";

/**
 * Fusszeile: Engine-Health, Vertrags-/Engine-Version, Warnungs-Hub-Schalter.
 * Liest nur Status, keine Fachdaten.
 */
export function StatusBar() {
  const warningHubOpen = useUiStore((s) => s.warningHubOpen);
  const setWarningHubOpen = useUiStore((s) => s.setWarningHubOpen);
  const warningCount = useCalculationStore((s) => s.result?.warnings.length ?? 0);

  const version = useEngineVersion();

  return (
    <div className="flex h-8 items-center justify-between gap-4 border-t border-border bg-card px-4 text-xs text-muted-foreground">
      <div className="flex items-center gap-4">
        <EngineStatusBadge />
        {version.data ? (
          <span className="font-mono">
            schema {version.data.schemaVersion} · engine {version.data.engine.version}
          </span>
        ) : null}
      </div>

      <button
        type="button"
        onClick={() => setWarningHubOpen(!warningHubOpen)}
        aria-pressed={warningHubOpen}
        className={cn(
          "inline-flex items-center gap-1.5 rounded px-2 py-0.5 transition-colors hover:bg-accent",
          warningHubOpen && "bg-accent text-accent-foreground",
        )}
      >
        <TriangleAlert className="size-3.5" aria-hidden />
        Warnungen
        {warningCount > 0 ? (
          <span className="ml-1 rounded bg-warning px-1.5 font-medium text-warning-foreground">
            {warningCount}
          </span>
        ) : null}
      </button>
    </div>
  );
}
