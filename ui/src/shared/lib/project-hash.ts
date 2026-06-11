/**
 * Inhaltsadressierter Cache-Schluessel fuer Berechnungs-Queries.
 *
 * Die Engine ist deterministisch: gleiche Projekteingabe -> gleiches Ergebnis.
 * Deshalb wird der Query-Key aus einem stabilen Hash des kanonisierten Projekts
 * gebildet (docs/15, Abschnitt 4.3). Das ist KEINE fachliche Berechnung — nur
 * Kanonisierung (berechnetes `width` entfernen, Schluessel sortieren) und ein
 * trivialer String-Hash fuer Cache-Zwecke.
 */
import type { UncertaintyProject } from "@/schemas";

/** Schluessel rekursiv sortieren und das berechnete, nur-lesbare `width` entfernen. */
function canonicalize(value: unknown): unknown {
  if (Array.isArray(value)) {
    return value.map(canonicalize);
  }
  if (value !== null && typeof value === "object") {
    const out: Record<string, unknown> = {};
    for (const key of Object.keys(value as Record<string, unknown>).sort()) {
      if (key === "width") continue; // berechnetes Feld, nicht teil der Identitaet
      out[key] = canonicalize((value as Record<string, unknown>)[key]);
    }
    return out;
  }
  return value;
}

/** djb2 — kein kryptografischer, nur ein Cache-Hash. */
function djb2(input: string): string {
  let hash = 5381;
  for (let i = 0; i < input.length; i += 1) {
    hash = (hash * 33) ^ input.charCodeAt(i);
  }
  return (hash >>> 0).toString(36);
}

export function projectHash(project: UncertaintyProject): string {
  return djb2(JSON.stringify(canonicalize(project)));
}
