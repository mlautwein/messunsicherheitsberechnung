/**
 * Zentrale Query-Key-Fabrik (docs/15, Abschnitt 4.3/4.4).
 * Rechen-Keys sind INHALTSADRESSIERT (projectHash) — eine Projektaenderung
 * erzeugt einen neuen Key statt einer manuellen Invalidierung.
 */
export const queryKeys = {
  health: ["health"] as const,
  version: ["version"] as const,
  describeProfile: (profileId: string) => ["describe-profile", profileId] as const,
  calculate: (projectHash: string) => ["calculate", projectHash] as const,
  explain: (projectHash: string, formulaIds: string[] | null) =>
    ["explain", projectHash, formulaIds] as const,
  validate: (projectHash: string, referenceDir: string | null) =>
    ["validate", projectHash, referenceDir] as const,
  render: (projectHash: string, format: string, variant: string) =>
    ["render", projectHash, format, variant] as const,
} as const;
