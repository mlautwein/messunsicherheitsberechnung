# Messunsicherheitsberechnung

Werkzeug zur **normgerechten Bestimmung von Messunsicherheiten**.

Normative Bezugsrahmen:

- **ISO/IEC 17025**
- **Nordtest** (NT TR 537)
- **ISO 11352**
- **GUM** (JCGM 100)
- **Monte-Carlo** (JCGM 101)

> **Pre-Release/Beta (v0.1.0).** Dieses Repository wird für öffentliche
> Sichtbarkeit und Beta-Tests vorbereitet, ist aber **keine validierte,
> akkreditierte Produktionssoftware**. Die Software stellt keine automatische
> ISO/IEC-17025-, Norm- oder Akkreditierungskonformität her. Ergebnisse müssen
> vor produktiver Verwendung durch das anwendende Labor fachlich validiert und
> freigegeben werden.

## Funktionsumfang

- **Top-down**-Messunsicherheit (ISO 11352 / Nordtest) als stabiler Kern
- **GUM / GUF** — aktive Beta-/Experimental-Funktion für lineare
  Unsicherheitsfortpflanzung (JCGM 100), noch nicht produktiv validiert
- **Monte-Carlo** — aktive Beta-/Experimental-Funktion für
  Verteilungspropagation (JCGM 101), feste Stichprobenzahl und noch nicht
  produktiv validiert
- **Hybrid** — Datenmodell vorbereitet, aber keine aktive Hybrid-Berechnung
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

## Nicht-Scope

Keine Plattform-Funktionen: **keine** SPC/MSA/Ringversuche, **keine**
Methodenvalidierung, **keine** Kalibrier-/Prüfmittel-/Referenzmaterial-Verwaltung,
**keine** Governance-/Audit-Trail-Suite, **kein** Enterprise-/Multi-User-Betrieb.
Diese gehören zur separaten **ISO-17025-Laborplattform**, deren erstes Fachmodul
dieses Werkzeug ist.

## Status

**Pre-Release/Beta (v0.1.0)** — funktionsfähiges, getestetes Werkzeug, aber
**keine validierte, akkreditierte Produktionssoftware**. Der Top-down-Kern ist
der aktuell stabilste fachliche Pfad. GUM/GUF und Monte-Carlo sind sichtbar und
ausführbar, bleiben bis zur erweiterten Referenzvalidierung jedoch
Beta-/Experimental-Funktionen. Änderungen siehe [`CHANGELOG.md`](CHANGELOG.md).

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
