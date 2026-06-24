# Changelog

Alle bedeutenden Änderungen an diesem Projekt werden in dieser Datei
dokumentiert.

Das Format orientiert sich an
[Keep a Changelog](https://keepachangelog.com/en/1.0.0/), und dieses Projekt
verwendet [Semantic Versioning](https://semver.org/).

## [Unreleased]

### Changed

- Release-Workflow erweitert, damit künftige Tag-Releases Windows-Installer und
  SHA-256-Prüfsummen direkt als GitHub-Release-Assets veröffentlichen.
- Open-Source-Metadaten und Dokumentation auf das öffentliche Einzelmodul
  `messunsicherheitsberechnung` ausgerichtet.

### Planned

- Code Signing für Windows-Releases.
- SBOM-Anhang für Releases.
- Native Excel-Unterstützung für Import/Export.
- Weitere öffentlich nachrechenbare Referenzvalidierungsfälle.

## [0.1.0] - 2026-06-19

### Added

- Eigenständiges Open-Source-Modul zur Messunsicherheitsberechnung.
- Top-down-Messunsicherheit nach ISO 11352 / Nordtest.
- GUM/GUF-Auswertung mit Unsicherheitsbudget, Sensitivitäten und
  Varianzanteilen.
- Monte-Carlo-Simulation nach JCGM 101.
- Projekt- und Workspace-Verwaltung.
- Berechnungshistorie, Trendansichten und Szenariovergleich.
- Exportvorschau und Export nach PDF, CSV und JSON.
- Engine-API mit JSON-Schemas und Beispielrequests.
- React/Tauri-Desktopoberfläche mit deutscher und englischer UI.
- Öffentliche Beispielprojekte, Dummy-Validierungsdaten und ein öffentlich
  dokumentierter Referenzvalidierungsfall.
- CI für .NET, UI und Playwright-E2E.
- Windows-x64-Installer als GitHub-Release-Assets:
  [module-messunsicherheit-v0.1.0](https://github.com/mlautwein/messunsicherheitsberechnung/releases/tag/module-messunsicherheit-v0.1.0).

### Security

- Keine Telemetrie und keine Cloud-Abhängigkeit für die Nutzung.
- Lokale Speicherung von Projektdaten.
- Private Validierungsdaten sind per `.gitignore` ausgeschlossen und werden über
  `build/check-private-leak.sh` geprüft.
- Keine kopierten DIN-/ISO-Normtexte im Repository.

## Versionierung

- Öffentliche App-Releases verwenden Tags im Format
  `module-messunsicherheit-vX.Y.Z`.
- Pre-Releases können als GitHub Pre-Release markiert sein, solange fachliche
  Validierung, Signierung oder Release-Härtung noch ausstehen.
- Breaking Changes an Engine-API oder Projektdateiformat werden im nächsten
  Minor- oder Major-Release dokumentiert.
