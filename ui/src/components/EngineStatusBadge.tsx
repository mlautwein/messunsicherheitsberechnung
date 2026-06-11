import { useEngineHealth } from "@/shared/hooks/use-engine-health";
import { strings } from "@/shared/i18n/strings";
import { cn } from "@/shared/lib/utils";

/**
 * Liveness-Indikator der Engine. Zeigt nur den Verbindungszustand an —
 * keine Fachdaten, keine Berechnung.
 */
export function EngineStatusBadge() {
  const { data, isLoading, isError } = useEngineHealth();
  const online = !isError && data?.status === "ok";

  const label = isLoading
    ? strings.shell.engineChecking
    : online
      ? strings.shell.engineOnline
      : strings.shell.engineOffline;

  const dot = isLoading ? "bg-muted-foreground" : online ? "bg-success" : "bg-danger";

  return (
    <span className="inline-flex items-center gap-2 text-xs text-muted-foreground" aria-live="polite">
      <span className={cn("size-2 rounded-full", dot)} aria-hidden />
      {label}
    </span>
  );
}
