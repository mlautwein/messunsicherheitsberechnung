import { useEngineConnection, type ConnectionState } from "@/shared/hooks/use-engine-connection";
import { strings } from "@/shared/i18n/strings";
import { cn } from "@/shared/lib/utils";

/**
 * Liveness-Indikator der Engine: connected / connecting / disconnected.
 * Zeigt nur den Verbindungszustand — keine Fachdaten, keine Berechnung.
 */
const META: Record<ConnectionState, { label: string; dot: string }> = {
  connected: { label: strings.shell.engineConnected, dot: "bg-success" },
  connecting: { label: strings.shell.engineConnecting, dot: "bg-warning" },
  disconnected: { label: strings.shell.engineDisconnected, dot: "bg-danger" },
};

export function EngineStatusBadge() {
  const state = useEngineConnection();
  const meta = META[state];
  return (
    <span className="inline-flex items-center gap-2 text-xs text-muted-foreground" aria-live="polite">
      <span className={cn("size-2 rounded-full", meta.dot)} aria-hidden />
      {meta.label}
    </span>
  );
}
