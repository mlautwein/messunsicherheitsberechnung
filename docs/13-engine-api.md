# Engine.Host API (Phase 1: Vertrag und Stabilisierung)

> Status: **stabilisierter Vertrag, schemaVersion `1.0`.** Diese API existiert,
> damit eine spaetere TypeScript-UI (React/Tauri, Phase 2+) dagegen entwickelt
> werden kann. Der Rechenkern ist unveraendert; `Engine.Host` ist eine duenne,
> transport-neutrale Schale ueber den bestehenden Application-UseCases.

## Ziel und Geltungsbereich

`Messunsicherheit.Engine.Host` stellt den bestehenden Rechen-, Erklaer-,
Validierungs- und Berichtskern als prozessexterne API bereit. Zwei Transporte
teilen sich denselben Code und dieselbe Serialisierung:

- **HTTP (Loopback)**: ASP.NET-Mini-Host, bindet ausschliesslich an
  `127.0.0.1`. Vorgesehen fuer die TS-UI im Entwicklungs- und Laufzeitbetrieb.
- **CLI One-Shot**: ein Request auf `stdin`, eine Antwort auf `stdout`, Prozess
  endet. Vorgesehen fuer Skripte, CI und den Tauri-Sidecar-Aufruf.

Beide Pfade liefern denselben JSON-Umschlag (`EngineResponse<T>`) mit identischer
Serialisierung (`EngineSerialization.Options`: camelCase, Enums als Strings,
invariant-kultur, `WriteIndented`).

## Transport

### HTTP

- Standard-URL: `http://127.0.0.1:5217` (Port via `--http-port <p>` oder
  `ENGINE_HOST_HTTP_PORT`).
- Formelverzeichnis via `--formula-dir <pfad>` (Default: `data/formulas` neben
  der EXE).
- CORS ist auf `http://localhost:5173` (Vite-Default) gesetzt; reine
  Phase-2-Vorbereitung, weiterhin loopback-only.
- `Content-Type: application/json`.

Start (Server-Modus):

```bash
engine --formula-dir ./data/formulas --http-port 5217
# stderr: [engine] listening on http://127.0.0.1:5217
```

### CLI One-Shot

```bash
echo '<request-json>' | engine --cli <methode> --formula-dir ./data/formulas
```

`--cli`/`--one-shot` Methoden-Aliasse und ihr HTTP-Pendant:

| CLI-Methode      | HTTP-Endpunkt           |
| ---------------- | ----------------------- |
| `calculate`      | `POST /v1/calculate`         |
| `explain`        | `POST /v1/calculate:explain` |
| `validate`       | `POST /v1/validate`          |
| `export-report`  | `POST /v1/reports:export`    |
| `render-report`  | `POST /v1/reports:render`    |
| `load`           | `POST /v1/projects:load`     |
| `save`           | `POST /v1/projects:save`     |

Der One-Shot-Pfad gibt ausschliesslich den JSON-**Body** auf `stdout` aus; der
HTTP-Statuscode ist dort nicht sichtbar (siehe Limitierungen).

## Antwortumschlag

Jede Antwort ist ein `EngineResponse<T>`:

```jsonc
{
  "schemaVersion": "1.0",
  "engine": { "name": "Messunsicherheit", "version": "1.0.0" },
  "result": { /* T bei Erfolg */ } ,   // null im Fehlerfall
  "error":  { /* siehe unten */ }      // null im Erfolgsfall
}
```

- Genau eines von `result` / `error` ist gesetzt, das andere ist `null`. Beide
  Felder sind immer vorhanden.
- `schemaVersion` ist der Vertragsstand (`"1.0"`), unabhaengig von
  `engine.version` (Assembly-Version).

Fehlerobjekt:

```jsonc
{
  "code": "profile.unknown",
  "message": "Calculation profile 'does-not-exist' was not found.",
  "details": null          // optional: { "type": "...", "stack": "..." } im Debug-Pfad
}
```

## Endpunkte

Alle POST-Endpunkte erwarten genau einen JSON-Body und liefern einen
`EngineResponse<T>`. Schemata liegen unter `schemas/engine-api/`, Beispiele unter
`samples/engine-api/`.

### `GET /version`

Liefert `schemaVersion`, `engine` und `api`-Version. Kein Body.

### `GET /health`

Liefert `{ "status": "ok", "uptimeMs": <long> }`. Fuer Readiness-Checks (der
CLI-One-Shot wartet intern darauf).

### `POST /v1/calculate`

Berechnet Messunsicherheit fuer ein Projekt.

- Request: `{ "project": UncertaintyProject }`
  — `schemas/engine-api/calculate.request.schema.json`
- Response: `result = { result: UncertaintyResult, profile: ProfileHeader, warnings: DomainWarning[], contributions: UncertaintyContribution[] }`
  — `schemas/engine-api/calculate.response.schema.json`
- Beispiel: `samples/engine-api/calculate.request.json` / `calculate.response.json`

`result.warnings` ist eine Kopie von `result.result.warnings` (bequemer
Top-Level-Zugriff fuer die UI).
`result.contributions` ist ein additives Unsicherheitsbudget aus der
Application-Schicht. Es enthaelt je Beitrag `id`, `label`, `category`,
`standardUncertainty`, `varianceContribution` und den bereits backendseitig
berechneten `relativeContributionPercent`; die UI berechnet keine Prozentanteile.

### `POST /v1/calculate:explain`

Wie `calculate`, liefert zusaetzlich das strukturierte Explain-Dokument.

- Request: `{ "project": UncertaintyProject, "formulaIds"?: string[] | null }`
  (`formulaIds` filtert die erklaerten Schritte; `null`/weggelassen = alle)
  — `schemas/engine-api/explain.request.schema.json`
- Response: `result = { explanation: CalculationExplanationDocument, profile: ProfileHeader }`
  — `schemas/engine-api/explain.response.schema.json`

### `POST /v1/validate`

Validiert das Inline-Projekt als Einzelfall-Suite; optional zusaetzlich gegen ein
Referenzverzeichnis.

- Request: `{ "project": UncertaintyProject, "referenceDir"?: string | null }`
  — `schemas/engine-api/validate.request.schema.json`
- Response: `result = { report: ValidationReport | null, referenceReport: ReferenceValidationReportLite | null }`
  — `schemas/engine-api/validate.response.schema.json`
- Ohne `referenceDir` ist `referenceReport = null`.
- Fachlich nicht bestandene Faelle sind **kein** Transportfehler: HTTP bleibt
  `200`, `report.status` traegt `Failed`/`Invalid`.

### `POST /v1/reports:export`

Berechnet das Projekt und schreibt einen Auditbericht in eine Datei.

- Request: `{ "project": UncertaintyProject, "format": "json"|"pdf"|"csv", "path": string }`
  — `schemas/engine-api/export-report.request.schema.json`
- Response: `result = { path: string, format: string, bytes: number }`
  (`format` wird vom Exporter normiert zurueckgegeben, z. B. `"JSON"`)
  — `schemas/engine-api/export-report.response.schema.json`

### `POST /v1/reports:render`

Berechnet das Projekt und rendert eine Berichtsvorschau ohne Datei-I/O. Dieser
Endpunkt ist additiv; `reports:export` bleibt unveraendert.

- Request: `{ "project": UncertaintyProject, "format": "json"|"pdf"|"csv", "variant"?: "full"|"technical"|"management" }`
  — `schemas/engine-api/render-report.request.schema.json`
- Response: `result = { format, variant, contentType, contentEncoding, content, bytes, sections, metadata }`
  — `schemas/engine-api/render-report.response.schema.json`
- `contentEncoding = "utf-8"` fuer JSON/CSV, `contentEncoding = "base64"`
  fuer PDF. `sections` enthaelt die strukturierte Vorschau fuer UI-Suche,
  Abschnittsnavigation und Druckansicht.
- Varianten: `full` ist der vollstaendige Auditbericht, `technical` fokussiert
  Ergebnis/Budget/Warnungen/Rechenweg/Formelerlaeuterung, `management`
  verdichtet Ergebnis, Warnstatus, Methode/Profil und Budget-Kernaussagen.

### `POST /v1/projects:load`

Laedt ein Projekt aus einer JSON-Datei.

- Request: `{ "path": string }`
  — `schemas/engine-api/project-load.request.schema.json`
- Response: `result = { project: UncertaintyProject, path: string }`
  — `schemas/engine-api/project-load.response.schema.json`

### `POST /v1/projects:save`

Schreibt ein Projekt als JSON-Datei.

- Request: `{ "project": UncertaintyProject, "path": string }`
  — `schemas/engine-api/project-save.request.schema.json`
- Response: `result = { path: string, bytes: number }`
  — `schemas/engine-api/project-save.response.schema.json`

## Fehlermodell

`error.code` ist stabil und maschinenlesbar. Der HTTP-Status leitet sich daraus
ab (HttpHost):

| `error.code`            | HTTP | Typischer Ausloeser |
| ----------------------- | ---- | ------------------- |
| `request.invalid_json`  | 400  | ungueltiges JSON, fehlender Body, fehlendes Pflichtfeld (z. B. `project`) |
| `export.unknown_format` | 400  | unbekanntes Report-Format |
| `reference_dir.invalid` | 400  | Referenzverzeichnis existiert nicht; auch ungueltiges Export-Zielverzeichnis |
| `profile.unknown`       | 404  | Berechnungsprofil nicht gefunden; auch nicht gefundene Projektdatei (`projects:load`) |
| `method.unknown`        | 404  | unbekannter Endpunkt/Methode |
| `project.invalid`       | 422  | Projekt strukturell unbrauchbar |
| `calculation.failed`    | 422  | Profil leer/ungueltig; sonstige `InvalidOperationException` im Rechenpfad |
| `engine.internal`       | 500  | unerwarteter Fehler |
| `io.error`              | 500  | I/O-Fehler |
| `validation.failed`     | 200  | reserviert; Validierung meldet fachliche Fehler im `report`, nicht als Transportfehler |

Geprueft und mit Beispielausgaben hinterlegt (`samples/engine-api/errors/`):

| Fall | Beispiel | `error.code` |
| ---- | -------- | ------------ |
| ungueltiges JSON | `errors/invalid-json.response.json` | `request.invalid_json` |
| fehlendes Feld (`project`) | `errors/missing-field.response.json` | `request.invalid_json` |
| unbekanntes Profil | `errors/unknown-profile.response.json` | `profile.unknown` |
| ungueltiger Pfad (`projects:load`) | `errors/invalid-path.response.json` | `profile.unknown` |
| Berechnungsfehler (leeres Profil) | `errors/calculation-error.response.json` | `calculation.failed` |

Hinweis zur Graceful Degradation: Daten-Plausibilitaetsprobleme (zu wenige
Werte, fehlende Bias-Daten, Einheiteninkonsistenz, negative Zusatzkomponenten)
fuehren **nicht** zu `calculation.failed`. Der Rechenkern erzeugt stattdessen
strukturierte Warnungen (`severity = Error/Warning/Info`) und rechnet weiter.
`calculation.failed` ist damit echten Ausnahmen vorbehalten.

## Schemata und Beispiele

- Schemata: `schemas/engine-api/` (JSON Schema 2020-12). `common.schema.json`
  ist die gemeinsame `$defs`-Quelle; die Endpunkt-Schemata referenzieren sie per
  `$ref`. Nullable-Felder sind als `anyOf[<typ>, null]` modelliert.
- Beispiele: `samples/engine-api/` (Requests und reale Engine-Antworten) sowie
  `samples/engine-api/errors/` (Fehlerantworten).
- Contract-/Snapshot-Tests: `tests/Messunsicherheit.Engine.Host.Tests/`
  (`EngineApiContractTests`, `EngineApiSnapshotTests`, `EngineApiErrorTests`).

## Bekannte API-Limitierungen (Phase 1)

1. **`profile.unknown` ist ueberladen.** Sowohl ein fehlendes Berechnungsprofil
   als auch eine fehlende **Projektdatei** (`projects:load`) liefern
   `profile.unknown` (beide aus `FileNotFoundException` abgeleitet). Ein eigener
   `io.not_found`/`project.not_found`-Code fehlt noch.
2. **Export-Zielpfad-Fehler nutzt `reference_dir.invalid`.** Ein nicht
   existierendes Export-Verzeichnis loest eine `DirectoryNotFoundException` aus,
   die generisch auf `reference_dir.invalid` gemappt wird (Name passt fachlich
   nicht zum Export).
3. **CLI One-Shot verbirgt den HTTP-Status.** Der `--cli`-Pfad gibt nur den
   JSON-Body aus. Clients muessen `error.code` (nicht den Status) auswerten.
4. **`error.details` nur im Debug-Pfad.** Im Normalbetrieb ist `details = null`;
   Typ/Stacktrace erscheinen nur ueber den internen Debug-Zweig.
5. **Keine Request-Limits/Auth.** Loopback-only ohne Authentifizierung, ohne
   Body-Groessenlimit, ohne Rate-Limiting. Fuer lokale Single-User-Nutzung
   ausgelegt, nicht fuer Mehrbenutzer-/Netzwerkbetrieb.
6. **`reportId`/`generatedAt` sind nicht deterministisch.** Bei `validate`
   wechseln diese Felder pro Lauf; Snapshot-Vergleiche normalisieren sie.
7. **`EngineServiceResponse.FromException` ist aktuell ungenutzt.** Die real
   wirksame Fehlerzuordnung liegt in `HttpHost.RunAsync`; die Hilfsmethode in
   `EngineDtos.cs` ist (noch) toter Code mit abweichender Zuordnung.
8. **Kein OpenAPI-Dokument.** Der Vertrag ist ueber JSON-Schemata + Beispiele
   beschrieben, nicht ueber eine OpenAPI/Swagger-Spezifikation.
9. **Serialisierte Projekte enthalten ein berechnetes `width`-Feld.** Die
   Domain-Typen `NumericRange`/`ConcentrationRange` haben eine nur-lesbare
   Eigenschaft `Width` (`upper - lower`), die der Serializer mit ausgibt.
   Gesendete Projekte brauchen `width` nicht; geladene/zurueckgegebene Projekte
   (`projects:load`) enthalten es. Die Schemata fuehren `width` daher als
   optionales Feld. Ein gesendetes `width` wird beim Deserialisieren ignoriert.
10. **Trace-/Explain-Strings sind kultur-sensibel.** Zahlen in
    `trace[].inputs/intermediateResults/output` und in den Explain-Werten werden
    als Strings mit der Laufzeit-Kultur formatiert. Die ausgelieferte Engine
    erzwingt `InvariantGlobalization=true` (Dezimalpunkt). Wer den Host in einem
    fremden Prozess/Kontext ohne Invariant-Kultur einbettet, erhaelt
    locale-abhaengige Trennzeichen (z. B. Dezimalkomma). Die strukturierten
    JSON-Zahlfelder (z. B. `combinedStandardUncertainty`) sind davon nicht
    betroffen.
