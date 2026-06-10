# Messunsicherheit

Portable Windows-Desktop-App zur Berechnung und Dokumentation von
Messunsicherheit und Restunsicherheit auf Basis eines versionierten
`iso-11352-2025`-Regelprofils.

## MVP-Status

Implementierter MVP mit getrennten Layern:

- `Messunsicherheit.Domain`: Modelle, Formeln, Berechnungskern.
- `Messunsicherheit.Application`: Use Cases, Validierung, Ports.
- `Messunsicherheit.Infrastructure`: JSON, SQLite, CSV, PDF-Textbericht.
- `Messunsicherheit.Desktop`: Avalonia UI mit MVVM-Seitennavigation.
- `tests`: Unit- und Integrationstests.

Der MVP kann:

- Projekte anlegen, laden und speichern.
- Methode, Parameter, Matrix, Einheit und Ergebniswert erfassen.
- Praezisionsdaten und Bias-/Referenzdaten erfassen.
- Zusatzkomponenten als Standardunsicherheiten erfassen.
- kombinierte und erweiterte Unsicherheit berechnen.
- Restunsicherheit bei aktivem Korrekturmodus berechnen.
- absolute und relative Unsicherheit berichten.
- Warnungen ohne stille Einheitenumrechnung erzeugen.
- einen vollstaendigen Audit-Trail anzeigen.
- PDF-, CSV- und JSON-Berichte exportieren.

## Spezifikation

Die konsolidierte fachliche und technische Spezifikation liegt unter:

`docs\10-vollstaendige-spezifikation.md`

## Desktop UI

Die App enthaelt neun Seiten:

- Start / Projektliste
- Neues Projekt
- Stammdaten Methode / Parameter
- Eingabedaten
- Berechnung
- Rechenweg
- Berichtsexport
- Validierung / Testfaelle
- Einstellungen / Formelquellen

## Validierung

Validierungs-Testfaelle werden als JSON importiert. Das Format ist beschrieben
in:

`schemas\validation-testcase.schema.json`

Ein frei erfundener Dummy-Testfall liegt unter:

`samples\validation\dummy-validation-suite.json`

Die App kann Validierungsberichte als JSON und Markdown in den lokalen
Validierungsordner exportieren.

## Beispielartefakte

- Aktives Profil: `data\formulas\iso-11352-2025.json`
- Auslieferbares Beispielprofil: `data\formulas\iso-11352-2025.sample.json`
- Beispielprojekt: `samples\projects\example-project.json`
- Dummy-Berechnung: `samples\calculations\dummy-calculation.json`
- Dummy-Validierung: `samples\validation\dummy-validation-suite.json`

Lokale Daten werden konfigurierbar gespeichert:

- AppData: `%APPDATA%\Messunsicherheit`
- Neben der EXE: `data-store` im Ausfuehrungsverzeichnis

## Build

Voraussetzung ist das .NET 8 SDK. Lokal bauen und testen:

```powershell
dotnet restore .\Messunsicherheit.sln
dotnet build .\Messunsicherheit.sln
dotnet test .\Messunsicherheit.sln
```

Portable Windows-x64-EXE veroeffentlichen:

```powershell
dotnet publish .\src\Messunsicherheit.Desktop\Messunsicherheit.Desktop.csproj `
  /p:PublishProfile=win-x64-portable
```

Das Ergebnis liegt unter:

`src\Messunsicherheit.Desktop\bin\Release\net8.0\win-x64\publish\portable`

Alternativ:

```powershell
.\build\publish-win-x64.ps1
```

Die portable App startet ueber:

`Messunsicherheit.Desktop.exe`

## Fachliche Festlegungen

Bewusste fachliche Entscheidungen, die nicht stillschweigend geaendert werden:

- **Bias aus mehreren Referenzen** (`bias.multiple-references`): Der Unsicherheits-
  beitrag `u_bias` nutzt den quadratischen Mittelwert `RMS(bias_j)` der Einzel-
  biaswerte (erfasst Streuung und systematische Lage ueber die Niveaus, Nordtest
  TR 537). Der berichtete beobachtete Bias `ObservedBias = mean(bias_j)` ist der
  zentrale Schaetzwert; er wird ausschliesslich bei aktiver Korrektur vom Ergebnis
  abgezogen. Die mittlere Korrekturunsicherheit `sqrt(mean(u_corr_j^2))` verbleibt
  als Restanteil. Diese Festlegung ist im Formelprofil (`description`/`conditions`),
  im Audit-Trail (`rmsBias`, `meanBias`, `pooledCorrectionUncertainty`) und durch
  Unit Tests abgesichert.
- **Bias aus einer Referenz** (`bias.single-reference`): `u_bias = sqrt(bias^2 +
  (s/sqrt(n))^2 + u_ref^2)`; bei Korrektur wird nur die Korrekturunsicherheit
  `sqrt((s/sqrt(n))^2 + u_ref^2)` weitergefuehrt.
- **Explain Calculation** zieht Variablen-Symbol, -Bedeutung und -Einheit aus den
  Formelmetadaten (`inputs`/`intermediates`/`outputs`); es entstehen keine
  generischen Platzhalter mehr.
- **Validierung**: Suites werden vor dem Rechnen gegen
  `schemas\validation-testcase.schema.json` geprueft. Strukturell ungueltige Suiten
  und Faelle mit fehlendem Profil oder unbekannter Metrik werden mit Status
  `invalid` und Begruendung berichtet und nicht gerechnet.

## Norm- und Lizenzhinweis

Die App kopiert keine geschuetzten DIN-/ISO-Texte. Formeltexte,
Quellen-/Kapitelhinweise, Rundungsregeln und Validierungsbeispiele sind
konfigurierbare Daten. Das Standardprofil referenziert die aktuelle
`ISO 11352:2025-09`; lizenzierte deutsche DIN-Abschnittsangaben koennen lokal
ergaenzt werden.
