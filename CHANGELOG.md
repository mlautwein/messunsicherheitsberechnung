# Changelog

Alle bedeutenden Änderungen an diesem Projekt werden in dieser Datei dokumentiert.

Das Format basiert auf [Keep a Changelog](https://keepachangelog.com/en/1.0.0/), und dieses Projekt folgt der [Semantic Versioning](https://semver.org/)-Versionierung.

---

## [Unreleased]

### Pre-release hardening

- Klarstellung des öffentlichen Status als `v0.1.0` Pre-Release/Beta, nicht als
  validierte oder akkreditierte Produktionssoftware.
- Dokumentiert, dass der Top-down-Ansatz der stabile Kern ist.
- Markiert GUM/GUF und Monte-Carlo konsistent als aktive
  Beta-/Experimental-Funktionen, bis eine belastbare Referenzvalidierung
  vorliegt.
- Markiert Hybrid konsistent als vorbereitet, aber nicht aktiv berechnet.
- Korrigiert die Referenzvalidierungsdokumentation: synthetische Dummy-Suites
  bleiben Testdaten, der vorhandene Nordtest-Fall ist der erste reale
  öffentliche Referenzfall.
- Keine Änderung an fachlicher Berechnungslogik.

### Planned (Roadmap)

- [ ] GUM/GUF- und Monte-Carlo-Beta durch weitere öffentliche Referenzfälle
      fachlich härten
- [ ] Hybrid-Berechnung fachlich spezifizieren, validieren und erst danach
      aktivieren
- [ ] Native Excel-Unterstützung für Import/Export
- [ ] Optionales Passwording für Projekte
- [ ] Verschlüsselung lokaler Daten
- [ ] Web-Schnittstelle für Laborverbünde (zukünftig)
- [ ] Code Signing für Windows-Releases

Siehe [`docs/11-roadmap-gum-modul.md`](docs/11-roadmap-gum-modul.md) für detaillierten GUM-Modul-Plan.

---

## [0.1.0-beta] — Pre-Release

### Überblick

Für öffentliche Sichtbarkeit und Beta-Tests vorbereitetes Pre-Release des
Messunsicherheitsmoduls. Diese Version ist **keine validierte, akkreditierte
Produktionssoftware** und stellt keine automatische ISO/IEC-17025- oder
Akkreditierungskonformität her. Produktive Verwendung erfordert fachliche
Validierung und Freigabe durch das anwendende Labor.

### Added

#### Projektmanagement
- Projekte anlegen, öffnen, speichern, kopieren und löschen
- Vollständige Projektmetadaten: Name, Labor, Bearbeiter, Datum
- Analysenverfahren, Parameter, Matrix und Einheit
- Konzentrationsbereich mit automatischer/absoluter/relativer Präsentation
- Berechnungsprofilauswahl mit Versionsverwaltung

#### Datenerfassung
- Präzisionsdaten (Einzelwerte, gepoolt, Spannweite)
- Bias-/Richtigkeitsdaten (Keine, Einzelreferenz, Mehrere Referenzen, Recovery, EQC)
- Zusatzkomponenten (z. B. Probenahmeunsicherheit)
- CSV-Import für Präzisions- und Referenzdaten
- JSON-Import für Projekte und Validierungs-Testfälle
- Manuelle Tabelleneingabe mit Validierung

#### Berechnungslogik
- **Top-down-Kern**: Präzision, Bias, Kombination, erweiterte und relative
  Unsicherheit als stabilster fachlicher Pfad.
- **GUM/GUF**: aktive Beta-/Experimental-Funktion für lineare
  Unsicherheitsfortpflanzung; noch nicht produktiv validiert.
- **Monte-Carlo**: aktive Beta-/Experimental-Funktion mit fester
  Stichprobenzahl; noch nicht produktiv validiert.
- **Hybrid**: Datenmodell vorbereitet; keine aktive Hybrid-Berechnung.

#### Validierung und Warnungen
- Strukturelle JSON-Schema-Prüfung
- 15+ Plausibilitätswarnungen (fehlende Daten, Einheiteninkompatibilität, Bereichsverletzung, etc.)
- Explizite Audit-Trail-Einträge für jede Warnung
- Keine stille Einheitenumrechnung

#### Berichtswesen
- **PDF-Auditbericht**: 
  - Projektmetadaten, Methode, Parameter
  - Ergebnisuebersicht mit Kennzahlen
  - Vollständiger Rechenweg (Trace)
  - Explain Calculation mit Variablenbedeutung
  - Warnungen und Plausibilitäten
  - Norm- und Lizenzhinweis
- **CSV-Export**: Ergebnisse, Warnungen, Trace-Zeilen
- **JSON-Export**: Vollständige Projektstruktur mit Profil-Snapshot
- **Validierungsberichte**: JSON und Markdown mit Pass/Fail-Status

#### Benutzeroberfläche (React/Tauri)
- Fokussierte Arbeitsbereiche (Dashboard, Projekt, Eingabedaten, Berechnung, etc.)
- Linke Navigation mit klarer Struktur
- Tabellarische Eingabe mit Copy/Paste-Unterstützung
- Aufklappbarer Rechenweg-Bereich
- Validierungsansicht mit Import und Vergleich
- Konfigurierbare Speicher-Einstellungen (AppData oder neben EXE)

#### Infrastruktur
- **Domain Layer**: Formeln, Validierungsregeln, keine UI/Infrastruktur-Abhängigkeiten
- **Application Layer**: Use Cases, Validierungsrunner, Berichtsbuilder
- **Infrastructure Layer**: JSON-, optionale SQLite-Persistenz, CSV-, PDF-, JSON-Export
- **UI Layer**: React/Tauri-Oberfläche über der Engine-API
- **.NET Engine.Host**: lokaler Engine-Sidecar/HTTP-Host

#### Tests
- Unit Tests (Domain, Application, Engine.Host)
- UI-Unit-/Integrationstests (Vitest)
- Playwright-E2E-Tests
- Referenzvalidierungsinfrastruktur mit synthetischen Dummy-Suites und erstem
  realen öffentlichen Nordtest-Fall

#### Dokumentation
- Umfassende README mit Getting Started
- Vollständige technische Spezifikation (`docs/10-vollstaendige-spezifikation.md`)
- Contributing Guidelines
- Security Policy
- 4 Beispielartefakte (Profil, Projekt, Validierungssuite, Schema)

### Changed

- (Erster Pre-Release-Stand; kein Upgrade)

### Fixed

- (Erster Pre-Release-Stand)

### Deprecated

- (Keine)

### Removed

- (Keine)

### Security

- Keine Telemetrie
- Keine Cloud-Abhängigkeit
- Lokale Speicherung von Benutzerdaten
- Strukturierte Audit-Trails für Compliance
- Keine hardcodierten Normtexte (externe Metadaten)

---

## Development Timeline

| Datum | Milestone | Status |
|---|---|---|
| 2026-06 | 0.1.0 Pre-Release/Beta vorbereiten | In Arbeit |
| Q3 2026 | Referenzvalidierung und Beta-Feedback | Geplant |
| Q4 2026 | Stabilisierung und Release-Kriterien | Backlog |
| 2027 | Erweiterte GUM/MC-/Hybrid-Härtung | Backlog |

---

## Versionierungs-Schema

Wir verwenden [Semantic Versioning](https://semver.org/):

- **MAJOR**: Inkompatible Änderungen (Breaking Changes)
- **MINOR**: Neue Funktionen, abwärtskompatibel
- **PATCH**: Bugfixes, abwärtskompatibel

Prärelease-Versionen verwenden Suffixe:
- `-alpha`: Frühe Entwicklung, Feature-unvollständig
- `-beta`: Feature-vollständig, Stabilitätstests laufen
- `-rc`: Release Candidate, produktionsreif
- `-MVP`: Minimum Viable Product, stabil aber eingeschränkt

---

## Download und Installation

Es gibt in diesem PR **kein Release, keinen Tag und keinen öffentlichen
Download**. Veröffentlichte Artefakte werden erst über einen separaten
Release-Prozess bereitgestellt.

---

## Feedback und Erkenntnis

Wenn Sie Fragen oder Feedback zum Changelog haben:

- Erstellen Sie ein [GitHub Issue](../../issues)
- Markieren Sie es als `documentation` oder `feedback`
- Geben Sie Ihre Beobachtungen oder Verbesserungsvorschläge an

---

**Letztes Update**: Juni 2026  
**Nächster Review**: August 2026
