/**
 * Zentrale Query-Key-Fabrik (docs/15, Abschnitt 4.3/4.4).
 * Rechen-Keys sind INHALTSADRESSIERT (projectHash) — eine Projektaenderung
 * erzeugt einen neuen Key statt einer manuellen Invalidierung.
 */
export const queryKeys = {
  health: ["health"] as const,
  version: ["version"] as const,
  calculate: (projectHash: string) => ["calculate", projectHash] as const,
  explain: (projectHash: string, formulaIds: string[] | null) =>
    ["explain", projectHash, formulaIds] as const,
  validate: (projectHash: string, referenceDir: string | null) =>
    ["validate", projectHash, referenceDir] as const,
} as const;
