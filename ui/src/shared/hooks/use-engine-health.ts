/**
 * Liveness-Status der Engine (TanStack Query).
 * Kurzer staleTime + Polling, Retry fuer das Sidecar-Aufwaermfenster.
 */
import { useQuery } from "@tanstack/react-query";
import { getHealth, queryKeys } from "@/api";

export function useEngineHealth() {
  return useQuery({
    queryKey: queryKeys.health,
    queryFn: ({ signal }) => getHealth({ signal }),
    refetchInterval: 5_000,
    staleTime: 2_000,
    // Retry kommt aus dem QueryClient-Default (transiente Transportfehler).
  });
}
