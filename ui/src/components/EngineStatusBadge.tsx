import { useEngineConnection, type ConnectionState } from "@/shared/hooks/use-engine-connection";
import { StatusDot } from "@/components/StatusBadge";
import { connectionStatusKind } from "@/design-system/tokens";
import { useT } from "@/shared/i18n";

/**
 * Liveness-Indikator der Engine: connected / connecting / disconnected.
 * Zeigt nur den Verbindungszustand — keine Fachdaten, keine Berechnung.
 */
export function EngineStatusBadge() {
  const t = useT();
  const state = useEngineConnection();
  const label: Record<ConnectionState, string> = {
    connected: t.shell.engineConnected,
    connecting: t.shell.engineConnecting,
    disconnected: t.shell.engineDisconnected,
  };
  return (
    <StatusDot
      status={connectionStatusKind(state)}
      label={label[state]}
      className="text-xs text-muted-foreground"
      aria-live="polite"
    />
  );
}
