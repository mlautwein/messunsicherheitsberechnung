# Abschlussbericht: GUM-Vorphase 1.1

Datum: 2026-06-13

## Umfang

Umgesetzt wurde ausschließlich vorbereitende Infrastruktur für GUM Phase 2.0.
Es wurde keine GUM-Berechnung, keine GUF-Berechnung und keine
Monte-Carlo-Berechnung implementiert.

## Umsetzung

- Vertragsfelder ergänzt:
  - `methodKind` mit `TopDown`, `GumGuf`, `GumMonteCarlo`, `Hybrid`
  - `distribution`
  - `divisor`
  - `degreesOfFreedom`
- Domain-/API-Modelle erweitert:
  - Projekte tragen `MethodKind` additiv mit Default `TopDown`.
  - Ergebnisse tragen `MethodKind`; der aktuelle Rechenkern setzt weiterhin
    explizit `TopDown`.
  - Zusatzkomponenten tragen optionale GUM-Vorphase-Felder.
- Schemata erweitert:
  - Engine-API `common.schema.json`
  - Reference-/Validation-Schemata additiv fuer `methodKind`
  - keine neuen Pflichtfelder fuer bestehende Projektdaten
- TypeScript-Codegen aktualisiert:
  - `MethodKind`
  - `methodKind`
  - `divisor`
  - `degreesOfFreedom`
- UI:
  - Methoden-Badge in Dashboard, Berechnung, Rechenweg und Export
  - Export-Zusammenfassung zeigt die Methode
  - Projekt-Templates setzen `methodKind: "TopDown"`
- Persistenz:
  - Save/Load roundtript `methodKind`, `distribution`, `divisor`,
    `degreesOfFreedom`
- Bericht/Export:
  - Export-Metadaten enthalten `methodKind`
  - CSV/PDF-Ausgabe fuehrt die Methodenart mit

## Tests

Ergaenzte Tests:

- Schema: additive GUM-Vorphase-Felder im Calculate-Request
- Codegen: generierte TypeScript-Vertragstypen enthalten MethodKind und
  Zusatzkomponentenfelder
- Frontend: Methoden-Badge auf den Zielseiten, Exportanzeige, Store/API-Erhalt
  der Felder
- Backend: DTO-Roundtrip, Save/Load-Roundtrip, Export-Metadaten, TopDown-
  Invariante des aktuellen Rechenkerns

Ausgefuehrt:

- `npm run codegen` erfolgreich
- `npm run test:run -- tests/unit/method-kind-badge.test.tsx tests/unit/codegen-contract.test.ts tests/unit/engine-client.test.ts tests/unit/stores.test.ts tests/unit/report-export-panel.test.tsx tests/unit/dashboard-command-center.test.tsx` erfolgreich
- `npm run test:run -- tests/unit/input-editors.test.tsx -t "behaelt additive GUM-Vorphase-Felder"` erfolgreich

Nicht ausfuehrbar in dieser Umgebung:

- .NET Build/Tests: `dotnet` ist nicht installiert.
- Browser-Sichtpruefung: der in-app Browser `iab` war in dieser Sitzung nicht
  verfuegbar.

Bekannte nicht durch diese Umsetzung verursachte Test-/Typecheck-Lage:

- `npm run typecheck` scheitert an bestehenden UI-Typdrifts in Help-/Dashboard-
  Bereichen.
- Die komplette `input-editors.test.tsx` scheitert in vorhandenen Precision/Bias-
  Tests an fehlenden `t.help.*` Keys; der neue GUM-spezifische Teiltest besteht.

## Ergebnis

GUM-Vorphase 1.1 ist als additive Vertrags- und UI-Infrastruktur umgesetzt.
Alle aktuell berechneten Ergebnisse bleiben sichtbar `TopDown`; die neuen
Felder werden gespeichert, geladen und in den API-/UI-Vertrag transportiert.

Kein Commit, kein Push, kein Tag, kein Release.
