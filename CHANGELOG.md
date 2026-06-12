# Changelog

Alle bedeutenden Änderungen an diesem Projekt werden in dieser Datei dokumentiert.

Das Format basiert auf [Keep a Changelog](https://keepachangelog.com/en/1.0.0/), und dieses Projekt folgt der [Semantic Versioning](https://semver.org/)-Versionierung.

---

## [Unreleased]

### Planned (Roadmap)

- [ ] GUM-Modul (Unsicherheitsbudget, Sensitivitäten, Verteilungen, Monte-Carlo)
- [ ] Native Excel-Unterstützung für Import/Export
- [ ] Optionales Passwording für Projekte
- [ ] Verschlüsselung lokaler Daten
- [ ] Web-Schnittstelle für Laborverbünde (zukünftig)
- [ ] Code Signing für Windows-Releases

Siehe [`docs/11-roadmap-gum-modul.md`](docs/11-roadmap-gum-modul.md) für detaillierten GUM-Modul-Plan.

---

## [1.0.0-MVP] — 2026-06-12

### Überblick

Erste stabile Release des Minimum Viable Product (MVP) mit vollständiger ISO-11352-Unterstützung, Berichtswesen und Validierungsframework.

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
- **Präzision**: Standardabweichung (Einzelwerte), gepoolt (Gruppen), d2-Faktor-Methode (Spannweite)
- **Bias (Einzelreferenz)**: `u_bias = sqrt(bias² + (s/sqrt(n))² + u_ref²)`
- **Bias (Multiple)**: RMS-Aggregation über Referenzniveaus (Nordtest TR 537)
- **Kombinierte Standardunsicherheit**: Quadratische Kombination aller Anteile
- **Erweiterte Unsicherheit**: Mit konfigurierbarem k-Faktor
- **Restunsicherheit**: Berechnung bei aktivem Korrekturmodus
- **Relative Unsicherheit**: Mit Schutz vor Division durch Null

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

#### Benutzeroberfläche (Avalonia)
- 9 fokussierte Arbeitsbereiche (Projektliste, Eingabedaten, Berechnung, etc.)
- Linke Navigation mit klarer Struktur
- Tabellarische Eingabe mit Copy/Paste-Unterstützung
- Aufklappbarer Rechenweg-Bereich
- Validierungsansicht mit Import und Vergleich
- Konfigurierbare Speicher-Einstellungen (AppData oder neben EXE)

#### Infrastruktur
- **Domain Layer**: Formeln, Validierungsregeln, keine UI/Infrastruktur-Abhängigkeiten
- **Application Layer**: Use Cases, Validierungsrunner, Berichtsbuilder
- **Infrastructure Layer**: JSON-, optionale SQLite-Persistenz, CSV-, PDF-, JSON-Export
- **UI Layer**: Avalonia-Views, MVVM-ViewModels, Seiten-Navigation
- **.NET 8 Self-Contained**: Windows x64 portable EXE, keine Abhängigkeiten

#### Tests
- 100+ Unit Tests (Domain, Application)
- 25+ Integrationstests (End-to-End)
- 10+ Export-Tests (PDF, CSV, JSON)
- Dummy-Validierungssuite zum Testen
- Snapshot-Tests für Berichtsausgaben

#### Dokumentation
- Umfassende README mit Getting Started
- Vollständige technische Spezifikation (`docs/10-vollstaendige-spezifikation.md`)
- Contributing Guidelines
- Security Policy
- 4 Beispielartefakte (Profil, Projekt, Validierungssuite, Schema)

### Changed

- (Erste Release; kein Upgrade)

### Fixed

- (Erste Release)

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
| 2026-06-12 | 1.0.0-MVP Release | ✅ Abgeschlossen |
| Q3 2026 | Beta-Feedback & Bug-Fixes | 🔄 In Planung |
| Q4 2026 | 1.1.0 Stabilisierung | 📋 Backlog |
| 2027 | GUM-Modul (Phase 2.0) | 📋 Backlog |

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

### Aktuelle Version: 1.0.0-MVP

**[Downloads](../../releases/tag/v1.0.0-MVP)**

```powershell
# Portable Windows x64 EXE
Messunsicherheit.Desktop-win-x64-1.0.0-MVP.exe
```

SHA-256:
```
(siehe Release-Notes)
```

---

## Feedback und Erkenntnis

Wenn Sie Fragen oder Feedback zum Changelog haben:

- Erstellen Sie ein [GitHub Issue](../../issues)
- Markieren Sie es als `documentation` oder `feedback`
- Geben Sie Ihre Beobachtungen oder Verbesserungsvorschläge an

---

**Letztes Update**: Juni 2026  
**Nächster Review**: August 2026
