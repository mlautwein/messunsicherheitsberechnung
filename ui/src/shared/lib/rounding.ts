/**
 * Zentraler RoundingService — die EINZIGE Quelle für Rundungs-/Darstellungs-
 * entscheidungen (docs/21). Reine ANZEIGE: es werden keine Rechenergebnisse
 * verändert, keine Formeln berührt und nichts an die Engine zurückgeschrieben.
 *
 * Fachliche Grundlage (GUM): Die Engine rundet bereits GUM-konform (Unsicherheit
 * zuerst, Messwert auf dieselbe Stelle) und liefert dafür die gerundeten
 * `reported*`-Werte plus einen strukturierten `rounding`-Deskriptor. Dieser
 * Service interpretiert den Deskriptor und stellt die Werte einheitlich dar; im
 * Automatikmodus werden die GUM-gerundeten `reported*`-Werte gezeigt, im
 * Manuellmodus eine feste Anzahl Nachkommastellen auf die Rohwerte angewendet.
 */

export type RoundingMode = "auto" | "manual";

export interface RoundingPreferences {
  mode: RoundingMode;
  /** Nachkommastellen im Manuellmodus. */
  decimals: number;
}

export const DEFAULT_ROUNDING_MODE: RoundingMode = "auto";
export const DEFAULT_ROUNDING_DECIMALS = 4;
export const MIN_ROUNDING_DECIMALS = 0;
export const MAX_ROUNDING_DECIMALS = 10;

/** Fallback-Stellen, wenn der Engine-Deskriptor keine Angabe enthält. */
const FALLBACK_ABSOLUTE_DECIMALS = 4;
const FALLBACK_RELATIVE_DECIMALS = 2;

export const DEFAULT_ROUNDING_PREFERENCES: RoundingPreferences = {
  mode: DEFAULT_ROUNDING_MODE,
  decimals: DEFAULT_ROUNDING_DECIMALS,
};

export interface RoundingDescriptor {
  /** Signifikante Stellen der Standardunsicherheit (informativ). */
  standardUncertaintyDigits: number | null;
  /** Nachkommastellen der relativen Unsicherheit (%). */
  relativePercentDigits: number | null;
  /** Nachkommastellen von Ergebnis und absoluten Unsicherheiten (GUM-Stelle). */
  resultDecimalPlaces: number | null;
  /** Rundungsmodus der Engine (z. B. AwayFromZero) — informativ. */
  midpoint: string | null;
}

const EMPTY_DESCRIPTOR: RoundingDescriptor = {
  standardUncertaintyDigits: null,
  relativePercentDigits: null,
  resultDecimalPlaces: null,
  midpoint: null,
};

function toNonNegativeInt(raw: string): number | null {
  const n = Number(raw);
  return Number.isInteger(n) && n >= 0 ? n : null;
}

/**
 * Parst den Engine-Deskriptor, z. B.
 * `"standardUncertaintyDigits=4; relativePercentDigits=2; resultDecimalPlaces=4; midpoint=AwayFromZero"`.
 * Unbekannte/fehlende Felder bleiben null (robuste, additive Auswertung).
 */
export function parseRoundingDescriptor(raw: string | null | undefined): RoundingDescriptor {
  if (!raw) return { ...EMPTY_DESCRIPTOR };
  const out: RoundingDescriptor = { ...EMPTY_DESCRIPTOR };
  for (const part of raw.split(";")) {
    const eq = part.indexOf("=");
    if (eq < 0) continue;
    const key = part.slice(0, eq).trim();
    const value = part.slice(eq + 1).trim();
    if (value === "") continue;
    switch (key) {
      case "standardUncertaintyDigits":
        out.standardUncertaintyDigits = toNonNegativeInt(value);
        break;
      case "relativePercentDigits":
        out.relativePercentDigits = toNonNegativeInt(value);
        break;
      case "resultDecimalPlaces":
        out.resultDecimalPlaces = toNonNegativeInt(value);
        break;
      case "midpoint":
        out.midpoint = value;
        break;
    }
  }
  return out;
}

/** Hält die Nachkommastellen im erlaubten Bereich. */
export function clampDecimals(decimals: number): number {
  if (!Number.isFinite(decimals)) return DEFAULT_ROUNDING_DECIMALS;
  return Math.min(MAX_ROUNDING_DECIMALS, Math.max(MIN_ROUNDING_DECIMALS, Math.round(decimals)));
}

/** Nachkommastellen für Ergebnis und absolute Unsicherheiten. */
export function absoluteDecimals(
  descriptor: RoundingDescriptor,
  prefs: RoundingPreferences,
): number {
  if (prefs.mode === "manual") return clampDecimals(prefs.decimals);
  return descriptor.resultDecimalPlaces ?? FALLBACK_ABSOLUTE_DECIMALS;
}

/** Nachkommastellen für relative Unsicherheiten und Budget-Varianzanteile (%). */
export function relativeDecimals(
  descriptor: RoundingDescriptor,
  prefs: RoundingPreferences,
): number {
  if (prefs.mode === "manual") return clampDecimals(prefs.decimals);
  return descriptor.relativePercentDigits ?? FALLBACK_RELATIVE_DECIMALS;
}

/**
 * Lokalisierte Anzeige eines Werts mit fester Stellenzahl.
 * `pad` erzwingt nachlaufende Nullen (GUM-Stellenangleichung von Messwert und
 * Unsicherheit); ohne `pad` ist die Stellenzahl nur eine Obergrenze.
 */
export function formatRounded(
  value: number,
  decimals: number,
  locale: string,
  options?: { pad?: boolean },
): string {
  const d = clampDecimals(decimals);
  const fractionOptions: Intl.NumberFormatOptions = options?.pad
    ? { minimumFractionDigits: d, maximumFractionDigits: d }
    : { maximumFractionDigits: d };
  return new Intl.NumberFormat(locale, fractionOptions).format(value);
}

/**
 * Stellen für deskriptorlose Werte (z. B. lokale Historie, die keinen
 * Engine-Rundungsdeskriptor mitführt). Automatik nutzt die Fallback-Stellen,
 * Manuell die eingestellte Stellenzahl.
 */
export function plainDecimals(prefs: RoundingPreferences): { absolute: number; relative: number } {
  const empty = parseRoundingDescriptor(null);
  return {
    absolute: absoluteDecimals(empty, prefs),
    relative: relativeDecimals(empty, prefs),
  };
}

export interface MeasurementSource {
  reportedValue: number;
  combinedStandardUncertainty: number;
  expandedUncertainty: number;
  reportedStandardUncertainty: number;
  reportedExpandedUncertainty: number;
  relativeUncertaintyPercent?: number | null;
  coverageFactor: number;
  rounding?: string | null;
}

export interface MeasurementDisplay {
  value: string;
  combinedStandardUncertainty: string;
  expandedUncertainty: string;
  relativeUncertaintyPercent: string | null;
  coverageFactor: string;
  absoluteDecimals: number;
  relativeDecimals: number;
}

function finiteOr(value: number | null | undefined, fallback: number): number {
  return typeof value === "number" && Number.isFinite(value) ? value : fallback;
}

/**
 * Einheitliche Darstellung eines Mess-/Unsicherheitsergebnisses.
 *
 * - Automatik: zeigt die GUM-gerundeten `reported*`-Werte (mit Stellen aus dem
 *   Deskriptor; fehlt ein `reported*`-Wert, wird auf den Rohwert zurückgefallen,
 *   damit ältere/Teil-Antworten robust bleiben).
 * - Manuell: wendet die eingestellte Stellenzahl auf die Rohwerte an.
 *
 * Absolute Kanäle (Messwert + Unsicherheiten) werden auf dieselbe Stelle
 * angeglichen (`pad`), relative Werte und der Erweiterungsfaktor nicht.
 */
export function formatMeasurement(
  src: MeasurementSource,
  prefs: RoundingPreferences,
  locale: string,
): MeasurementDisplay {
  const descriptor = parseRoundingDescriptor(src.rounding);
  const aDec = absoluteDecimals(descriptor, prefs);
  const rDec = relativeDecimals(descriptor, prefs);
  const auto = prefs.mode === "auto";

  const combinedSource = auto
    ? finiteOr(src.reportedStandardUncertainty, src.combinedStandardUncertainty)
    : src.combinedStandardUncertainty;
  const expandedSource = auto
    ? finiteOr(src.reportedExpandedUncertainty, src.expandedUncertainty)
    : src.expandedUncertainty;

  return {
    value: formatRounded(src.reportedValue, aDec, locale, { pad: true }),
    combinedStandardUncertainty: formatRounded(combinedSource, aDec, locale, { pad: true }),
    expandedUncertainty: formatRounded(expandedSource, aDec, locale, { pad: true }),
    relativeUncertaintyPercent:
      src.relativeUncertaintyPercent == null
        ? null
        : formatRounded(src.relativeUncertaintyPercent, rDec, locale),
    coverageFactor: new Intl.NumberFormat(locale, { maximumFractionDigits: 2 }).format(
      src.coverageFactor,
    ),
    absoluteDecimals: aDec,
    relativeDecimals: rDec,
  };
}
