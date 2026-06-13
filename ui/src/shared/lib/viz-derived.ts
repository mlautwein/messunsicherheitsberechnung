/**
 * ANZEIGE-DERIVATE (docs/17 §10.10) — eng begrenzte Ausnahme.
 *
 * Werte aus diesem Modul sind reine Anzeige-Näherungen für Analyseansichten
 * (z. B. Scenario Comparison). Sie sind NIE berichts-, trace- oder
 * audit-relevant und dürfen nicht in Export/Trace/Bericht zurückfließen.
 * Fachliche Größen kommen ausschließlich aus der Engine.
 */

/** Einfache Anzeige-Differenz B − A zweier Engine-Werte (kein Fachergebnis). */
export function displayDelta(a: number | null | undefined, b: number | null | undefined): number | null {
  if (a == null || b == null || !Number.isFinite(a) || !Number.isFinite(b)) return null;
  return b - a;
}
