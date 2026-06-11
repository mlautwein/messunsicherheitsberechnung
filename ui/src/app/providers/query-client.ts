/**
 * TanStack-Query-Client mit den Default-Regeln aus docs/15 (Abschnitt 3.5/4.4).
 * Retry nur auf Transportebene; serverseitige Engine-Fehler (EngineError mit
 * Vertragscode) werden NICHT wiederholt.
 */
import { QueryClient } from "@tanstack/react-query";
import { EngineError } from "@/api";

function shouldRetry(failureCount: number, error: unknown): boolean {
  if (failureCount >= 2) return false;
  // Nur transiente Transportprobleme erneut versuchen (Sidecar-Aufwaermfenster).
  if (error instanceof EngineError) {
    return error.code === "engine.unreachable" || error.code === "engine.timeout";
  }
  return false;
}

export function createQueryClient(): QueryClient {
  return new QueryClient({
    defaultOptions: {
      queries: {
        // Rechen-Queries sind inhaltsadressiert und deterministisch → nie stale.
        staleTime: Infinity,
        gcTime: 5 * 60_000,
        retry: shouldRetry,
        refetchOnWindowFocus: false,
      },
      mutations: {
        retry: false,
      },
    },
  });
}
