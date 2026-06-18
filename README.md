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

## Status & Lizenz

Pre-Release; Änderungen siehe [`CHANGELOG.md`](CHANGELOG.md). Sicherheit:
[`SECURITY.md`](SECURITY.md), Beiträge: [`CONTRIBUTING.md`](CONTRIBUTING.md).
