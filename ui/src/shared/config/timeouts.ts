import type { EngineMethod } from "@/api/engine-client";

/**
 * Abgestufte Timeouts je Aufruf (docs/15, Abschnitt 3.4), in Millisekunden.
 * Pro Aufruf via AbortController durchgesetzt.
 */
export const ENGINE_TIMEOUTS: Record<EngineMethod, number> = {
  health: 2_000,
  version: 2_000,
  "describe-profile": 5_000,
  calculate: 10_000,
  // Kurve fuehrt die Top-down-Berechnung ueber viele Stuetzstellen aus -> mehr Zeit.
  "evaluate-curve": 30_000,
  // GUF (lineare Fortpflanzung) ist guenstig — wie calculate.
  "evaluate-gum": 10_000,
  // Monte Carlo (feste Stichprobenzahl, serverseitig) braucht mehr Zeit.
  "run-montecarlo": 60_000,
  explain: 10_000,
  validate: 30_000,
  load: 10_000,
  save: 10_000,
  "export-report": 30_000,
  "render-report": 30_000,
};
