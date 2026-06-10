# Implementierungsplan

## Iteration 1: Fundament

- Dokumentation und Annahmen festhalten.
- Domainmodelle, Formeldefinitionen und Berechnungsservice erstellen.
- Standardprofil `iso-11352-2025` als JSON anlegen.
- Unit Tests fuer Kernformeln schreiben.

## Iteration 2: Anwendung und Exporte

- Use Case `CalculateUncertainty` erstellen.
- JSON-Projektpersistenz.
- CSV-Import/-Export.
- JSON-Bericht.
- PDF-Textbericht.
- Validierungsrunner.

## Iteration 3: Desktop UI

- Avalonia-Shell.
- Projekt-/Methodenformular.
- Dateneingabe fuer Praezision und Bias.
- Ergebnis- und Rechenwegansicht.
- Exportaktionen.

## Iteration 4: Validierung und Packaging

- Private Validierungssets anschliessen.
- Snapshot-Tests stabilisieren.
- Windows-x64-Single-File-Publish.
- Release-Checkliste und Audit-Hinweise.

## Roadmap und Phasen

Die obigen Iterationen bilden zusammen die ausgelieferte Basis **Phase 1.0**
(MVP, Top-down nach `ISO 11352:2025` / Nordtest `NT TR 537`). Darueber hinaus
ist ein spaeteres **GUM-Modul** (bottom-up nach `JCGM 100`/`JCGM 101`) geplant.

- **Phase 1.0** (vorhanden): Top-down-Rechenkern, Audit-Trail, Berichte,
  Validierung.
- **Phase 1.1** (Vorbereitung, nicht-brechend): Datenmodell-Felder und
  Abstraktionen fuer GUM (`distribution`, `divisor`, `degreesOfFreedom`,
  Methoden-Diskriminator, Vergleichsbericht-Stub). Keine GUM-Berechnung.
- **Phase 2.0** (Hauptversion): vollstaendiges GUM-Modul mit
  Unsicherheitsbudget, Sensitivitaetskoeffizienten, Verteilungen, Korrelationen,
  Welch-Satterthwaite, Monte-Carlo, Top-down-vs-GUM-Vergleich und
  Crossover-Logik.

Das GUM-Modul ist rein konzeptionell geplant und noch nicht implementiert. Das
vollstaendige Konzept (Bausteine, Datenmodell-, Architektur-, UI- und
Validierungsauswirkungen, Phaseneinordnung) steht in:

`docs/11-roadmap-gum-modul.md`

## Build-Ziel

```powershell
dotnet publish .\src\Messunsicherheit.Desktop\Messunsicherheit.Desktop.csproj `
  -c Release `
  -r win-x64 `
  --self-contained true `
  -p:PublishSingleFile=true `
  -p:IncludeNativeLibrariesForSelfExtract=true
```

