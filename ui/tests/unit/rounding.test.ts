import { describe, it, expect } from "vitest";
import {
  parseRoundingDescriptor,
  clampDecimals,
  absoluteDecimals,
  relativeDecimals,
  formatRounded,
  formatMeasurement,
  type RoundingPreferences,
  type MeasurementSource,
  MIN_ROUNDING_DECIMALS,
  MAX_ROUNDING_DECIMALS,
} from "@/shared/lib/rounding";

const auto: RoundingPreferences = { mode: "auto", decimals: 4 };
const manual = (decimals: number): RoundingPreferences => ({ mode: "manual", decimals });

// Echter Engine-Deskriptor aus samples/engine-api/calculate.response.json.
const ENGINE_DESCRIPTOR =
  "standardUncertaintyDigits=4; relativePercentDigits=2; resultDecimalPlaces=4; midpoint=AwayFromZero";

describe("parseRoundingDescriptor", () => {
  it("parst den vollständigen Engine-Deskriptor", () => {
    expect(parseRoundingDescriptor(ENGINE_DESCRIPTOR)).toEqual({
      standardUncertaintyDigits: 4,
      relativePercentDigits: 2,
      resultDecimalPlaces: 4,
      midpoint: "AwayFromZero",
    });
  });

  it("ist robust gegen null/leer/unbekannte Felder", () => {
    expect(parseRoundingDescriptor(null).resultDecimalPlaces).toBeNull();
    expect(parseRoundingDescriptor("").relativePercentDigits).toBeNull();
    expect(parseRoundingDescriptor("foo=1; resultDecimalPlaces=3").resultDecimalPlaces).toBe(3);
    expect(parseRoundingDescriptor("resultDecimalPlaces=-2").resultDecimalPlaces).toBeNull();
  });
});

describe("clampDecimals (Grenzfälle)", () => {
  it("hält den erlaubten Bereich ein und rundet", () => {
    expect(clampDecimals(-3)).toBe(MIN_ROUNDING_DECIMALS);
    expect(clampDecimals(99)).toBe(MAX_ROUNDING_DECIMALS);
    expect(clampDecimals(2.6)).toBe(3);
    expect(clampDecimals(Number.NaN)).toBe(4);
  });
});

describe("absoluteDecimals / relativeDecimals", () => {
  const descriptor = parseRoundingDescriptor(ENGINE_DESCRIPTOR);

  it("Automatik nutzt den Deskriptor", () => {
    expect(absoluteDecimals(descriptor, auto)).toBe(4);
    expect(relativeDecimals(descriptor, auto)).toBe(2);
  });

  it("Automatik nutzt Fallbacks ohne Deskriptor", () => {
    const empty = parseRoundingDescriptor(null);
    expect(absoluteDecimals(empty, auto)).toBe(4);
    expect(relativeDecimals(empty, auto)).toBe(2);
  });

  it("Manuell überschreibt beide Kanäle mit der eingestellten Stellenzahl", () => {
    expect(absoluteDecimals(descriptor, manual(1))).toBe(1);
    expect(relativeDecimals(descriptor, manual(1))).toBe(1);
    expect(absoluteDecimals(descriptor, manual(99))).toBe(MAX_ROUNDING_DECIMALS);
  });
});

describe("formatRounded", () => {
  it("pad erzwingt nachlaufende Nullen (GUM-Stellenangleichung)", () => {
    expect(formatRounded(10.15, 4, "de-DE", { pad: true })).toBe("10,1500");
    expect(formatRounded(0.5385, 4, "de-DE", { pad: true })).toBe("0,5385");
  });

  it("ohne pad ist die Stellenzahl nur Obergrenze", () => {
    expect(formatRounded(62.5, 2, "de-DE")).toBe("62,5");
    expect(formatRounded(0.04584, 6, "de-DE")).toBe("0,04584");
  });

  it("lokalisiert (en-US vs de-DE)", () => {
    expect(formatRounded(10.15, 4, "en-US", { pad: true })).toBe("10.1500");
  });
});

describe("formatMeasurement (GUM-Darstellung)", () => {
  const src: MeasurementSource = {
    reportedValue: 10.15,
    combinedStandardUncertainty: 0.26931,
    expandedUncertainty: 0.53861,
    reportedStandardUncertainty: 0.2693,
    reportedExpandedUncertainty: 0.5385,
    relativeUncertaintyPercent: 5.31,
    coverageFactor: 2,
    rounding: ENGINE_DESCRIPTOR,
  };

  it("Automatik zeigt die GUM-gerundeten reported*-Werte, Stellen angeglichen", () => {
    const d = formatMeasurement(src, auto, "de-DE");
    expect(d.value).toBe("10,1500");
    expect(d.expandedUncertainty).toBe("0,5385"); // reported*, nicht 0,53861
    expect(d.combinedStandardUncertainty).toBe("0,2693");
    expect(d.relativeUncertaintyPercent).toBe("5,31");
    expect(d.coverageFactor).toBe("2");
  });

  it("Manuell wendet die Stellenzahl auf die Rohwerte an", () => {
    const d = formatMeasurement(src, manual(2), "de-DE");
    expect(d.value).toBe("10,15");
    expect(d.expandedUncertainty).toBe("0,54"); // Rohwert 0,53861 → 2 Stellen
    expect(d.combinedStandardUncertainty).toBe("0,27");
    expect(d.relativeUncertaintyPercent).toBe("5,31");
  });

  it("fällt ohne reported*-Werte robust auf die Rohwerte zurück", () => {
    const partial = {
      reportedValue: 10.15,
      combinedStandardUncertainty: 0.2693,
      expandedUncertainty: 0.5385,
      relativeUncertaintyPercent: 5.31,
      coverageFactor: 2,
    } as unknown as MeasurementSource;
    const d = formatMeasurement(partial, auto, "de-DE");
    expect(d.expandedUncertainty).toBe("0,5385");
    expect(d.combinedStandardUncertainty).toBe("0,2693");
  });

  it("relative Unsicherheit null bleibt null", () => {
    const d = formatMeasurement({ ...src, relativeUncertaintyPercent: null }, auto, "de-DE");
    expect(d.relativeUncertaintyPercent).toBeNull();
  });
});
