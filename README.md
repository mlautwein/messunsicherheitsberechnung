# Messunsicherheitsberechnung

Werkzeug zur **normgerechten Bestimmung von Messunsicherheiten**.

Normative Grundlage:

- **ISO/IEC 17025**
- **Nordtest** (NT TR 537)
- **ISO 11352**
- **GUM** (JCGM 100)
- **Monte-Carlo** (JCGM 101)

> **Pre-Release (v0.1.0).** Fokus liegt ausschließlich auf der
> Messunsicherheitsberechnung. Dies ist das erste eigenständige Modul der
> geplanten ISO/IEC-17025-Laborplattform; Plattform-, SPC-/MSA-/Ringversuch-,
> Methodenvalidierungs-, Governance- und Enterprise-Funktionen sind **nicht**
> enthalten (siehe *Nicht-Scope*).

## Download & Installation

Aktueller Pre-Release: **Messunsicherheitsberechnung v0.1.0**
([Release-Notes](https://github.com/mlautwein/messunsicherheitsberechnung/releases/tag/module-messunsicherheit-v0.1.0)).

- [Windows x64 Setup (.exe)](https://github.com/mlautwein/messunsicherheitsberechnung/releases/download/module-messunsicherheit-v0.1.0/Messunsicherheit_0.1.0_x64-setup.exe)
- [Windows x64 Installer (.msi)](https://github.com/mlautwein/messunsicherheitsberechnung/releases/download/module-messunsicherheit-v0.1.0/Messunsicherheit_0.1.0_x64_en-US.msi)
- [SHA-256-Prüfsummen](https://github.com/mlautwein/messunsicherheitsberechnung/releases/download/module-messunsicherheit-v0.1.0/SHA256SUMS.txt)

Hinweise:

- Die Windows-Installer sind aktuell **nicht code-signiert**. Microsoft
  Defender SmartScreen kann deshalb beim ersten Start warnen.
- Zielplattform ist Windows 10/11 x64. Die .NET-Engine wird self-contained
  gebündelt; eine separate .NET-Installation ist für die App nicht erforderlich.
- Tauri nutzt Microsoft Edge WebView2. Auf aktuellen Windows-10/11-Systemen ist
  WebView2 normalerweise vorhanden.

## Funktionsumfang

- **Top-down**-Messunsicherheit (ISO 11352 / Nordtest)
- **GUM / GUF** — lineare Unsicherheitsfortpflanzung (JCGM 100)
- **Monte-Carlo**-Simulation (JCGM 101)
- **Unsicherheitsbudget** mit Varianzanteilen
- **Berechnungshistorie** und Trends
- **Projekt-/Workspace-Verwaltung**
- **Exportvorschau** (PDF/CSV/JSON)
- **DE/EN**-Oberfläche

## Architektur (Kurzüberblick)

- `src/Messunsicherheit.Domain` — Berechnungskern (Formeln, Strategien)
- `src/Messunsicherheit.Application` — Use Cases, Validierung, Ports
- `src/Messunsicherheit.Engine.Host` — HTTP-Engine-API (`/v1/…`, siehe
  [`docs/13-engine-api.md`](docs/13-engine-api.md))
- `src/Messunsicherheit.Infrastructure`, `Messunsicherheit.Desktop`
- `ui/` — React/Tauri-Oberfläche; spricht **ausschließlich** die Engine-API und
  rechnet nichts selbst
- `schemas/` — Engine-API-JSON-Schemas (Codegen-Quelle), `data/` — Formelprofile

## Build & Test

Voraussetzungen für die Entwicklung:

- .NET SDK gemäß [`global.json`](global.json) (8.0.x)
- Node.js 20+
- npm
- Rust stable mit Tauri-Voraussetzungen für Desktop-Builds

**.NET (Engine + Tests):**

```bash
dotnet build Messunsicherheit.sln -c Release
dotnet test  Messunsicherheit.sln -c Release
```

**UI (in `ui/`):**

```bash
npm ci
npm run codegen     # Engine-Typen aus ../schemas erzeugen
npm run typecheck
npm run build
npm test            # Vitest
npm run e2e         # Playwright (startet die Engine lokal)
```

**Windows-Installer:**

Die Windows-Installer werden über den GitHub-Actions-Workflow
[`Release Windows RC`](.github/workflows/release-windows.yml) gebaut. Bei einem
Tag wie `module-messunsicherheit-v0.1.0` lädt der Workflow die `.exe`, `.msi`
und `SHA256SUMS.txt` direkt in den zugehörigen GitHub-Release hoch. Details
stehen in [`docs/16-windows-rc-release.md`](docs/16-windows-rc-release.md).

## Nicht-Scope

Keine Plattform-Funktionen: **keine** SPC/MSA/Ringversuche, **keine**
Methodenvalidierung, **keine** Kalibrier-/Prüfmittel-/Referenzmaterial-Verwaltung,
**keine** Governance-/Audit-Trail-Suite, **kein** Enterprise-/Multi-User-Betrieb.
Diese gehören zur separaten **ISO-17025-Laborplattform**, deren erstes Fachmodul
dieses Werkzeug ist.

## Status

**Pre-Release (v0.1.0)** — funktionsfähiges, getestetes Open-Source-Modul, aber
**keine validierte, akkreditierte Produktionssoftware**. CI (.NET, UI, E2E) ist
grün; Änderungen siehe [`CHANGELOG.md`](CHANGELOG.md).

## Open-Source-Hinweise

- Lizenz: Apache-2.0, siehe [`LICENSE`](LICENSE) und [`NOTICE`](NOTICE).
- Es werden keine DIN-/ISO-Normtexte kopiert; die fachlichen Profile enthalten
  nur frei formulierbare Metadaten, Formeln und Quellenverweise.
- Beispiel- und Validierungsdaten im Repository sind öffentlich nutzbare oder
  synthetische Daten. Private Validierungsfälle gehören ausschließlich in
  `samples/validation/private/` und sind per `.gitignore` ausgeschlossen.
- Die Anwendung sendet keine Telemetrie und benötigt zur Nutzung keine
  Cloud-Verbindung.

## Beitragen

Beiträge sind willkommen. Bitte zuerst [`CONTRIBUTING.md`](CONTRIBUTING.md) und
den [`CODE_OF_CONDUCT.md`](CODE_OF_CONDUCT.md) lesen. Alle Änderungen an `main`
laufen ausschließlich über Pull Requests mit Review durch die Code Owners
([`.github/CODEOWNERS`](.github/CODEOWNERS)); direkte Pushes auf `main` sind
gesperrt. Sicherheitslücken **nicht** öffentlich melden — siehe
[`SECURITY.md`](SECURITY.md) (private GitHub Security Advisory).

## Lizenz

Dieses Projekt ist unter der Apache License 2.0 lizenziert. Siehe [`LICENSE`](LICENSE).

## Haftungsausschluss & fachliche Validierung

Diese Software ist ein **Werkzeug** zur Berechnung, Darstellung und Dokumentation
von Messunsicherheiten. Sie ersetzt **keine** fachliche Beurteilung.

- Die berechneten Ergebnisse **müssen** vom anwendenden Labor fachlich **validiert
  und freigegeben** werden, bevor sie verwendet werden.
- Die Software stellt **keine** automatische Akkreditierungs- oder
  Normkonformität (z. B. ISO/IEC 17025) her und ist **keine** Bestätigung einer
  solchen.
- Die Verantwortung für **Methodenvalidierung**, **Eignungs-/Plausibilitäts-
  prüfung der Eingangsdaten**, **Freigabe** und **Auditfähigkeit** verbleibt
  vollständig beim Nutzer bzw. Labor.
- Die Software wird **ohne Gewähr** und ohne Zusicherung der Eignung für einen
  bestimmten Zweck bereitgestellt. Eine Haftung für Schäden, die aus der Nutzung
  der Ergebnisse entstehen, ist im gesetzlich zulässigen Rahmen ausgeschlossen.
