import { describe, it, expect, beforeEach } from "vitest";
import { render, screen, act } from "@testing-library/react";
import { de } from "@/shared/i18n/messages.de";
import { en } from "@/shared/i18n/messages.en";
import { getMessages, tokenLabel, useT } from "@/shared/i18n";
import { useSettingsStore } from "@/stores/settings-store";

/** Rekursiver Struktur-Vergleich: gleiche Schlüssel, gleiche Werttypen. */
function collectShape(value: unknown, prefix = ""): string[] {
  if (typeof value === "function") return [`${prefix}:fn`];
  if (typeof value !== "object" || value === null) return [`${prefix}:${typeof value}`];
  return Object.entries(value as Record<string, unknown>).flatMap(([key, child]) =>
    collectShape(child, prefix ? `${prefix}.${key}` : key),
  );
}

function Probe() {
  const t = useT();
  return <span>{t.nav.praezision}</span>;
}

describe("i18n", () => {
  beforeEach(() => {
    useSettingsStore.setState({ language: "de" });
  });

  it("DE und EN haben exakt dieselbe Schlüsselstruktur (Paritäts-Gate)", () => {
    // Dynamische Lookup-Records (errors/warnings/tokens/fields) dürfen
    // unterschiedliche Schlüssel haben — alles andere muss identisch sein.
    const dynamic = /^(errors\.recommendations|warnings\.recommendations|tokens|fields)\./;
    const deShape = collectShape(de).filter((k) => !dynamic.test(k));
    const enShape = collectShape(en).filter((k) => !dynamic.test(k));
    expect(enShape.sort()).toEqual(deShape.sort());
  });

  it("fällt für unbekannte Sprachen auf Deutsch zurück", () => {
    expect(getMessages("fr")).toBe(de);
    expect(getMessages(undefined)).toBe(de);
    expect(getMessages("en")).toBe(en);
  });

  it("deutsche Texte verwenden echte Umlaute statt Transliterationen", () => {
    const all = JSON.stringify(de);
    for (const bad of ["Praezision", "ausfuehren", "geoeffnet", "ueber ", "fuer "]) {
      expect(all).not.toContain(bad);
    }
    expect(de.nav.praezision).toBe("Präzision");
  });

  it("schaltet live zwischen Deutsch und Englisch um", () => {
    render(<Probe />);
    expect(screen.getByText("Präzision")).toBeInTheDocument();
    act(() => useSettingsStore.setState({ language: "en" }));
    expect(screen.getByText("Precision")).toBeInTheDocument();
  });

  it("lokalisiert Vertrags-Tokens nur als Anzeige-Label und lässt Unbekanntes verbatim", () => {
    expect(tokenLabel(de, "Passed")).toBe("Bestanden");
    expect(tokenLabel(en, "Passed")).toBe("Passed");
    expect(tokenLabel(de, "SomeNewEngineToken")).toBe("SomeNewEngineToken");
  });
});
