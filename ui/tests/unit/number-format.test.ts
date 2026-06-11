import { describe, expect, it } from "vitest";
import { parseDecimalInput, formatNumber } from "@/shared/lib/number-format";

describe("number-format", () => {
  it("normalisiert Dezimalkomma auf invarianten number-Wert", () => {
    expect(parseDecimalInput("1,5")).toBe(1.5);
    expect(parseDecimalInput("10")).toBe(10);
    expect(parseDecimalInput(" -0,05 ")).toBe(-0.05);
  });

  it("lehnt nicht-numerische Eingaben ab", () => {
    expect(parseDecimalInput("abc")).toBeNull();
    expect(parseDecimalInput("")).toBeNull();
    expect(parseDecimalInput("1,2,3")).toBeNull();
  });

  it("formatiert nur fuer die Anzeige (de-DE nutzt Komma)", () => {
    expect(formatNumber(1.5, "de-DE")).toBe("1,5");
    expect(formatNumber(1.5, "en-US")).toBe("1.5");
  });
});
