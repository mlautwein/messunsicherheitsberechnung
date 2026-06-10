# Teststrategie

## Ziele

- Jede Formel ist separat getestet.
- Integrationstests bilden typische Projektberechnungen ab.
- Berichtsausgaben sind per Snapshot pruefbar.
- Validierungssets koennen gegen lizenzierte Beispiele ausgefuehrt werden.

## Testebenen

### Unit Tests

- Mittelwert.
- Stichprobenstandardabweichung.
- Relative Standardabweichung.
- Gepoolte Standardabweichung.
- Bias aus Einzelreferenz.
- Bias aus mehreren Referenzen.
- Kombinierte Standardunsicherheit.
- Erweiterte Unsicherheit.
- Absolute/relative Umrechnung.
- Restunsicherheit bei Korrektur.

### Integrationstests

- Vollstaendige Berechnung mit Praezisions- und Biasdaten.
- Bereichswahl absolut/relativ.
- Grenzwertnahe Ergebnisse.
- Fehlende oder zu geringe Datenbasis.
- JSON-Projekt speichern/laden.

### Validierungsmodus

Validierungssets liegen als JSON vor:

- Eingabeprojekt.
- Erwartete Kennwerte.
- Akzeptanzgrenze je Kennwert.
- Erwartete Warnungen.

Lizenzierte DIN-/AQS-BW-/Koch-Beispiele werden nicht committed, sondern lokal in
`samples/validation/private` abgelegt oder ueber CI-Secrets bereitgestellt.

### Snapshot Tests

- Bericht als deterministisches Textmodell.
- JSON-Report mit stabil sortierten Feldern.
- PDF-Smoke-Test: Datei existiert, enthaelt Kopfmetadaten und Ergebnisse.

## Reproduzierbarkeit

- Alle Tests verwenden `InvariantCulture`.
- Zeitstempel werden in Tests fixiert.
- Rundung ist explizit konfiguriert.
- Profilversion wird im Ergebnis mitgefuehrt.

## Manuelle QA

- Windows-x64-Publish ohne Installation starten.
- Beispielprojekt laden.
- Berechnung ausfuehren.
- Bericht exportieren.
- Projekt erneut laden und Ergebnis vergleichen.

