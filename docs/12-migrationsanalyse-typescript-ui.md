# Migrationsanalyse: TypeScript-/React-UI auf bestehendem C#/.NET-Rechenkern

> Reine technische Analyse. Keine Codeaenderungen, keine Migration, keine
> Commits. Pfad: `docs/12-migrationsanalyse-typescript-ui.md`.

Ausgangslage am `main` (Commit `cd42724`):

- Rechenkern-Schichten `Messunsicherheit.Domain` (Models, Formulas, Services)
  und `Messunsicherheit.Application` (Ports, UseCases, Validation, Reports,
  Explanation) sind entkoppelt von der UI.
- Persistenz/IO in `Messunsicherheit.Infrastructure` (SQLite, JSON, Reports
  als JSON/PDF/CSV, CSV-Import, Validation-Schema, Formula-Library).
- Bestehende UI in `Messunsicherheit.Desktop` ist **Avalonia 11.1.3** mit
  klassischem MVVM (9 `Views/*.axaml`, 9 `ViewModels/Pages/*ViewModel.cs`,
  zentrales `ProjectWorkspaceViewModel`).
- Aktuelles Avalonia-Publish-Profil: self-contained, single-file,
  `win-x64`, `IncludeNativeLibrariesForSelfExtract` (siehe
  `src/Messunsicherheit.Desktop/Messunsicherheit.Desktop.csproj`).
- Validierungs- und Audit-Trail-Pfad: ueber `AuditReportBuilder` und
  `ValidationRunner`/`ReferenceValidationRunner`, JSON- und PDF-Export.

---

## 1. Welche Teile des aktuellen Avalonia-Projekts ersetzt werden

Das gesamte Projekt `src/Messunsicherheit.Desktop/` ist durch die neue
TS-UI ersetzbar. Aufschluesselung:

| Schicht | Datei / Verzeichnis | Rolle | Migrationsziel |
|---|---|---|---|
| Boot | `Program.cs` | Avalonia-Start, Application-Lifetime | **entfaellt** (Tauri/Electron starten die UI) |
| App-Shell | `App.axaml`, `App.axaml.cs` | Avalonia-Application, ServiceProvider | **entfaellt** |
| Window | `MainWindow.axaml`, `MainWindow.axaml.cs` | Hauptfenster + Navigation | **entfaellt** (Routing in React) |
| Views (9) | `Views/*.axaml` + `.axaml.cs` | UI pro Page (Start, NewProject, MethodMasterData, InputData, Calculation, CalculationTrace, Validation, ReportExport, SettingsFormulaSources) | **ersetzt** durch TS/React-Komponenten |
| ViewModels (Pages) | `ViewModels/Pages/*ViewModel.cs` | State + Commands pro Page | **ersetzt** durch React-Hooks/State (Zustand) |
| ViewModels (Core) | `ViewModels/ViewModelBase.cs`, `RelayCommand.cs`, `NavigationItemViewModel.cs`, `ProjectListItemViewModel.cs` | MVVM-Infrastruktur | **entfaellt** |
| Workspace | `ViewModels/ProjectWorkspaceViewModel.cs` (~407 Zeilen) | Orchestrierung: Projekt laden/speichern, Berechnung, Validierung, alle Report-Exporte | **ersetzt** durch einen schmalen TS-Client, der die Engine ueber JSON/IPC ruft |
| Storage-Adapter | `Services/DesktopStorageService.cs`, `Services/DesktopStorageSettings.cs` | Pfade, AppDataDir, Settings-Datei | **teilersetzt** (Settings koennen in der UI bleiben; Projektdatei-Pfade ueber Engine) |

`Messunsicherheit.Desktop.csproj` (Avalonia, Themes, Fonts, Inter) wird
vollstaendig obsolet. Die `data/formulas/*` und `samples/*` werden **nicht
mehr in das UI-Bundle gelinkt**, sondern von der Engine ausgeliefert (s. u.).

## 2. Welche C#-Projekte unveraendert bleiben

Vollumfaenglich zu erhalten:

- `src/Messunsicherheit.Domain/` — `UncertaintyCalculator`,
  `Statistics`, `FormulaExecution`, `IUncertaintyFormulaSet`,
  `CalculationTraceEntry`, `FormulaModels`, alle Domain-Modelle. Hier liegt
  der audit-relevante Rechenkern; keinerlei Aenderungen, weder API noch
  Semantik.
- `src/Messunsicherheit.Application/` — UseCases (`CalculateUncertaintyUseCase`),
  Ports (`IProjectRepository`, `ICalculationProfileRepository`, `IReportExporter`),
  Validation (`ValidationRunner`, `ReferenceValidationRunner`,
  `ValidationSchemaValidator`, Models, `ReferenceDataStatusJsonConverter`),
  Reports (`AuditReport`, `AuditReportBuilder`), Explanation.
- `src/Messunsicherheit.Infrastructure/` — JSON-/SQLite-Repositories,
  `FileCalculationProfileRepository`, CSV-Importer,
  alle `*AuditReportExporter` (JSON/PDF/CSV),
  `ReferenceValidationRepository`, `ReferenceValidationReportExporter`,
  `JsonValidationReportExporter`, `JsonValidationCaseRepository`,
  `JsonSerialization`.

Erlaubte, **additive** Aenderungen in diesen Projekten:

- Neue Ports/UseCases, sofern die bestehenden Schnittstellen erhalten
  bleiben (z. B. eine `IEngineHost`-Schnittstelle, die Load/Save/Calculate/
  Validate/Export kapselt).
- Neuer `EngineHost`-Adapter (in `Application` oder einer neuen
  `Engine.Host`-Assembly), der die bestehenden UseCases/Repositories
  aufruft und JSON nach aussen reicht.
- Keine Aenderung an `UncertaintyCalculator`, keine Aenderung an
  Rechenformeln, keine Schema-/Profilaenderung.

Test-Suites (`tests/Messunsicherheit.Domain.Tests/`,
`tests/Messunsicherheit.Application.Tests/`) bleiben unveraendert;
`ReferenceValidationTests` ist die eiserne Referenz und muss ohne
Aenderung an `Messunsicherheit.Desktop` weiter gruen laufen.

## 3. Stabile JSON-Schnittstelle (Engine-API)

Alle Endpunkte sind reine JSON-IO-Operationen ueber stdin/stdout (CLI) oder
loopback-HTTP/IPC. Format: UTF-8, `PropertyNamingPolicy = camelCase`,
`JsonStringEnumConverter` analog zur bestehenden `JsonSerialization`.
Jeder Endpunkt liefert bei Erfolg ein typisiertes JSON-Objekt; bei Fehler
ein einheitliches Fehlerobjekt (kein Stacktrace nach aussen).

### 3.1 Geraeustversionierung

```json
{ "schemaVersion": "1.0", "engine": { "name": "Messunsicherheit", "version": "1.0.0" } }
```

### 3.2 Projekt laden — `POST /v1/projects:load`

Request: `{ "path": "…/project.json" }`
Response: `UncertaintyProject` (siehe `Domain/Models/UncertaintyProject.cs`),
            zusaetzlich `meta` mit `loadedAt`, `path`, `schemaVersion`.
Fehler: `{ "code": "project.not_found" | "project.invalid" | "io.error",
           "message": "…", "details": {…} }`.

### 3.3 Projekt speichern — `POST /v1/projects:save`

Request: `{ "project": UncertaintyProject, "path": "…/project.json" }`
Response: `{ "path": "…", "savedAt": "ISO-8601", "bytes": 12345 }`.
Optionaler Schalter `"format": "json|sqlite"`, Default `json` (bestehendes
`JsonProjectRepository`-Format, rueckwaertskompatibel).

### 3.4 Berechnung ausfuehren — `POST /v1/calculate`

Request: `{ "project": UncertaintyProject, "profileId": "iso-11352-2025" }`
Response: `UncertaintyResult` + `CalculationTrace` (analog `UncertaintyResult.cs`
            und `CalculationTraceEntry`). Wichtig: alle Zahlen als JSON-Number
            (double), Kultur-invariant (`.` als Dezimaltrenner), `NaN`/`Infinity`
            niemals. Locale-Unabhaengigkeit ist explizit getestet
            (Rechenkern-Prinzip).
Fehler: `{ "code": "validation.missing_field" | "profile.unknown" | "calculation.failed" }`.

### 3.5 Rechenweg abrufen — `POST /v1/calculate:explain`

Request: identisch mit 3.4.
Response: `CalculationExplanation`-Struktur (siehe
            `Application/Explanation/CalculationExplanationModels.cs`),
            also Schritt-fuer-Schritt-Trace inkl. Formel-IDs, Zwischenwerte,
            Rundung. Die UI rendert dies als Rechenweg-Ansicht.
Idempotent zu 3.4; gleiches Eingabe-Format, andere Ausgabe-Sicht.

### 3.6 Validierung ausfuehren — `POST /v1/validate`

Request: `{ "project": UncertaintyProject }` (fuehrt die
            `ValidationRunner`-Logik aus, die schon heute die internen
            `ValidationCase`-Sets gegen den Rechenkern laufen laesst).
            Plus optional: `{ "referenceDir": "…/samples/reference-validation" }`,
            um die bestehenden `ReferenceValidationRepository`-Sets
            mitlaufen zu lassen (Dummy + Public Reference Nordtest +
            hand-berechnet hc-01..hc-04).
Response: `ValidationRunResult` (Cases + Intermediate/FinalResults +
            expected/actual/passed je Wert), aggregiert zu
            `ReferenceValidationReport`-kompatibler Struktur.
Fehler: Schema-/Deserialisierungsfehler werden mit Status `Invalid`
        gemeldet, niemals 500.

### 3.7 Bericht exportieren — `POST /v1/reports:export`

Request: `{ "result": UncertaintyResult, "explanation": … , "format": "pdf|json|csv", "path": "…/out.pdf" }`
Response: `{ "path": "…", "format": "pdf|json|csv", "bytes": 12345, "schemaVersion": "1.0" }`.
Wichtig: PDF-Erzeugung erfolgt weiterhin in `Infrastructure.Reports`
(`PdfAuditReportExporter`, `TextPdf`); die UI bekommt nur den Pfad/die
Bytes zurueck. Format-IDs sind identisch zur bestehenden
`IReportExporter`-Schnittstelle (PDF/JSON/CSV-Audit), plus
`ReferenceValidationReportExporter` als `format: "reference-validation"`.

### 3.8 Schema- und Versionsgarantien

- `schemaVersion` ist in jedem Response top-level. Bei major mismatch
  lehnt die Engine mit `code: "engine.version_mismatch"` ab.
- Bestehendes JSON-Projektformat (`JsonProjectRepository` /
  `SqliteProjectRepository`) bleibt ohne Aenderung; Pflicht: alle
  Rechenkern-Ausgaben muessen bit-identisch mit der heutigen
  `JsonSerialization` sein (gleiche Property-Reihenfolge, gleiche
  Enum-Casing-Regel PascalCase fuer Enum-Werte, Kebab-Case nur fuer
  `ReferenceDataStatus`).
- Idempotenz: `load`/`save`/`calculate`/`explain`/`validate`/`export` sind
  deterministisch. Gleiche Eingabe -> gleiche Bytes.

## 4. Tauri vs. Electron fuer portable Windows-App

Vergleichspunkte entlang der hiesigen Anforderungen (Windows-portable
single-file, Audit-trail-pflichtig, geringe Paketgroesse, gute
TS-/React-Integration, langfristige Wartbarkeit):

| Kriterium | Tauri 2.x | Electron 32+ |
|---|---|---|
| Render-Engine | System-WebView (Edge WebView2 unter Windows) | Chromium (mitgeliefert) |
| Bundle-Groesse Windows-x64 | ~3-8 MB (App) + WebView2-Laufzeit | ~150-200 MB (Chromium komplett) |
| Speicherbedarf zur Laufzeit | typ. 50-100 MB | typ. 150-300 MB |
| Sicherheitsmodell | explizite IPC-Whitelist (`capabilities`), kein Node im Renderer, sandboxed WebView | Node im Renderer (Konfiguration noetig), sandbox-Optionen |
| Native Sidecars | ja, Binary-Sidecar mit stdin/stdout oder HTTP | ja, ueber `child_process` |
| TS/React-Story | sehr gut (Vite, React-Plugin) | sehr gut (Vite/Webpack, React-Plugin) |
| Code-Signing (Windows) | eingebaut, MSI/NSIS-Installer | eingebaut, Squirrel/MSI |
| PDF-Druck im Renderer | nur ueber WebView-Dialog oder Engine | wie Tauri |
| Lizenz | MIT/Apache-2.0 (Tauri Core) | MIT |
| Produktive Reife | 2.x seit Oktober 2024 stabil; im produktiven Einsatz | seit 2013, sehr reif |
| **Edge-WebView2-Voraussetzung** | **ja** — auf Windows 11 standardmaessig, auf Windows 10 muss WebView2-Runtime installiert sein (bei 10 von Microsoft vorinstalliert ab 2022; ~99 % Coverage auf Audit-zielgruppen) | nein |
| Audit-/PDF-Repro-Druckpfad | Sidecar-Prozess (C#-Engine) erzeugt PDF; UI oeffnet/zeigt es | identisch |

Beurteilung:

- **Tauri ist zu bevorzugen**, wenn die Windows-10-Audit-Zielgruppe WebView2
  voraussetzen darf (Realitaet 2026: ja, MS-Anforderung fuer
  Audit-Tools/`dotnet 8` ist ohnehin WebView2-Stand).
- **Electron** ist die Alternative, wenn die Engine nicht als Sidecar
  mitgeliefert werden soll (Electron kann die C#-Engine ueber `child_process`
  starten, identische Sidecar-Architektur ist moeglich) und eine
  maximale Plattformunabhaengigkeit verlangt wird.
- Beide loesen das PDF/Audit-Trail-Problem gleich: PDF wird von der
  C#-Engine erzeugt, der Renderer zeigt es ueber ein Webview/iframe
  bzw. oeffnet es extern.

## 5. Migrationsplan in Phasen

Annahme: keine Codeaenderung am Rechenkern, schrittweise Ablösung der
Avalonia-UI. Jede Phase liefert ein lauffaehiges Artefakt; Rechenkern
bleibt der Wahrheitsanker, Avalonia bleibt zunaechst Default.

### Phase 0 — Vorbereitung (1 Sprint)

- JSON-Schema-Definition fuer die Engine-API (siehe §3) als
  `schemas/engine-api.schema.json` (request/response).
- `Messunsicherheit.Engine.Host` (neue C#-Assembly,
  netstandard/net8.0): wrappt die bestehenden UseCases/Repositories und
  exponiert sie ueber ASP.NET-Core-`WebApplication` (loopback, fixe
  Portbindung oder Named Pipe) **und** ueber einen CLI-Modus
  (stdin/stdout, JSONL-Requests mit Correlation-ID).
- Bestehende Avalonia-UI und neue TS-UI koexistieren nicht; Avalonia
  bleibt Default, bis Phase 3 abgeschlossen ist.
- Tests: bestehende `Domain.Tests` + `Application.Tests` weiterhin gruen;
  zusaetzlich `Engine.Host.Tests` (Schnittstellenvertrag,
  JSON-IO-Idempotenz, Schema-Validierung, Locale-Independence).

### Phase 1 — Engine isolieren (1 Sprint)

- `Engine.Host` wird in einem eigenen Sidecar-Pfad ausgeliefert
  (`dotnet publish … -r win-x64 --self-contained`). Identische Bytes
  zur spaeteren Tauri-/Electron-Bundling-Stelle.
- Avalonia-Desktop bindet optional bereits die Engine ueber HTTP
  (loopback) statt direkter Referenz, **hinter einem Feature-Flag**, um
  Pfad-Konvergenz zu pruefen. Default bleibt Direkt-Referenz.
- Audit-Trail-End-to-End: `ProjectWorkspaceViewModel` -> Engine.Host ->
  bestehende `*AuditReportExporter` -> Datei auf Platte. Pflicht:
  Byte-Gleichheit der Reports zu vorher.

### Phase 2 — Tauri-/Electron-UI parallel (2-3 Sprints)

- Neues Repo-Top-Level `ui/` (TypeScript + React + Vite), getrennte
  Build/CI-Pipeline. Routen, Komponenten, Forms orientieren sich an
  den 9 Avalonia-Pages (1:1 Funktionsumfang, kein neues Feature).
- IPC-Adapter (`ui/src/engine-client.ts`): typsicherer TS-Client gegen
  die Engine-API aus Phase 1.
- Tauri- (`src-tauri/`) bzw. Electron- (`electron/`)-Host: startet die
  Engine als Sidecar, kapselt sie als einzige Quelle der Wahrheit.
- CI: `ui/` baut in headless-Modus, IPC-Mock-Tests gegen die
  Engine-API, Snapshot-Tests der Reports.

### Phase 3 — Avalonia-Stilllegung (1 Sprint)

- Avalonia-Projekt wird als Legacy markiert; ein In-App-Banner
  (Tauri/Electron) verweist auf den Migrationsstand. Default-Launch
  wird auf die neue UI umgestellt.
- Feature-Parity-Checkliste pro Avalonia-Page (Input-Validierung,
  Rechenweg-Rendering, Validierungs-Report-Anzeige,
  Report-Export-Dialog, Storage-Pfade) ist Voraussetzung fuer Cutover.
- Avalonia-Code bleibt im Repo (Read-only), bis der naechste RC
  erfolgt ist.

### Phase 4 — Bereinigung (1 Sprint)

- Entfernen der Avalonia-Assembly, ViewModels, Storage-Adapter.
- Vereinheitlichung der CI auf Tauri/Electron-Pipeline.
- Build-Groessen-Vergleich (vorher Avalonia self-contained ~46 MB,
  nachher Tauri ~5-8 MB + Engine-Sidecar).

## 6. Risikobewertung

| Risiko | Eintrittswahrscheinlichkeit | Auswirkung | Mitigation |
|---|---|---|---|
| **JSON-IO-Drift** (Engine liefert nicht bit-identische Reports/Projekte) | mittel | hoch — Audit-Trail invalidierbar | Pflicht: `Engine.Host.Tests` mit Byte-Snapshot-Tests gegen aktuelle `*ReportExporter`-Outputs vor Migration; Rechenkern unveraendert. |
| **WebView2-Abhaengigkeit (Tauri)** | gering | mittel — Installationshass bei alten Windows-10-Images | Setup-Hinweis im Installer, Bootstrap-Download-Link als Fallback; alternativ Electron. |
| **Schema-Versionierung kippt** | gering | mittel | `schemaVersion` in jedem Response, `engine.version_mismatch` Error; SemVer, major bump bei Inkompatibilitaet. |
| **Locale-/Kultur-Bug** (Zahlenformat) | gering | hoch — Audit-untauglich | Engine-IO ist `CultureInfo.Invariant`; Tests verifizieren `.` als Dezimaltrenner; UI formatiert kultur-spezifisch erst bei Anzeige. |
| **Audit-Trail-Substitution** (UI baut eigene Reports zusammen) | mittel | hoch | Nur Engine erzeugt Reports. UI nimmt `path`/`bytes` entgegen und rendert/oeffnet, generiert **keine** eigenen Audit-Inhalte. |
| **Validierungs-Pfad-Drift** (`ReferenceValidationTests` bricht) | mittel | hoch | Tests laufen weiterhin gegen `CalculateUncertaintyUseCase` direkt, ohne UI. Phase-0/1 fuegt zusaetzliche API-Endpoint-Tests hinzu, die die bestehenden Ergebnisse 1:1 pruefen. |
| **Sidecar-Lifecycle** (Engine startet, haengt, exit codes) | mittel | mittel | Tauri/Electron ueberwachen Prozess; Restart-Policy; IPC-Ping/`/health` Endpoint. |
| **Persistenz-Pfad-Inkompatibilitaet** | mittel | mittel | Bestehendes `JsonProjectRepository`-Format bleibt Default; UI uebergibt `path`, Engine liest/schreibt; keine Pfad-Migration noetig. |
| **Neue PDF-Engine** (z. B. Webview-Druck statt C#-PDF) | gering | hoch | PDF-Generierung **muss** in `Infrastructure.Reports` bleiben; UI rendert nur, druckt nicht. |
| **Build-Groessen-Explosion** (Electron) | gering | gering | Wenn gewaehlt, akzeptiert; Tauri bevorzugt. |
| **Release-/Installer-Disziplin** (Code-Signing, Auto-Update) | mittel | mittel | Eigenes CI-Target fuer `tauri build`/`electron-builder`; bestehende `PublishProfiles` wiederverwenden. |

## 7. Empfehlung

- **Reihenfolge**: Rechenkern bleibt **unveraendert**. Die Avalonia-UI wird
  hinter einer duennen, stabilen JSON-Engine-API eingekapselt
  (Phase 1). Erst danach wird die TS/React-UI daneben aufgebaut
  (Phase 2). Avalonia wird erst nach Feature-Parity-Checkliste
  stillgelegt (Phase 3).
- **Desktop-Verpackung**: **Tauri 2.x** ist die praeferierte Wahl, sofern
  die Audit-Zielgruppe Windows 10+ mit WebView2 als gegeben angenommen
  werden darf (2026: in der Praxis ja). **Electron** ist die Alternative,
  wenn maximale Plattformunabhaengigkeit verlangt wird; er ist
  groesser und schwerer, aber aequivalent in der Sidecar-Architektur.
- **Schnittstelle**: eine einzige, versionierte JSON-API (siehe §3) ist
  ausreichend; HTTP-loopback **und** stdin/stdout-CLI fuer CI/Tests.
  Dadurch kann die TS-UI lokal und die CI-Validierung headless ohne
  UI dieselbe Engine benutzen.
- **Validierung**: bestehende `ReferenceValidationTests` bleiben der
  Wahrheitsanker; Phase 0/1 ergaenzen Endpoint-Tests, die
  byte-/wertgleich zu den heutigen `*AuditReportExporter`-Outputs sind.
- **Audit-Trail**: PDF-Erzeugung bleibt in `Infrastructure.Reports`.
  Die UI ist eine **reine** Anzeige-/Eingabeschicht. Dies ist die
  wichtigste Designregel der Migration.
- **Release-Disziplin**: jeder Phase-Cutover erzeugt einen eigenen RC;
  Avalonia-Code bleibt bis Phase 3 als Legacy im Repo, damit ein
  Rollback ohne Rebuild moeglich ist.
- **Kurzfassung**: Engine isolieren (Phase 0-1) -> TS/UI parallel
  (Phase 2) -> Avalonia-Cutover (Phase 3) -> Cleanup (Phase 4).
  Tauri statt Electron, sofern WebView2 akzeptabel.
