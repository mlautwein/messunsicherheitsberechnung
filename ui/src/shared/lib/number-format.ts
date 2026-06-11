/**
 * Zahlenformatierung — AUSSCHLIESSLICH fuer die Anzeige.
 *
 * Regel (docs/15, Abschnitt 5.3 / 8.2): Die UI rechnet nicht und veraendert
 * keine audit-relevanten Werte. Sie darf strukturierte Engine-Zahlen fuer die
 * ANZEIGE lokalisieren; an die Engine geht immer der kanonische, invariante
 * Wert (Dezimalpunkt). Trace-/Explain-STRINGS werden hingegen nie durch diese
 * Helfer geschickt — sie werden verbatim gerendert.
 */

/** Lokalisierte Anzeige eines numerischen Engine-Werts (nur Darstellung). */
export function formatNumber(
  value: number,
  locale: string,
  options?: Intl.NumberFormatOptions,
): string {
  return new Intl.NumberFormat(locale, options).format(value);
}

/**
 * Nutzereingabe (evtl. mit Dezimalkomma) in einen invarianten number wandeln.
 * Gibt null zurueck, wenn die Eingabe nicht numerisch ist. Es wird NICHT
 * gerundet und nichts berechnet — nur das Trennzeichen normalisiert.
 */
export function parseDecimalInput(input: string): number | null {
  const trimmed = input.trim();
  if (trimmed === "") return null;
  const normalized = trimmed.replace(/\s+/g, "").replace(",", ".");
  if (!/^[+-]?(\d+(\.\d+)?|\.\d+)$/.test(normalized)) return null;
  const n = Number(normalized);
  return Number.isFinite(n) ? n : null;
}
