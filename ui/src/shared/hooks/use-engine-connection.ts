/**
 * Leitet aus dem Health-Query genau drei Verbindungszustaende ab:
 * connected / connecting / disconnected. Einzige Quelle fuer StatusBar,
 * EngineStatusBadge und Dashboard.
 */
import { useEngineHealth } from "./use-engine-health";

export type ConnectionState = "connected" | "connecting" | "disconnected";

export function useEngineConnection(): ConnectionState {
  const { data, isError, isLoading, fetchStatus } = useEngineHealth();
  if (data?.status === "ok") return "connected";
  if (isError) return "disconnected";
  if (isLoading || fetchStatus === "fetching") return "connecting";
  return "disconnected";
}
