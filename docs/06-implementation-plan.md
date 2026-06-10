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

## Build-Ziel

```powershell
dotnet publish .\src\Messunsicherheit.Desktop\Messunsicherheit.Desktop.csproj `
  -c Release `
  -r win-x64 `
  --self-contained true `
  -p:PublishSingleFile=true `
  -p:IncludeNativeLibrariesForSelfExtract=true
```

