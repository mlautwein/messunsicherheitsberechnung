# Technische UI-Architektur: TypeScript-/Tauri-Anwendung (`ui/`)

> Reines Architektur-/Strukturdokument. **Keine** Codegenerierung, **keine**
> React-Komponenten, **keine** Tauri-Implementierung, **keine** Aenderung an
> Engine.Host. Kein Commit. Es legt die `ui/`-Projektstruktur **vor** Beginn der
> Implementierung fest.
>
> Grundlagen: Engine.Host-API v1.0 (`docs/13-engine-api.md`, schemaVersion
> `1.0`), UX-/UI-Konzept (`docs/14-ux-ui-konzept-typescript-ui.md`),
> Vertragsschemata (`schemas/engine-api/*.json`), Beispielantworten
> (`samples/engine-api/*.json`).
>
> Eiserne Invarianten (siehe §8): Der Rechenkern bleibt vollstaendig in .NET. Die
> UI rechnet nicht, formatiert keine audit-relevanten Werte neu, dupliziert keine
> Engine-Logik. Die Engine ist der einzige Wahrheitsanker.

---

## 0. Vertragsabgleich (verbindlich vor Strukturentwurf)

Die Struktur richtet sich am **realen** Vertrag aus `schemas/engine-api/common.schema.json`
aus, nicht an der vereinfachten Darstellung in Doc 14. Drei Korrekturen, die in
die Feature-Grenzen einfliessen:

1. **`precisionDataMode`** ist `Replicates | PooledGroups | Ranges` (drei Modi,
   nicht zwei). Das `precision`-Feature muss alle drei modellieren
   (`replicates[]`, `groups[]`, `ranges[]`).
2. **`biasDataMode`** ist `None | SingleReference | MultipleReferences |
   Recovery | ExternalQualityControl` (fuenf Modi). Das `bias`-Feature deckt
   alle fuenf ab; `correctionMode` ist `NoCorrection | CorrectedResult |
   MethodCorrection`.
3. **`width`** (auf `numericRange`/`concentrationRange`) ist ein **berechnetes,
   nur-lesbares** Feld. Formulare zeigen/editieren es nie; der Save-Mapper
   entfernt es (die Engine ignoriert ein gesendetes `width`).

Weitere fixe Vertragsfakten, die die Architektur tragen:

- Umschlag `EngineResponse<T>` mit `{ schemaVersion, engine, result, error }`;
  genau eines von `result`/`error` ist gesetzt. `schemaVersion` ist `const "1.0"`.
- `error.code` ist ein **geschlossenes Enum** (10 Werte): `request.invalid_json`,
  `project.invalid`, `calculation.failed`, `profile.unknown`, `validation.failed`,
  `export.unknown_format`, `io.error`, `engine.internal`, `method.unknown`,
  `reference_dir.invalid`.
- `trace[].inputs`/`intermediateResults` sind freie String-Maps (`stringMap`);
  ihre Zahlen sind **kultur-sensitive Strings** → verbatim rendern.
- `validate` liefert nicht-deterministische `reportId`/`generatedAt`
  (Limitierung Doc 13) → in Tests/Snapshots normalisieren.
- Determinismus: gleiche Projekteingabe → gleiche Rechen-/Explain-Ausgabe. Das
  ist die Grundlage der inhaltsadressierten Cache-Keys (§4).

---

## 1. Verzeichnisstruktur

Feature-Sliced-Architektur. `app/` ist der Kompositionswurzelpunkt, `pages/`
sind duenne Routen-Einstiege, `features/` tragen die Fachlogik, `components/`/
`shared/` sind feature-frei. `api/`, `stores/`, `schemas/` sind Querschnitt.

```
ui/
├── index.html
├── package.json
├── tsconfig.json                  (strict, paths-Alias @/* -> src/*)
├── vite.config.ts
├── tailwind.config.ts
├── postcss.config.js
├── components.json                (shadcn/ui Konfiguration)
├── .env.development / .env.production
├── codegen/                       (Schema -> Typen/Zod; NICHT von Hand editierte Ausgaben)
│   ├── generate.ts                (bundlet schemas/engine-api/* und ruft Generatoren)
│   ├── ref-bundle.ts              (loest cross-file $ref aus common.schema.json auf)
│   └── README.md
├── public/
├── src-tauri/                     (Tauri-Host; eigenes Anliegen, hier nur strukturell)
│   ├── tauri.conf.json            (bundle.externalBin = Engine.Host-Sidecar)
│   ├── capabilities/              (explizite IPC-Allowlist)
│   ├── icons/
│   └── src/                       (main.rs: Sidecar-Lifecycle, Port-Wahl, Health-Gate)
└── src/
    ├── app/                       (Kompositionswurzel — keine Fachlogik)
    │   ├── main.tsx               (Bootstrap, Provider-Mount)
    │   ├── App.tsx
    │   ├── router.tsx             (Routen-Definition)
    │   ├── routes.ts              (Routen-Konstanten/Pfade)
    │   ├── providers/            (QueryClientProvider, ThemeProvider, EngineProvider, ErrorBoundary)
    │   └── layout/              (LayoutShell, AppSidebar, ProjectContextBar, StatusBar, ResultRail)
    ├── pages/                     (1 Datei je Route; komponiert Feature-Views, keine Fachlogik)
    │   ├── DashboardPage.tsx
    │   ├── WizardPage.tsx
    │   ├── StammdatenPage.tsx
    │   ├── PraezisionPage.tsx
    │   ├── BiasPage.tsx
    │   ├── ErgebnisPage.tsx
    │   ├── RechenwegPage.tsx
    │   ├── ValidierungPage.tsx
    │   ├── ExportPage.tsx
    │   └── EinstellungenPage.tsx
    ├── features/                  (Fachlogik, je Feature gekapselt — §2)
    │   ├── project/
    │   │   ├── components/        (ProjectWizard, StammdatenForm, ProfileSelect, ProjectContextBar*)
    │   │   ├── hooks/             (useLoadProject, useSaveProject, useProjectDraft)
    │   │   ├── model/             (Form-Zod-Schemata, project<->form-Mapper, Selektoren)
    │   │   ├── api/               (duenne Wrapper: load/save ueber api/endpoints)
    │   │   └── index.ts           (oeffentliche Oberflaeche — einziger Importpfad)
    │   ├── precision/             (Replicates/PooledGroups/Ranges; DataTableEditor-Bindung)
    │   ├── bias/                  (5 Bias-Modi, correctionMode, Referenzen, Zusatzkomponenten)
    │   ├── calculation/          (useCalculate, Live-Calc-Orchestrierung, Result-Selektoren)
    │   ├── validation/           (useValidate, Report-Aufbereitung)
    │   ├── reports/              (useExportReport, Format/Pfad-Logik)
    │   └── settings/             (Engine-Verbindung, Locale, Theme, referenceDir)
    ├── components/                (praesentationale Primitive — KEIN Engine-Wissen)
    │   ├── ui/                    (shadcn copy-in: button, dialog, tabs, table, tooltip, …)
    │   ├── MetricCard.tsx
    │   ├── WarningPanel.tsx
    │   ├── DataTableEditor.tsx
    │   ├── CalculationTraceViewer.tsx
    │   ├── ValidationRunView.tsx
    │   ├── ReportExportPanel.tsx
    │   ├── NumberInput.tsx        (Eingabe lokalisiert, Speicherung invariant)
    │   ├── EmptyState.tsx
    │   └── EngineStatusBadge.tsx
    ├── shared/                    (querschnittliche, framework-arme Helfer)
    │   ├── lib/                   (number-format invariant<->display, cn(), envelope-Helfer, project-hash)
    │   ├── hooks/                 (useDebouncedValue, useEngineHealth, useIsTauri)
    │   ├── i18n/                  (i18next, de zuerst)
    │   ├── config/               (env, Default-Port, Timeouts, Query-Key-Faktoren)
    │   └── types/                (HAND-geschriebene App-Typen, NICHT aus der Engine)
    ├── api/                       (Engine-Transportschicht — §3)
    │   ├── engine-client.ts       (Low-Level-Transport: request<T>, Envelope-Unwrap, Retry, Timeout, Abort)
    │   ├── endpoints.ts           (typisierte Funktionen je Endpunkt)
    │   ├── engine-error.ts        (EngineError-Klasse, code->Text/Severity-Mapping)
    │   ├── transport/             (http.ts Loopback; sidecar.ts CLI-One-Shot-Fallback)
    │   └── query-keys.ts          (zentrale Query-Key-Fabrik)
    ├── stores/                    (Zustand — nur Client-/UI-State, §4)
    │   ├── project-store.ts        (der EINE In-Memory-UncertaintyProject-Entwurf + isDirty + path)
    │   ├── ui-store.ts             (Navigation, Theme, Dichte, Panel-Zustaende)
    │   └── settings-store.ts       (persistiert via Tauri-Store: Host/Port, formulaDir, referenceDir, Locale)
    ├── schemas/                   (GENERIERT + abgeleitet — read-only Quelle ist schemas/engine-api/)
    │   ├── generated/             (engine.types.ts, engine.zod.ts — Build-Ausgabe, nicht editieren)
    │   ├── forms/                 (HAND-geschriebene Form-Schemata, die generierte komponieren)
    │   └── index.ts
    └── (Unit-/Komponententests sind co-lokiert: *.test.ts(x) neben der Quelle)

ui/tests/                          (Test-Artefakte ausserhalb von src — §6)
├── e2e/                           (Playwright-Spezifikationen)
├── mocks/                         (MSW-Handler je Endpunkt)
├── fixtures/                      (importiert/spiegelt samples/engine-api/*.json)
└── setup.ts                       (Vitest-Setup, MSW-Server, RTL-Matcher)
```

**Beziehung der beiden `schemas`-Orte (wichtig, da Namensgleichheit):**
`/<repo>/schemas/engine-api/*.json` ist die **Quelle** (Vertrag). `ui/src/schemas/generated/`
ist die **Ausgabe** des Codegen-Schritts. Die Ausgabe wird nie von Hand
editiert; CI erzwingt Aktualitaet (§3.5).

**Importregeln (durch ESLint-`boundaries` erzwingbar):**
`pages → features (nur deren index.ts) → components/shared/api/stores/schemas`.
Features importieren **nie** quer in interne Pfade anderer Features. `components/`
und `shared/` importieren **nie** aus `features/`, `api/` oder `stores/`. `app/`
darf alles komponieren.

---

## 2. Feature-Grenzen

Jedes Feature kapselt: eigenen UI-/Form-Anteil, eigene Hooks, eigene
Engine-Aufrufe (ueber `api/endpoints`), eigene Model-/Mapper-Logik. Es exportiert
**nur** ueber `index.ts`. Querkoordination laeuft ueber den `project-store` oder
`app/`, nie ueber Direktimporte.

| Feature | Besitzt (State/UI) | Engine-Endpunkte | Schreibt/Liest `project-store` | Darf NICHT |
|---|---|---|---|---|
| **project** | Projekt-Metadaten, Methode/Stammdaten, `resultContext` (measuredValue, reportingLimit, decimalPlaces), Profilauswahl, Wizard, Load/Save | `projects:load`, `projects:save` | schreibt Grundgeruest; hydratisiert bei Load | Werte rechnen; Rundung/Profilregeln nachbilden |
| **precision** | `precisionData` (mode + replicates/groups/ranges), `coversWholeAnalyticalProcess`, CSV-Import | — (speist nur den Store) | schreibt `precisionData` | Mittelwert/Streuung als **Ergebnis** ausweisen (nur n=Anzahl zeigen) |
| **bias** | `biasData` (5 Modi, correctionMode, references), `additionalComponents` | — (speist nur den Store) | schreibt `biasData`, `additionalComponents` | Bias/Recovery rechnen; Mindestwertregeln hartkodieren |
| **calculation** | Live-Calc-Orchestrierung, Result-Selektoren, Warnungsaggregat, ResultRail-Daten | `calculate`, `calculate:explain` | **liest** Projekt, erzeugt nichts im Store | Result umrechnen/aufrunden; Warnungen selbst erzeugen |
| **validation** | Validierungslauf-State, Report-Aufbereitung | `validate` (+ `referenceDir`) | liest Projekt | Pass/Fail selbst bestimmen; Schwellen kennen |
| **reports** | Format-/Pfadwahl, Export-Status | `reports:export` | liest Projekt | Bericht/PDF selbst erzeugen oder rendern |
| **settings** | Engine-Verbindung, Locale, Theme, Dichte, referenceDir | `version` (Info) | — | Berechnung beeinflussen (nur Anzeige-Locale) |

**Schluesselgrenze `calculation`:** Es ist das einzige Feature, das das
Berechnungsergebnis besitzt, aber es **erzeugt** keinen Projektzustand. Alle
Eingabe-Features (`project`/`precision`/`bias`) **schreiben** in den
`project-store`; `calculation` **liest** ihn und ruft die Engine. So gibt es
einen einzigen Schreibpfad und einen einzigen Lesepfad — das loest das
God-Object der Avalonia-UI (Doc 14, S6) strukturell.

---

## 3. Engine-Client

### 3.1 Transportwahl
Primaer **HTTP-Loopback** zu einem **langlaufenden Sidecar** (Engine im
Server-Modus auf `127.0.0.1:<port>`), nicht pro Aufruf ein CLI-One-Shot. Begruendung:
weniger Prozess-Start-Overhead, `/health`-gatebar, geteilter Zustand. Der
CLI-One-Shot-Pfad (`transport/sidecar.ts`) bleibt als headless-/CI-Fallback
erhalten. Beide implementieren dasselbe `Transport`-Interface; `engine-client.ts`
ist transport-agnostisch.

### 3.2 `engine-client.ts` (Low-Level)
Eine generische Funktion:

```
request<T>(method: EngineMethod, body: unknown, opts?: RequestOptions): Promise<T>
```

Ablauf, in dieser Reihenfolge:
1. Body serialisieren (camelCase, Zahlen invariant — Eingaben sind bereits
   numerisch normalisiert, §5).
2. Transport-Call mit `AbortController` (Timeout, §3.4).
3. Antwort als `EngineResponse<unknown>` lesen.
4. **Schema-Guard:** `schemaVersion === "1.0"` pruefen; sonst
   `EngineError("engine.version_mismatch")` (clientseitiger Code, da der Vertrag
   keinen serverseitigen vorsieht).
5. Ist `error != null` → `EngineError` werfen (Transportfehler).
6. Sonst `result` zurueckgeben (Typ `T`). **Domain-Warnungen in `result.warnings`
   werden NICHT geworfen** — sie sind fachliche Befunde, kein Fehler (§3.3).

`endpoints.ts` haengt je Endpunkt einen typisierten Wrapper davor
(`calculate(project)`, `explain(project, formulaIds?)`, `validate(project, referenceDir?)`,
`exportReport(project, format, path)`, `loadProject(path)`, `saveProject(project, path)`,
`getHealth()`, `getVersion()`), Rueckgabetypen aus `schemas/generated`.

### 3.3 Fehlerbehandlung
Zwei strikt getrennte Kanaele (loest Doc 14, S10):

- **Transportfehler** → `EngineError` (geworfen, von TanStack Query/ErrorBoundary
  gefangen). Felder: `code` (Enum), `message`, `httpStatus?`, `details?`,
  `endpoint`, `severity`. `engine-error.ts` mappt `code` **kontextabhaengig** auf
  deutschen Nutzertext, da der Vertrag Codes ueberlaedt (Doc 13): `profile.unknown`
  bei `projects:load` heisst „Datei nicht gefunden", bei `calculate` „Profil
  unbekannt"; `reference_dir.invalid` bei `reports:export` heisst
  „Zielverzeichnis ungueltig". Das Mapping ist eine Tabelle `(endpoint, code) ->
  Text`.
- **Fachliche Warnungen** (`result.warnings`, `severity Info/Warning/Error`) →
  **kein** Wurf; flossen in `WarningPanel`/inline. Auch `validate` mit
  `report.status = Failed/Invalid` ist **kein** Wurf (HTTP 200).

### 3.4 Timeout-Regeln
Pro Aufruf via `AbortController`; Defaults in `shared/config`, ueberschreibbar:

| Aufruf | Timeout | Begruendung |
|---|---|---|
| `health` | 2 s | nur Liveness |
| `version` | 2 s | statisch |
| `calculate` / `explain` | 10 s | deterministisch, klein |
| `validate` | 30 s | Referenz-Suiten schwerer |
| `projects:load` / `save` | 10 s | Datei-IO |
| `reports:export` | 30 s | PDF-Erzeugung in der Engine |

Timeout → `EngineError("engine.timeout")` (clientseitig), abbruchbar.

### 3.5 Retry-Verhalten
Retry **nur** auf Transportebene (Netzwerk/Verbindung/Timeout), **nie** auf eine
von der Engine zurueckgegebene `error`-Antwort (die Engine hat dann bereits
verarbeitet — ein erneuter Versuch aendert nichts und kann bei `save`/`export`
doppelt schreiben).

- **Sichere, idempotente Reads** (`health`, `version`, `calculate`, `explain`,
  `validate`, `load`): Retry mit exponentiellem Backoff + Jitter, max. 2–3
  Versuche. Hauptzweck: Sidecar-Aufwaermfenster (`ECONNREFUSED`, R11 Doc 14).
- **Schreibende Mutationen** (`save`, `reports:export`): **kein** automatischer
  Retry bei serverseitiger Fehlerantwort; nur bei reinem Verbindungsabbruch
  *vor* Antwort ein einziger Versuch. Sonst Nutzer-getriggerter Wiederholungs-Button.
- Umsetzung: TanStack-Query-`retry`-Funktion fuer Reads; fuer Mutationen eigene,
  enge Retry-Bedingung. `health` zusaetzlich mit `refetchInterval`.

### 3.6 Typgenerierung aus JSON-Schemas
- Quelle: `schemas/engine-api/*.json`. Da Endpunktschemata cross-file auf
  `common.schema.json#/$defs/...` verweisen, **bundelt** `codegen/ref-bundle.ts`
  zuerst alle `$ref` zu einem in-memory-Dokument (z. B. via
  `@apidevtools/json-schema-ref-parser`).
- `engine.types.ts`: `json-schema-to-typescript` ueber das gebundelte Dokument →
  TS-Interfaces fuer `UncertaintyProject`, `UncertaintyResult`,
  `CalculationTraceEntry`, `CalculateResponse`, … plus Enums (`PrecisionDataMode`,
  `BiasDataMode`, `WarningSeverity`, `EngineErrorCode`).
- `engine.zod.ts`: `json-schema-to-zod` (oder gleicher Pipeline-Schritt) → Zod-
  Schemata fuer Boundary-Validierung (§5).
- Ausgabe nach `ui/src/schemas/generated/`, **read-only**. CI-Gate:
  Generator laufen lassen, `git diff --exit-code` muss leer sein; zusaetzlich
  Assertion `schemaVersion`-Konstante `=== "1.0"`. So wird Vertrags-Drift im
  Build sichtbar (R2 Doc 14).

---

## 4. State-Management

### 4.1 Zwei getrennte Welten
- **Zustand** (Client-/UI-State, synchron): der **eine** Projektentwurf und der
  UI-Zustand. Keine Engine-Antworten hier.
- **TanStack Query** (Engine-State, asynchron): alle Reads/Mutationen, mit
  Cache, Dedup, Cancellation.

### 4.2 Zustand-Stores
- `project-store`: `{ project: UncertaintyProject, path?: string, isDirty: boolean }`
  plus feingranulare Setter pro Feature (Slices: `setMethod`, `setPrecision`,
  `setBias`, `setAdditional`, `setResultContext`). Einziger Schreibpfad.
- `ui-store`: Navigation, Theme, Dichte, geoeffnete Panels, aktiver Trace-/Explain-
  Modus.
- `settings-store`: Engine-Host/Port, `formulaDir`, `referenceDir`, Anzeige-Locale,
  Default-Profil. **Persistiert** ueber den Tauri-Store (Browser-Dev: localStorage-
  Adapter).

### 4.3 Inhaltsadressierte Query-Keys (Kernidee)
Da die Engine deterministisch ist, wird der Berechnungs-Cache **inhaltsadressiert**:
der Query-Key enthaelt einen stabilen Hash des kanonischen Projekt-Payloads.

```
queryKey: ['calculate', projectHash]
projectHash = stableHash(canonicalize(project))   // width entfernt, Schluessel sortiert
```

- `canonicalize`: `width` strippen, Objekt-Schluessel sortieren, Zahlen invariant.
  (Reines Hashing fuer Cache-Zwecke — **keine** fachliche Berechnung, §8.)
- Folge: Eine Projektaenderung (debounced) erzeugt einen **neuen Key** →
  automatischer Refetch; eine Ruecknahme auf einen frueheren Zustand trifft den
  **gecachten** Key → kein erneuter Call. Das ersetzt manuelle Invalidierung fuer
  den Rechenpfad fast vollstaendig.

### 4.4 Cache-Regeln je Aufruf

| Aufruf | Key | Modell | staleTime | Anmerkung |
|---|---|---|---|---|
| `calculate` | `['calculate', projectHash]` | Query | `Infinity` | deterministisch → nie „stale" |
| `calculate:explain` | `['explain', projectHash, formulaIds]` | Query | `Infinity` | nur on demand (Rechenweg sichtbar) |
| `validate` | `['validate', projectHash, referenceDir]` | Query (manuell getriggert) | `Infinity` | `reportId`/`generatedAt` als reine Anzeige behandeln |
| `version` | `['version']` | Query | `Infinity` | pro Session fix |
| `health` | `['health']` | Query | klein + `refetchInterval` ~5 s | Liveness-Indikator |
| `load` | — | Mutation | — | bei Erfolg hydratisiert `project-store` |
| `save` | — | Mutation | — | aendert kein Ergebnis → keine Calc-Invalidierung |
| `reports:export` | — | Mutation | — | Seiteneffekt Datei; kein Auto-Retry |

`explain`/`validate` koennen **denselben** `projectHash` wiederverwenden wie
`calculate` und teilen so denselben Eingabe-Identitaetsbegriff.

### 4.5 Invalidierungsstrategie
- **Projektaenderung:** keine Invalidierung — der Key wechselt (4.3).
- **`load`:** ersetzt den Store → neuer `projectHash` → die passende Calc-Query
  laeuft fuer den neuen Key.
- **`save`:** invalidiert nichts (Ergebnis unveraendert); setzt nur `isDirty=false`.
- **Engine-Host/Port-Wechsel** (Settings): das Transportziel aendert sich →
  `queryClient.clear()` (alle Caches verwerfen), da Keys host-unabhaengig sind.
- **`formulaDir`-Wechsel:** ebenfalls vollstaendige Verwerfung, da Profile/
  Formeln sich aendern koennen (auch wenn der Projekt-Hash gleich bliebe).
- **`referenceDir`-Wechsel:** kein globales Clear noetig — `validate`-Keys
  enthalten `referenceDir` und trennen sich von selbst.
- **Manuelles „Berechnen":** `refetch()` der aktiven Calc-Query (erzwingt einen
  Call trotz Cache; Ergebnis ist deterministisch gleich, dient als bewusster
  Anstoss/Sidecar-Aufwecker).

---

## 5. Formularstrategie

### 5.1 Schichtung
- **React Hook Form** treibt jede Eingabemaske (`useForm`, `useFieldArray` fuer
  Tabellen: replicates, references, additionalComponents).
- **Zod** in zwei Rollen:
  1. `schemas/generated/engine.zod.ts` — der **Vertrags**-Validator (Boundary-
     Guard direkt vor dem Senden).
  2. `schemas/forms/*` — **HAND-geschriebene** Form-Schemata mit deutschen
     Fehlertexten, partieller Validierung waehrend des Tippens und UI-Verfeinerungen
     (`lower < upper`, Pflichtfelder). Sie **komponieren** generierte Bausteine
     (importieren `PrecisionDataMode` etc. aus `generated`), damit erlaubte
     Werte eine einzige Quelle haben.

### 5.2 Ableitung aus Engine-Contracts
- Enums/zulaessige Werte kommen **ausschliesslich** aus `generated` (keine
  hartkodierten Modus-Listen in Forms). Aendert sich der Vertrag, brechen die
  Form-Typen im Build (gewuenscht).
- Form ↔ Engine ueber **Mapper** (`features/*/model/`):
  `formValues -> projectSlice` und `project -> formValues`. Der Save-/Calc-Mapper
  entfernt `width`, normalisiert Zahlen invariant.
- **Grenze zu Domain-Warnungen:** Form-Schemata erzwingen **nie** fachliche
  Mindestmengen (z. B. „20 Praezisionswerte", „6 Bias-Werte"). Zu wenige Werte
  sind **gueltige Eingabe**; die Engine meldet sie als Warnung. Forms blockieren
  nur formal Ungueltiges (fehlende Pflichtfelder, nicht-numerisch, `lower>=upper`).

### 5.3 Zahlenbehandlung
- `NumberInput` haelt den **kanonischen numerischen** Wert; Anzeige via
  `Intl.NumberFormat` (Locale aus Settings). Dezimalkomma-Eingabe wird beim
  Parsen auf invariant normalisiert. Es werden **nie** formatierte Strings
  gespeichert oder gesendet (R1 Doc 14).

---

## 6. Teststrategie

### 6.1 Ebenen und Werkzeuge
- **Vitest + React Testing Library** — Unit/Komponenten/Integration, co-lokiert
  als `*.test.tsx`.
- **MSW** — mockt die Engine-HTTP-Endpunkte. Handler in `ui/tests/mocks/`.
- **Playwright** — End-to-End in `ui/tests/e2e/`, in zwei Varianten:
  (a) schnell, gegen MSW; (b) Vertrags-E2E, gegen ein **echtes** gestartetes
  Engine-Sidecar-Binary.

### 6.2 API-Mocks aus echten Beispielen
MSW-Handler liefern die **realen** `samples/engine-api/*.json` (inkl.
`errors/*.response.json`) als Fixtures (`ui/tests/fixtures/` spiegelt/importiert
sie). Dieselben Beispiele, gegen die die C#-Contract-Tests pruefen, treiben die
UI-Mocks — beide Seiten teilen eine Quelle. Ein kleiner Sync-Schritt (Copy/
Symlink im Pretest) haelt sie aktuell.

### 6.3 Snapshot-Regeln
- **Erlaubt:** Strukturschnappschuesse stabiler praesentationaler Komponenten.
- **Audit-Treue-Test (Pflicht):** Der `CalculationTraceViewer` rendert
  Engine-Strings **verbatim** — ein Test assertet, dass z. B.
  `"0.214087209644 mg/L"` unveraendert im DOM steht (kein Re-Format, §8).
- **Normalisierung (Pflicht):** Nicht-deterministische Felder (`reportId`,
  `generatedAt`, Zeitstempel) werden vor dem Vergleich entfernt/normalisiert —
  exakt wie die C#-Snapshot-Tests (Doc 13, Limitierung 6).
- **Locale-Test:** Ein Ergebnisfeld via `Intl` zeigt lokalisierte Ausgabe, aber
  der an die Engine gesendete Payload ist invariant (Dezimalpunkt). Beides wird
  geprueft.
- **Verboten:** Snapshots, die berechnete Werte enthalten, welche die UI selbst
  erzeugt haette (es gibt keine solchen — der Test bewacht genau das).

---

## 7. Tauri-Integration

### 7.1 Dateidialoge
`@tauri-apps/plugin-dialog` liefert **echte absolute Pfade**. Die Engine-Aufrufe
`projects:load`/`save` und `reports:export` erhalten ihren `path`-String
**ausschliesslich** aus diesem Dialog (R7 Doc 14). Im Browser-Dev (Vite ohne
Tauri) ist der Dialog nicht verfuegbar → `useIsTauri()`-Guard schaltet auf ein
Text-Pfadfeld als Entwicklungs-Fallback.

### 7.2 Exportpfade
Save-Dialog → Pfad → `reports:export` (Format `json|pdf|csv`). Nach Erfolg
`@tauri-apps/plugin-opener`: „Im Ordner zeigen" / „Oeffnen". **PDF wird nie im
Renderer erzeugt** — die UI zeigt/oeffnet nur die von der Engine geschriebene
Datei (R10 Doc 14).

### 7.3 Einstellungen
`@tauri-apps/plugin-store` persistiert den `settings-store` (Host/Port,
`formulaDir`, `referenceDir`, Locale, Theme). Browser-Dev: localStorage-Adapter
hinter derselben Schnittstelle.

### 7.4 Sidecar-Kommunikation
- `tauri.conf.json` `bundle.externalBin` = das publizierte Engine.Host-Binary
  (self-contained, aus dem bestehenden Publish-Profil).
- Beim App-Start startet die Rust-Seite das Sidecar im **HTTP-Server-Modus** auf
  einem freien Loopback-Port (oder fix 5217), mit `--formula-dir` auf die
  gebundelten `data/formulas`. Der gewaehlte Port wird der WebView via
  Tauri-State/Env mitgeteilt.
- **Health-Gate:** UI zeigt Splash/Disabled, bis `GET /health = ok`
  (Retry+Backoff, R11). **Lifecycle:** Prozess ueberwachen, Restart-Policy,
  geordnetes Beenden beim App-Exit.
- **Capabilities:** explizite Allowlist (`shell:sidecar`, `dialog`, gescopetes
  `fs`, `store`, `opener`) — kein breites `fs`/`shell`.
- CLI-One-Shot bleibt fuer CI/headless reserviert (`transport/sidecar.ts`).

---

## 8. Sicherheits-/Integritaetsregeln (architektonische Invarianten)

Diese Regeln sind nicht optional und werden durch Lint-/Review-/Test-Gates
durchgesetzt.

### 8.1 Keine Berechnungen im Frontend
Die UI erzeugt **keinen** Unsicherheitswert, keine Rundung, keine Kombination,
keine Bias-/Recovery-Groesse. Erlaubt sind ausschliesslich:
- Anzeige-Formatierung (`Intl.NumberFormat`),
- **Zaehlungen** (z. B. `n = replicates.length`, Warnungsanzahl),
- ein **Cache-Hash** ueber den Payload (nicht-fachlich).

**Praezisierung gegenueber Doc 14:** Die dort skizzierte Tabellen-Vorschau
„Mittelwert" wird **nicht** im Frontend gerechnet. Es wird nur `n` (Anzahl)
gezeigt. Soll ein Mittelwert erscheinen, stammt er aus dem Engine-Trace
(`intermediateResults.mean`), nicht aus UI-Arithmetik. Damit bleibt selbst die
Eingabe-Vorschau frei von eigener Mathematik.

### 8.2 Keine Reformatierung von Audit-Daten
`trace[]`- und Explain-Strings werden **verbatim** gerendert (keine Re-
Formatierung, kein Re-Runden, keine Locale-Umwandlung). Strukturierte JSON-
Zahlen duerfen fuer Ergebniskarten **angezeigt**-formatiert werden, aber der
kanonische Wert bleibt der der Engine. Berichte entstehen **nur** ueber
`reports:export`; die UI baut nie eigenen Audit-Inhalt zusammen.

### 8.3 Keine Duplikation von Engine-Logik
Kein Profilwissen, keine Rundungsregeln, keine Warnungs-Schwellen, keine
Validierungslogik in der UI. Erlaubte Werte (Enums) kommen nur aus
`schemas/generated`. Mindestmengen (20/6) sind **nirgends** im UI-Code hartkodiert
— sie erscheinen als Engine-Warnungen.

### 8.4 Durchsetzung
- ESLint-`boundaries`: `features/*` duerfen keine Mathematik-Utilities ausser
  `shared/lib/number-format` importieren.
- Review-Checkliste + Audit-Treue-Snapshot-Test (§6.3).
- Codegen-Gate (§3.6): Enums/Typen nur generiert, keine Handkopien.

---

## 9. Implementierungsreihenfolge der ersten React-Seiten

Vertikale Schnitte, jeder de-riskt den naechsten. Transport zuerst, dann der
Lesepfad, dann der Schreibpfad, dann Audit, zuletzt der Assistent.

1. **LayoutShell + StatusBar (EngineStatusBadge).** Beweist Transport + Sidecar:
   `GET /health` + `GET /version` sichtbar. Keine Fachdaten. (Engine:
   `health`/`version`.)
2. **DashboardPage (Skelett).** Read-only Karten (Health/Version), `EmptyState`
   fuer „kein Projekt". Verankert die IA.
3. **StammdatenPage + `project-store` + Load/Save.** Bringt ein Projekt in den
   Speicher (`projects:load`/`save` ueber Tauri-Dialog), erstes Formular
   (RHF+Zod), `ProfileSelect`. Ab hier existiert ein editierbarer Entwurf.
4. **PraezisionPage + BiasPage (`DataTableEditor`).** Fuellen
   `precisionData`/`biasData`/`additionalComponents`. Erster echter Tabellen-
   Editor; noch ohne Ergebnis.
5. **calculation-Verdrahtung → ResultRail + ErgebnisPage.** Erster `calculate`-
   Aufruf, inhaltsadressierter Cache, `MetricCard`, **`WarningPanel`**. Hier wird
   die Live-Rueckkopplung (Doc 14, S7) und die Warnungs-Sichtbarkeit (S3) real.
6. **RechenwegPage (`CalculationTraceViewer`).** `trace` + `calculate:explain`,
   verbatim. Der Audit-Kern wird sichtbar (S8).
7. **ValidierungPage + ExportPage.** `validate` (optional `referenceDir`),
   `reports:export` mit Tauri-Dialog + Oeffnen.
8. **WizardPage (`ProjectWizard`).** Zuletzt, weil er die bereits gebauten
   Formulare/Mapper nur orchestriert (Erst-Setup-Fluss).

**Begruendung der Reihenfolge:** Schritt 1–2 beweisen, dass die Engine erreichbar
ist, bevor Fachlogik entsteht. 3–4 etablieren den **einen** Schreibpfad in den
Store. 5 schliesst den Kreis zum **einen** Lesepfad (Engine-Ergebnis). 6–7 fuegen
die Audit-/Ausgabesicht hinzu. Der Wizard kommt zuletzt, da er Komposition
vorhandener Teile ist, kein neues Fundament.

---

## 10. Zusammenfassung

- **Struktur:** Feature-Sliced unter `ui/src/` mit klaren Importgrenzen;
  generierte Vertragstypen unter `src/schemas/generated/` (Quelle bleibt
  `schemas/engine-api/`).
- **Feature-Grenzen:** ein Schreibpfad (`project`/`precision`/`bias` →
  `project-store`), ein Lesepfad (`calculation` liest, ruft Engine). Loest das
  Avalonia-God-Object strukturell.
- **Engine-Client:** transport-agnostisch, Envelope-Unwrap, getrennte Kanaele
  fuer Transportfehler vs. Warnungen, kontextabhaengiges Code-Mapping,
  abgestufte Timeouts, Retry nur auf Transportebene, Typen generiert.
- **State:** Zustand (Client) + TanStack Query (Engine) mit **inhaltsadressierten**
  Cache-Keys statt manueller Invalidierung.
- **Forms:** RHF + Zod, Vertrag aus `generated` abgeleitet, Domain-Warnungen
  nie als Form-Fehler.
- **Tests:** Vitest/RTL + MSW (Fixtures = echte Samples) + Playwright; Audit-
  Treue- und Locale-Snapshots; Normalisierung nicht-deterministischer Felder.
- **Tauri:** echte Pfade nur via Dialog, Settings via Store, Engine als
  HTTP-Server-Sidecar mit Health-Gate und Lifecycle.
- **Sicherheit:** keine UI-Berechnung (inkl. korrigierter Vorschau-Regel), keine
  Reformatierung von Audit-Daten, keine Logik-Duplikation — durch Lint/Test/CI
  durchgesetzt.
- **Reihenfolge:** Transport → Dashboard → Stammdaten/IO → Daten-Editoren →
  Berechnung/Ergebnis → Rechenweg → Validierung/Export → Wizard.
