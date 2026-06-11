import { useQuery } from "@tanstack/react-query";
import { TriangleAlert } from "lucide-react";
import { getVersion, queryKeys } from "@/api";
import { EngineStatusBadge } from "@/components/EngineStatusBadge";
import { useUiStore } from "@/stores/ui-store";
import { cn } from "@/shared/lib/utils";

/**
 * Fusszeile: Engine-Health, Vertrags-/Engine-Version, Warnungs-Hub-Schalter.
 * Liest nur Status, keine Fachdaten.
 */
export function StatusBar() {
  const warningHubOpen = useUiStore((s) => s.warningHubOpen);
  const setWarningHubOpen = useUiStore((s) => s.setWarningHubOpen);

  const version = useQuery({
    queryKey: queryKeys.version,
    queryFn: ({ signal }) => getVersion({ signal }),
    staleTime: Infinity,
    retry: 1,
  });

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
      </button>
    </div>
  );
}
