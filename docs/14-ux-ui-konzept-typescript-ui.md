# UX-/UI-Konzept: TypeScript-/React-/Tauri-Oberflaeche

> Reines Konzept. **Keine** Aenderung an Rechenkern, Application-UseCases oder
> Engine.Host-API. Keine Implementierung, kein Commit. Dieses Dokument plant die
> neue Anzeige-/Eingabeschicht **gegen den bestehenden Vertrag** aus
> `docs/13-engine-api.md` (schemaVersion `1.0`). Die Migrations- und
> Verpackungsentscheidung (Tauri statt Electron, Engine als Sidecar) ist in
> `docs/12-migrationsanalyse-typescript-ui.md` getroffen und wird hier nicht
> erneut aufgerollt, sondern vorausgesetzt.
>
> Leitprinzip (uebernommen aus der Migrationsanalyse): **die UI ist eine reine
> Anzeige-/Eingabeschicht. Sie rechnet nicht, sie formatiert keine
> audit-relevanten Zahlen neu, sie baut keine Berichte selbst.** Wahrheitsanker
> bleibt die Engine.

---

## 0. Geltungsbereich und Bezug zur Engine

Jeder Screen ist genau einem oder wenigen Engine-Endpunkten zugeordnet. Die UI
haelt **einen** In-Memory-Zustand `UncertaintyProject` und schickt ihn an die
Engine; alle Ergebnisse, Warnungen, Trace- und Validierungsdaten kommen
ausschliesslich zurueck.

| UI-Bereich            | Engine-Endpunkt(e)                                  | Richtung |
| --------------------- | --------------------------------------------------- | -------- |
| Dashboard             | `GET /health`, `GET /version`, `projects:load`      | lesen    |
| Projekt-Assistent     | (lokal) -> `projects:save`, `calculate` (Vorschau)  | schreiben/lesen |
| Stammdaten            | (lokal am Projekt) -> debounced `calculate`         | schreiben/lesen |
| Praezisionsdaten      | (lokal am Projekt) -> debounced `calculate`         | schreiben/lesen |
| Bias-/Referenzdaten   | (lokal am Projekt) -> debounced `calculate`         | schreiben/lesen |
| Berechnung            | `POST /v1/calculate`                                | lesen    |
| Ergebnisuebersicht    | (liest `calculate`-Antwort)                         | lesen    |
| Rechenweg/Audit-Trail | `POST /v1/calculate:explain` (+ `trace` aus calc)   | lesen    |
| Validierung           | `POST /v1/validate` (optional `referenceDir`)       | lesen    |
| Export/Bericht        | `POST /v1/reports:export`                           | schreiben |
| Einstellungen         | `GET /version`, lokale Settings, `formula-dir`/Port | beides   |

Wichtig fuer das Design:

- **Genau ein** `result`/`error` pro Antwort (`EngineResponse<T>`). Der Client
  unterscheidet Transportfehler (`error.code`) von **fachlichen Warnungen**
  (`result.warnings`, `severity = Error/Warning/Info`). Das ist die zentrale
  UX-Unterscheidung, die die Avalonia-UI heute nicht macht (s. u.).
- Fachlich nicht bestandene Validierung ist **kein** Fehler: HTTP `200`,
  `report.status = Failed/Invalid`. Die UI rendert das als Befund, nicht als
  Absturz.
- Zahlen in `trace[]` und Explain-Werten sind **kultur-sensitive Strings** (die
  Engine erzwingt invariant, Dezimalpunkt). Die UI rendert sie **verbatim** und
  formatiert sie **nicht** neu. Strukturierte JSON-Zahlfelder (`combinedStandard-
  Uncertainty` usw.) darf die UI fuer die Anzeige lokalisieren.

---

## 1. Analyse der bestehenden Avalonia-UI und ihrer Schwaechen

Bestand: Avalonia 11.1.3, klassisches MVVM, 9 Views/9 Page-ViewModels, ein
zentrales `ProjectWorkspaceViewModel` (~407 Zeilen), an das praktisch jede View
bindet (`{Binding Workspace.*}`). Belege aus dem Code:

- `MethodMasterDataView.axaml`: flaches `Grid` aus `TextBox`-Feldern, jeweils
  direkt an `Workspace.MethodName`, `Workspace.RangeLower` etc. gebunden.
- `InputDataView.axaml`: Praezisionswerte als **mehrzeiliger Freitext** in einer
  `TextBox` (`Workspace.PrecisionValues`); Zusatzkomponenten als Textfeld
  `"Name=Value; Name=Value"` (`Workspace.AdditionalComponentsText`).
- `MainWindow.axaml`: Navigation = flache `ListBox` aus 9 Eintraegen; eine feste
  `Status`-Zeile am unteren Rand fuer alle Meldungen.
- `ValidationView.axaml`: Ergebnisse als `ListBox` aus Text-Bloecken.

### Schwaechen (priorisiert)

| # | Schwaeche | Beleg | Auswirkung |
|---|-----------|-------|------------|
| S1 | **Freitext-Dateneingabe** statt Tabellen. Messwerte und Zusatzkomponenten werden als String getippt und geparst. | `InputDataView.axaml:9,22` | Tippfehler, kein Einheitenbezug pro Zeile, keine Inline-Validierung, schlechte Wiederholbarkeit/Audit-Spur. |
| S2 | **Flache 9-Punkt-Navigation** ohne Gruppierung/Reihenfolge. | `MainWindow.axaml:53` | Der eigentliche Workflow (Methode -> Daten -> Rechnen -> Pruefen -> Export) ist nicht ablesbar; Neulinge verlieren sich. |
| S3 | **Warnungen nur als einzeilige Statusleiste.** Die `severity`-gestaffelten Domain-Warnungen (Kernprodukt eines Audit-Tools) werden zu einem String degradiert. | `MainWindow.axaml:77` | Pruefrelevante Hinweise ("4 Werte, Profil fordert 20") sind nicht sicht-/klickbar, nicht feld-/schrittbezogen. |
| S4 | **Kein Dashboard / keine Statusuebersicht.** Start fuehrt direkt in die Projektliste. | Pages | Kein "auf-einen-Blick"-Status (Ergebnis, Warnungsanzahl, Validierungsstand, Engine-Health). |
| S5 | **Kein gefuehrter Projekt-Assistent.** Neues Projekt = einzelnes Formular. | `NewProjectView` | Erst-Setup einer Methode (Profil, Einheit, Bereiche) ist ungefuehrt und fehleranfaellig. |
| S6 | **God-Object `ProjectWorkspaceViewModel`.** Orchestriert Laden/Speichern/Rechnen/Validieren/alle Exporte; jede View haengt daran. | Doc 12, §1 | Schwer testbar, schwer erweiterbar, jede Aenderung beruehrt alles. |
| S7 | **Keine Live-Rueckkopplung.** Berechnung ist eine separate Seite/Command; Ergebnis aktualisiert sich nicht beim Editieren. | Pages | Nutzer pendeln zwischen Eingabe und Ergebnis; Plausibilitaet wird spaet sichtbar. |
| S8 | **Audit-Trail/Rechenweg zweitrangig.** Die Trace-Ansicht ist eine von neun gleichrangigen Seiten, obwohl Nachvollziehbarkeit der Produktzweck ist. | Pages | Der wichtigste Inhalt ist nicht prominent. |
| S9 | **Kein Designsystem.** Hartkodierte Hex-Farben, kein Token-System, kein Dark-Mode, keine Dichte-Steuerung. | `MainWindow.axaml:44,76` | Inkonsistent, nicht modern, schlecht pflegbar. |
| S10 | **Input-Validierung und Domain-Warnungen vermischt.** Es gibt keine getrennte Ebene fuer "Eingabe formal ungueltig" vs. "fachlich auffaellig". | — | Nutzer kann Form-Fehler nicht von Engine-Befunden unterscheiden. |

Die neue UI adressiert S1–S10 gezielt (Querverweise in §3/§4).

---

## 2. Neue Informationsarchitektur

Statt 9 gleichrangiger Eintraege: **vier Gruppen entlang des Arbeitsflusses**,
plus systemnahe Bereiche. Projekt-zentriert — alles bezieht sich auf das eine
offene Projekt.

```
Messunsicherheit (App)
│
├── 🏠 Dashboard ......................... Einstieg, Status, zuletzt geoeffnet
│
├── PROJEKT  (Eingabe — schreibt ins UncertaintyProject)
│   ├── 🧭 Projekt-Assistent ............. gefuehrtes Erst-Setup (Wizard)
│   ├── 📋 Stammdaten .................... Methode, Parameter, Matrix, Einheit, Bereiche, Profil
│   ├── 🎯 Praezisionsdaten .............. Replikate / Range-Modus (Tabelle)
│   └── ⚖️  Bias-/Referenzdaten .......... Referenzen/CRM, Korrekturmodus, Zusatzkomponenten
│
├── AUSWERTUNG  (Lesen — liest Engine-Antworten)
│   ├── 📊 Ergebnisuebersicht ............ Kennzahlen, absolut/relativ, Grenzwertstatus
│   ├── 🧮 Rechenweg / Audit-Trail ....... Schritt-fuer-Schritt-Trace + Explain
│   └── ✅ Validierung ................... Inline-Suite + optionale Referenzpruefung
│
├── AUSGABE
│   └── 📄 Export / Bericht .............. PDF / JSON / CSV via Engine
│
└── ⚙️  Einstellungen .................... Engine-Verbindung, Profil-Defaults, Sprache, Theme
```

### Persistente Rahmenelemente (immer sichtbar, unabhaengig vom Bereich)

- **Projekt-Kontextleiste** (oben): Projektname, Profil-Label, Laborkennung,
  "geaendert"-Indikator, Speichern/Laden. Ersetzt die magere Avalonia-Kopfzeile.
- **Ergebnis-Rail** (rechts, im Eingabe-Modus einblendbar): kompaktes
  Live-Ergebnis (u_c, U, rel. %) + Warnungszaehler. Loest S7.
- **Engine-Health-Indikator** (Statusleiste): Punkt gruen/gelb/rot aus
  `GET /health`, plus `schemaVersion`/`engine.version` aus `GET /version`.
- **Warnungs-Hub** (aufklappbares Panel): zentrale, severity-gestaffelte Liste
  aller `result.warnings`, klickbar zur Quelle. Loest S3.

### Navigations-/Workflow-Logik

- Bereiche der Gruppe **PROJEKT** sind frei anspringbar (kein Zwang), aber der
  Assistent fuehrt Neulinge linear durch. **AUSWERTUNG** ist erst sinnvoll, wenn
  ein berechenbares Projekt vorliegt — die Tabs sind sonst sichtbar, aber mit
  Hinweis-Empty-State ("Erst Daten eingeben").
- Eine **Fortschritts-/Checkliste** (im Dashboard und im Assistenten) zeigt:
  Stammdaten vollstaendig? Praezision >= Profilminimum? Bias-Daten vorhanden?
  Berechnet? Validiert? — gespeist aus Pflichtfeldern + `result.warnings`.

---

## 3. Hauptbereiche (Detail)

Pro Bereich: Zweck, Hauptinhalte, Engine-Bezug, welche Schwaeche er behebt.

### 3.1 Dashboard
- **Zweck:** Einstieg statt Projektliste. Status auf einen Blick.
- **Inhalte:** Karten (`MetricCard`) fuer das aktive Projekt: Ergebnis u_c/U,
  Warnungszaehler nach Severity, Validierungsstand, Engine-Health. Liste
  "Zuletzt geoeffnet" (lokale MRU-Liste mit Pfaden -> `projects:load`).
  Schnellaktionen: Neues Projekt (Assistent), Oeffnen, Letztes fortsetzen.
- **Engine:** `GET /health`, `GET /version`, on demand `projects:load`.
- **Behebt:** S4.

### 3.2 Projekt-Assistent (Wizard)
- **Zweck:** Gefuehrtes Erst-Setup einer Methode.
- **Schritte:** (1) Projekt-Metadaten (Name, Labor, Analyst) → (2) Methode &
  Profil (Profilauswahl `calculationProfileId`, Einheit, Matrix, Parameter) →
  (3) Bereiche (`calibrationRange`, `concentrationRanges`,
  `uncertaintyPresentation`) → (4) Praezisionsmodus waehlen (Replicates/Range) →
  (5) Bias-Modus waehlen (SingleReference/MultipleReference, Korrekturmodus) →
  (6) Zusammenfassung + Vorschau-Berechnung.
- **Engine:** baut lokal ein `UncertaintyProject`; Schritt 6 ruft `calculate`
  fuer eine Vorschau; "Fertig" optional `projects:save`.
- **Behebt:** S5. Komponenten: `ProjectWizard` (s. §5).

### 3.3 Stammdaten
- **Zweck:** Methode/Identitaet pflegen (entspricht heutiger
  MethodMasterData, aber strukturiert + validiert).
- **Inhalte:** Felder fuer `method.*` (Name, Parameter, Matrix, Einheit),
  `calibrationRange`, `concentrationRanges[]` (Tabelle: Name, lower, upper,
  unit, presentation, notes), `uncertaintyMode`, `resultContext`
  (measuredValue, unit, decimalPlaces), Profilauswahl.
- **Validierung:** Pflichtfelder, numerische Bereiche (lower < upper),
  Einheiten-Konsistenz (Form-Ebene; fachliche Inkonsistenzen bleiben
  Engine-Warnungen).
- **Behebt:** S1 (strukturierte Felder), S10 (Form-Validierung getrennt).

### 3.4 Praezisionsdaten
- **Zweck:** Replikate oder Range-Daten als **Tabelle** statt Freitext.
- **Inhalte:** Moduswahl (`Replicates` | `Range`). Im Replicates-Modus:
  `DataTableEditor` mit Spalten Index/Wert/Einheit, Einfuegen/Loeschen,
  CSV-Import (Mapping-Dialog: Spalte=Wert/Einheit). Kennzahlen-Vorschau
  (n, Mittelwert) — nur Anzeige, nicht audit-relevant. Schalter
  `coversWholeAnalyticalProcess`.
- **Engine:** debounced `calculate`; Profilminimum-Warnungen
  (`precision.too-few-values`) erscheinen inline am Tabellenkopf.
- **Behebt:** S1, S7.

### 3.5 Bias-/Referenzdaten
- **Zweck:** Referenzen/CRM strukturiert; Zusatzkomponenten als Tabelle.
- **Inhalte:** Bias-Modus (`SingleReference`/`MultipleReference`),
  `correctionMode` (`NoCorrection`/Korrektur). Pro Referenz: Name,
  `observedValues[]` (Tabelle), `referenceValue`, `referenceStandardUncertainty`,
  Einheit. `additionalComponents[]` als Tabelle (Name, Wert) — ersetzt das
  `"Name=Value; …"`-Freitextfeld. `applyBiasCorrection`-Schalter.
- **Engine:** debounced `calculate`; `bias.too-few-values` u. a. inline.
- **Behebt:** S1, S7.

### 3.6 Berechnung
- **Zweck:** Expliziter Rechen-Trigger + Status (auch wenn Live-Calc laeuft).
- **Inhalte:** Button "Berechnen", Profil-/Eingabe-Snapshot, Rechen-Status
  (idle/laufend/fertig/fehlgeschlagen), `error.code`-Anzeige bei Transportfehler.
- **Engine:** `POST /v1/calculate`. Debounce + Abbruch veralteter Requests
  (Race-Schutz). `calculation.failed` (422) wird klar von Warnungen getrennt.
- **Behebt:** S7, S10.

### 3.7 Ergebnisuebersicht
- **Zweck:** Berichtsfaehige Ergebnisdarstellung (entspricht Doc 04).
- **Inhalte:** `MetricCard`-Raster: Ergebniswert (+ ggf. `correctedResult`),
  Praezisionskomponente, Bias-/Restkomponente, `combinedStandardUncertainty`,
  `expandedUncertainty` (mit `coverageFactor`), `relativeUncertaintyPercent`,
  `selectedPresentation` (absolut/relativ als Umschalter), Grenzwertstatus,
  `rounding`-Hinweis. Werte werden fuer die **Anzeige** lokalisiert
  (Intl.NumberFormat), nicht neu gerechnet.
- **Engine:** liest `calculate`-Antwort (kein eigener Call).
- **Behebt:** S8 (Ergebnis prominent), S9.

### 3.8 Rechenweg / Audit-Trail
- **Zweck:** Kernzweck des Tools — vollstaendige Nachvollziehbarkeit.
- **Inhalte:** `CalculationTraceViewer`: pro Schritt (`trace[]`) aufklappbare
  Zeile mit FormelName/ID, `sourceReference`, `inputs`, `intermediateResults`,
  `output`, `unit`, `rounding`, `conditions`, schritt-eigenen `warnings`.
  Umschaltbar auf die **Explain**-Sicht (`calculate:explain`): mathematische
  Notation, Variablen-Glossar (symbol/meaning/unitRole/direction),
  insertedValues, finalResult. Trace-/Explain-Strings werden **verbatim**
  gerendert.
- **Engine:** `trace` aus `calculate`; Detailsicht `POST /v1/calculate:explain`
  (mit optionalem `formulaIds`-Filter).
- **Behebt:** S8.

### 3.9 Validierung
- **Zweck:** Inline-Suite + optionale Referenzpruefung sichtbar machen.
- **Inhalte:** `ValidationRunView`: Statuskopf (Passed/Failed/Invalid, gross
  und farbcodiert), Case-Tabelle (`results[]`: caseId, status,
  invalidReason, metrics, finalResults, missingWarningCodes), `schemaErrors`,
  optionaler Referenzbericht (`referenceReport`) bei gesetztem `referenceDir`.
  "Validieren"-Button, "Bericht exportieren".
- **Engine:** `POST /v1/validate` (`referenceDir` aus Einstellungen).
  Fachliches Failed = `200`, kein Absturz.
- **Behebt:** S3, S8 (ersetzt die Text-ListBox).

### 3.10 Export / Bericht
- **Zweck:** Auditbericht erzeugen — **nur** durch die Engine.
- **Inhalte:** `ReportExportPanel`: Formatwahl (`json`/`pdf`/`csv`),
  Zielpfad (Tauri-Datei-Dialog -> Pfadstring an Engine), Fortschritt,
  Ergebnis (`path`, `format`, `bytes`), "Im Ordner zeigen"/"Oeffnen".
  PDF wird **nicht** im Renderer erzeugt; die UI zeigt/oeffnet nur die Datei.
- **Engine:** `POST /v1/reports:export`. Fehler `export.unknown_format` (400),
  Zielordner-Fehler (`reference_dir.invalid`, 400 — bekannte Limitierung) werden
  als Form-Fehler aufbereitet.
- **Behebt:** Audit-Treue (Doc 12 Designregel).

### 3.11 Einstellungen
- **Zweck:** Engine-Verbindung und UI-Praeferenzen.
- **Inhalte:** Engine-Host/Port (Default `127.0.0.1:5217`), `formula-dir`,
  `referenceDir` fuer Validierung, Default-Profil, **Anzeige**-Locale &
  Zahlenformat (Berechnung bleibt invariant!), Theme (hell/dunkel), Dichte,
  Versionsinfo (`GET /version`). Persistiert lokal (Tauri-Store), nicht in der
  Engine.
- **Behebt:** S9.

---

## 4. Konkrete Screen-Konzepte (Wireframes)

### 4.1 LayoutShell (Rahmen aller Screens)

```
┌──────────────────────────────────────────────────────────────────────────┐
│ Messunsicherheit   [Projekt: Synthetisches Beispielprojekt ●geaendert]     │  ← Projekt-Kontextleiste
│                    Profil: ISO 11352:2025   Labor: Beispiellabor  [Speichern]│
├───────────────┬──────────────────────────────────────────┬───────────────┤
│ 🏠 Dashboard  │                                          │  ERGEBNIS-RAIL │
│               │                                          │  u_c  0,2693   │
│ PROJEKT       │         < Hauptinhalt des Bereichs >     │  U    0,5385   │
│ 🧭 Assistent  │                                          │  rel  5,31 %   │
│ 📋 Stammdaten │                                          │  ⚠ 2 Warnungen │
│ 🎯 Praezision │                                          │                │
│ ⚖️ Bias/Ref   │                                          │  [Rechenweg →] │
│               │                                          │                │
│ AUSWERTUNG    │                                          │                │
│ 📊 Ergebnis   │                                          │                │
│ 🧮 Rechenweg  │                                          │                │
│ ✅ Validierung│                                          │                │
│               │                                          │                │
│ 📄 Export     │                                          │                │
│ ⚙️ Einstellung│                                          │                │
├───────────────┴──────────────────────────────────────────┴───────────────┤
│ ● Engine ok  schema 1.0 / v1.0.0      [⚠ Warnungs-Hub: 2]   Bereit         │  ← Statusleiste + Warnungs-Hub
└──────────────────────────────────────────────────────────────────────────┘
```

### 4.2 Dashboard

```
┌── Dashboard ──────────────────────────────────────────────────────────────┐
│  ┌─Ergebnis──────┐ ┌─Warnungen────┐ ┌─Validierung──┐ ┌─Engine────────┐     │
│  │ U = 0,5385    │ │ ⚠ 2 Warnung  │ │ ✅ Passed     │ │ ● ok          │     │
│  │ mg/L  (k=2)   │ │ 0 Fehler     │ │ inline        │ │ schema 1.0    │     │
│  └───────────────┘ └──────────────┘ └──────────────┘ └───────────────┘     │
│                                                                            │
│  Checkliste: ✅ Stammdaten  ⚠ Praezision (4/20)  ✅ Bias  ✅ Berechnet      │
│                                                                            │
│  Zuletzt geoeffnet                          Schnellaktionen                 │
│  • Synthetisches Beispielprojekt   …/p.json  [ + Neues Projekt (Assistent) ]│
│  • Trinkwasser Nitrat 2026         …/n.json  [ 📂 Oeffnen … ]               │
└────────────────────────────────────────────────────────────────────────────┘
```

### 4.3 Praezisionsdaten (DataTableEditor + Live-Ergebnis)

```
┌── Praezisionsdaten ───────────────────────────────────────────────────────┐
│  Modus: (●) Replikate  ( ) Range        ☑ deckt gesamten Prozess ab        │
│  ⚠ precision.too-few-values: 4 Werte; Profil fordert mindestens 20.        │  ← Inline-Warnung (severity)
│  ┌─────┬───────────┬─────────┬───┐                                          │
│  │  #  │ Wert      │ Einheit │   │   [ + Zeile ] [ CSV importieren … ]      │
│  ├─────┼───────────┼─────────┼───┤                                          │
│  │  1  │ 10,0      │ mg/L    │ 🗑 │   Vorschau: n = 4   Mittelwert = 10,0     │
│  │  2  │ 10,2      │ mg/L    │ 🗑 │   (Anzeige, nicht audit-relevant)        │
│  │  3  │  9,8      │ mg/L    │ 🗑 │                                          │
│  │  4  │ 10,0      │ mg/L    │ 🗑 │                                          │
│  └─────┴───────────┴─────────┴───┘                                          │
└────────────────────────────────────────────────────────────────────────────┘
```

### 4.4 Rechenweg / Audit-Trail (CalculationTraceViewer)

```
┌── Rechenweg ──────────────────────────  [ Trace | Explain ]  [Filter: alle▾]┐
│ ▸ 1  Stichprobenstandardabweichung der Praezisionsdaten   → 0,1633 mg/L     │
│ ▾ 2  Bias-Komponente aus einer Referenz                   → 0,2141 mg/L     │
│        Quelle: ISO 11352:2025 / Nordtest TR 537 …                          │
│        Eingaben:   observedValues = 10.2; 10.1; 10.3                        │
│                    referenceValue = 10 mg/L   u_reference = 0.05 mg/L       │
│        Zwischen:   meanObserved = 10.2   bias = 0.2   standardError = 0.0577│
│        Ausgabe:    0.214087209644 mg/L   (Rundung: standardUncertaintyDigits)│
│        Bedingungen: Referenzwert + u(ref) bekannt; …                        │
│ ▸ 3  Kombinierte Standardunsicherheit                     → 0,2693 mg/L     │
│ ▸ 4  Erweiterte Unsicherheit (k=2)                        → 0,5385 mg/L     │
│ ▸ 5  Relative Unsicherheit                                → 5,31 %          │
└────────────────────────────────────────────────────────────────────────────┘
```
(Zahlen in den Detailzeilen = Engine-Strings, verbatim. Die Spalten-Ausgabe
rechts kann lokalisiert sein.)

### 4.5 Validierung (ValidationRunView)

```
┌── Validierung ──────────────────────────────────────  [ Validieren ]  [⬇]──┐
│  Status:  ✅ PASSED   Suite: Engine inline   Quelle: iso-11352-2025          │
│  Referenzpruefung: (referenceDir nicht gesetzt → uebersprungen)             │
│  ┌──────────────────┬─────────┬───────────────────────────────┐            │
│  │ Case             │ Status  │ Details                       │            │
│  ├──────────────────┼─────────┼───────────────────────────────┤            │
│  │ engine-inline-001│ ✅ Passed│ Inline-Projekt                │            │
│  └──────────────────┴─────────┴───────────────────────────────┘            │
│  schemaErrors: keine                                                       │
└────────────────────────────────────────────────────────────────────────────┘
```

### 4.6 Export / Bericht (ReportExportPanel)

```
┌── Export / Bericht ───────────────────────────────────────────────────────┐
│  Format:  ( ) JSON   (●) PDF   ( ) CSV                                      │
│  Ziel:    /Users/…/berichte/p-2026-06-10.pdf            [ Durchsuchen … ]   │
│           [ Bericht erzeugen ]                                              │
│  ─ Ergebnis ────────────────────────────────────────────                   │
│  ✅ geschrieben: …/p-2026-06-10.pdf   Format: PDF   23 481 Bytes            │
│       [ Im Ordner zeigen ]  [ Oeffnen ]                                     │
│  Hinweis: PDF wird von der Engine erzeugt (Audit-Treue).                    │
└────────────────────────────────────────────────────────────────────────────┘
```

---

## 5. React-Komponentenplan

Konvention: funktionale Komponenten, TypeScript, Props streng typisiert aus den
generierten Engine-Typen (s. §6.8). Praesentation getrennt von Datenholung
(Container/Hook holt Daten, Komponente rendert).

### 5.1 Geforderte Kernkomponenten

| Komponente | Verantwortung | Wesentliche Props (Skizze) | Engine-Bezug |
|---|---|---|---|
| **LayoutShell** | Rahmen: Sidebar-Navigation, Projekt-Kontextleiste, Ergebnis-Rail, Statusleiste, Warnungs-Hub, Routing-Outlet. | `children`, `nav`, `engineStatus`, `project`, `liveResult` | `health`/`version` |
| **ProjectWizard** | Mehrstufiger Assistent (6 Schritte), Schritt-State, Vor/Zurueck, Validierung pro Schritt, Vorschau-Calc. | `initialProject?`, `profiles`, `onComplete(project)`, `onCancel` | `calculate` (Vorschau), `projects:save` |
| **MetricCard** | Eine Kennzahl: Label, Wert (lokalisiert), Einheit, optional Sekundaerwert/Severity-Akzent/Trend. | `label`, `value`, `unit?`, `tone?`, `hint?`, `secondary?` | liest Ergebnis |
| **WarningPanel** | Severity-gestaffelte Liste von `DomainWarning`, gruppiert/filterbar, klickbar zur Quelle (Feld/Schritt). | `warnings: DomainWarning[]`, `onSelect?(code)`, `groupBy?` | `result.warnings` |
| **DataTableEditor** | Editierbare Tabelle fuer numerische Reihen (Replikate, observedValues, Zusatzkomponenten): Zeilen add/del, Inline-Parse/Validate, CSV-Import mit Spalten-Mapping. | `rows`, `columns`, `onChange`, `unit?`, `csvImport?` | speist Projekt |
| **CalculationTraceViewer** | Trace-/Explain-Ansicht: aufklappbare Schritte, Verbatim-Strings, Umschalter Trace/Explain, Formel-Filter, Variablen-Glossar. | `trace`, `explanation?`, `mode`, `filterFormulaIds?` | `calculate`/`calculate:explain` |
| **ValidationRunView** | Validierungslauf: Statuskopf, Case-Tabelle, schemaErrors, optionaler Referenzbericht, Run-/Export-Aktionen. | `report`, `referenceReport?`, `onRun`, `onExport` | `validate` |
| **ReportExportPanel** | Format-/Pfadwahl, Export-Trigger, Ergebnis (path/bytes), Oeffnen/Anzeigen. | `formats`, `onExport(format,path)`, `lastResult?` | `reports:export` |

### 5.2 Unterstuetzende Komponenten (nicht gefordert, aber noetig)

- **AppSidebar / NavGroup / NavItem** — gruppierte Navigation (§2).
- **ProjectContextBar** — Projektname, Profil, geaendert-Indikator, Save/Load.
- **EngineStatusBadge** — Health-Punkt + Versionschip (`/health`, `/version`).
- **ResultRail** — kompaktes Live-Ergebnis (nutzt `MetricCard`).
- **FieldRow / FormSection** — beschriftete Felder + Inline-Fehler/Helptext.
- **ProfileSelect** — Profilauswahl mit Basis-Beschreibung (`ProfileHeader`).
- **CsvMappingDialog** — Spalten-Zuordnung beim Import (Doc 04: Wert/Gruppe/Einheit/Referenz).
- **PresentationToggle** — absolut/relativ-Umschalter fuer die Ergebnissicht.
- **EmptyState** — Hinweis-Zustaende ("Erst Daten eingeben", "Noch nicht berechnet").
- **NumberCell / NumberInput** — Eingabe mit Anzeige-Locale, **Speicherung invariant**.
- **ErrorBoundary / EngineErrorBanner** — `error.code` lesbar aufbereiten.

### 5.3 Komponentenbaum (Auszug)

```
<LayoutShell>
  ├─ <ProjectContextBar/>
  ├─ <AppSidebar/>            (NavGroup → NavItem)
  ├─ <Outlet/>               (Route-abhaengig)
  │    ├─ DashboardPage      → MetricCard*, Checklist, RecentProjects
  │    ├─ WizardPage         → <ProjectWizard/>
  │    ├─ StammdatenPage     → FormSection, FieldRow*, ProfileSelect
  │    ├─ PraezisionPage     → <DataTableEditor/>, WarningPanel(inline)
  │    ├─ BiasPage           → <DataTableEditor/>*, WarningPanel(inline)
  │    ├─ ErgebnisPage       → MetricCard*, PresentationToggle
  │    ├─ RechenwegPage      → <CalculationTraceViewer/>
  │    ├─ ValidierungPage    → <ValidationRunView/>
  │    ├─ ExportPage         → <ReportExportPanel/>
  │    └─ EinstellungenPage  → FormSection*
  ├─ <ResultRail/>           (MetricCard*, Warnungszaehler)
  └─ <StatusBar/>            (EngineStatusBadge, WarningHub → <WarningPanel/>)
```

---

## 6. Empfohlener UI-Stack

Vorgaben aus Doc 12 (Tauri-Sidecar, Vite, React) werden konkretisiert. Begruendung
je Baustein, plus Alternative.

| Schicht | Empfehlung | Warum hier | Alternative |
|---|---|---|---|
| **Sprache** | **TypeScript** (strict) | Vertrag ist typisierbar (Schemata in `schemas/engine-api/`); Typsicherheit gegen Engine-Drift. | — |
| **Framework** | **React 18** | Doc-12-Vorgabe; reife Komponenten-/Hook-Welt. | — |
| **Build/Dev** | **Vite** | Schnell, Tauri-Standard; CORS der Engine ist bereits auf `localhost:5173` (Vite-Default) gesetzt. | — |
| **Desktop-Shell** | **Tauri 2.x** | In Doc 12 entschieden (kleines Bundle, Sidecar, WebView2). | Electron (Doc 12, falls noetig) |
| **Styling** | **Tailwind CSS** | Token-/Dichte-/Dark-Mode-faehig; behebt S9 (hartkodierte Farben). | CSS Modules / vanilla-extract |
| **Komponenten** | **shadcn/ui** (Radix + Tailwind, copy-in) | Zugaengliche Primitive (Dialog, Tabs, Tooltip, Table-Bausteine), volle Kontrolle, kein schwerer Dep-Lock; passt zu Audit-Tool (eigene, schlichte Optik). | **Mantine** (mehr fertige Komponenten, mehr Meinung) oder Radix pur |
| **Tabellen** | **TanStack Table** | Headless, fuer `DataTableEditor`/Validierungs-/Case-Tabellen; Editier-/Virtualisierungs-faehig. | AG Grid (schwerer), eigene Tabelle |
| **Routing** | **React Router** (oder TanStack Router) | Bereichs-/Tab-Navigation (§2); TanStack Router falls strenge Typ-Routen gewuenscht. | TanStack Router |
| **App-State** | **Zustand** | Doc-12-Vorgabe; schlanker Store fuer das **eine** `UncertaintyProject` + UI-State; loest das God-Object (S6) durch kleine Slices. | Redux Toolkit (mehr Zeremonie) |
| **Server-/Engine-State** | **TanStack Query** | Caching, Lade-/Fehlerzustaende, **Request-Cancellation** (Race-Schutz beim Live-Calc, §3.6), Retry fuer `/health`. | eigener Fetch-Layer |
| **Forms** | **React Hook Form** | Performante Feld-Validierung, gut mit Tabellen (`useFieldArray`). | Formik |
| **Schema/Validation** | **Zod** | Form-Validierung; **aus den JSON-Schemata generierbar** (`json-schema-to-zod`), damit Form-Regeln und Engine-Vertrag nicht auseinanderlaufen. | Yup, Valibot |
| **Engine-Typen** | **json-schema-to-typescript** | Generiert TS-Typen aus `schemas/engine-api/*` → ein **getippter** `engine-client.ts`. | manuelle Typen (driftet) |
| **Zahl/Locale** | **Intl.NumberFormat** | **Anzeige** lokalisiert; Eingabe/Engine bleiben invariant (Dezimalpunkt). | — |
| **i18n** | **i18next** (deutsch zuerst) | UI-Texte; Berechnung bleibt unberuehrt. | LinguiJS |
| **Icons** | **lucide-react** | Leichtgewichtig, zu shadcn passend. | Tabler Icons |
| **Tauri-Plugins** | `@tauri-apps/plugin-dialog`, `-fs`, `-shell` (Sidecar), `-store` (Settings), `-opener` | Datei-Dialoge liefern echte Pfade fuer `projects:*`/`reports:export`; Store fuer lokale Einstellungen; Shell startet/ueberwacht den Engine-Sidecar. | — |
| **Tests** | **Vitest** + **React Testing Library** + **Playwright** (E2E) + **MSW** (Engine-Mock) | Komponenten-, Integrations- und E2E-Tests gegen einen gemockten/echten Engine-Host. | — |

### 6.1 Begruendung der zwei Schluesselentscheidungen

- **shadcn/ui statt einer Vollbibliothek:** Ein Audit-Werkzeug braucht eine
  schlichte, kontrollierbare, barrierearme Optik und langfristige Wartbarkeit.
  shadcn liefert Radix-Primitive als **kopierten** Code (kein Versions-Lock,
  volle Anpassung), Tailwind als Token-Basis. Wenn Geschwindigkeit > Kontrolle
  gewuenscht ist, ist **Mantine** die pragmatische Alternative (mehr Fertigteile,
  weniger Eigenbau bei Tabellen/Dialogen).
- **Zustand + TanStack Query getrennt:** Projekt-/UI-State (synchron, lokal)
  gehoert in **Zustand**; alles, was die Engine liefert (asynchron, cachebar,
  abbruchfaehig), in **TanStack Query**. Diese Trennung loest direkt das
  Avalonia-God-Object (S6) und den Live-Calc-Race (§3.6).

---

## 7. Schrittweiser Umsetzungsplan

Baut auf **Phase 2** aus Doc 12 auf (TS-UI parallel zur Avalonia-UI, getrenntes
`ui/`-Top-Level). Jeder Schritt liefert ein lauffaehiges Inkrement; die Engine
bleibt unveraendert; Feature-Parity zur Avalonia-UI ist die Cutover-Bedingung.

### Schritt 0 — Gerust & Vertrag (Grundlage)
- `ui/` mit Vite + React + TS (strict) + Tailwind + shadcn-Init; Tauri-Scaffold
  (`src-tauri/`), Engine als Sidecar konfiguriert.
- **Typen/Client generieren:** `engine-client.ts` aus `schemas/engine-api/*`
  (json-schema-to-typescript + Zod). `EngineResponse<T>`-Envelope, `error.code`-
  Mapping, `/health`-Ping, Request-Cancellation.
- CI: `ui/` baut headless; Vitest + MSW-Mock der Endpunkte; Locale-Test
  (Dezimalpunkt bleibt invariant beim Senden).

### Schritt 1 — Shell & Navigation
- `LayoutShell`, `AppSidebar` (gruppierte IA §2), `ProjectContextBar`,
  `StatusBar` + `EngineStatusBadge`, Routing-Skelett, leere Bereichsseiten mit
  `EmptyState`. Dashboard-Grundgeruest.

### Schritt 2 — Projekt-IO & Stammdaten
- `projects:load`/`save` ueber Tauri-Datei-Dialog; MRU-Liste; Stammdaten-Form
  (React Hook Form + Zod) inkl. `concentrationRanges`-Tabelle, `ProfileSelect`.
- Dashboard-Karten + Checkliste an reale Projektdaten anbinden.

### Schritt 3 — Dateneingabe (Tabellen) & Live-Berechnung
- `DataTableEditor` (TanStack Table) fuer Praezision, Referenzen,
  Zusatzkomponenten; `CsvMappingDialog`.
- Debounced `calculate` (TanStack Query, Cancellation), `ResultRail`,
  `MetricCard`, **`WarningPanel`** (Warnungs-Hub + inline). Behebt S1/S3/S7.

### Schritt 4 — Auswertung
- `ProjectWizard` (Assistent, 6 Schritte, Vorschau-Calc).
- Ergebnisuebersicht (`MetricCard`-Raster, `PresentationToggle`).
- `CalculationTraceViewer` (Trace + `calculate:explain`, Verbatim-Strings).

### Schritt 5 — Validierung & Export
- `ValidationRunView` (`validate`, optional `referenceDir`).
- `ReportExportPanel` (`reports:export`, Tauri-Dialog, Datei oeffnen/zeigen).
- `EinstellungenPage` (Engine-Verbindung, Profil-Default, Sprache, Theme,
  `referenceDir`).

### Schritt 6 — Politur, A11y, Packaging
- Tastaturbedienung (Tabs/Tabellen), Fehlertexte am Feld (Doc 04), Dark-Mode,
  Dichte, i18n-Durchgang.
- Tauri-Build (MSI/NSIS), Sidecar-Lifecycle (Restart-Policy, `/health`-Watch).
- **Feature-Parity-Checkliste** je Avalonia-Page abhaken → Cutover-Voraussetzung
  (Doc 12 Phase 3).

---

## 8. Aufwandsschaetzung

Annahmen: 1 erfahrene Frontend-Person, TS/React/Tauri-Routine, Engine bereits
stabil (Phase 1 fertig). Schaetzung in Personentagen (PT), **Bandbreite**
(optimistisch–realistisch). Keine Vertrags-/Engine-Aenderung eingerechnet.

| Schritt / Bereich | Inhalt | PT (von–bis) |
|---|---|---|
| 0 Gerust & Vertrag | Scaffold, Tauri-Sidecar, generierter Client, CI, Mock | 4–7 |
| 1 Shell & Navigation | LayoutShell, Sidebar, ContextBar, StatusBar, Routing | 3–5 |
| 2 Projekt-IO & Stammdaten | load/save, MRU, Stammdaten-Form, ProfileSelect | 4–6 |
| 3 Dateneingabe & Live-Calc | DataTableEditor, CSV-Import, Live-Calc, WarningPanel, ResultRail, MetricCard | 7–11 |
| 4 Auswertung | ProjectWizard, Ergebnisuebersicht, CalculationTraceViewer | 7–11 |
| 5 Validierung & Export | ValidationRunView, ReportExportPanel, Einstellungen | 5–8 |
| 6 Politur/A11y/Packaging | Keyboard, i18n, Theme, Build, Sidecar-Lifecycle, Parity-Check | 6–10 |
| Quer: Tests | Vitest/RTL je Komponente, 2–3 Playwright-E2E-Fluesse | 4–7 |
| Puffer/Integration | Engine-Eigenheiten, Pfade je OS, Reviews | 3–5 |
| **Summe** | | **43–70 PT** |

Grobgranular: **~9–14 Wochen** fuer eine Person (bei ~5 PT/Woche netto), bzw.
**~5–7 Wochen** bei zwei parallelen Personen mit klarer Komponenten-Aufteilung
(z. B. Person A: Shell + Eingabe + Tabellen; Person B: Auswertung + Validierung +
Export). MVP (Schritte 0–3, "rechnen + Ergebnis + Warnungen sichtbar"):
**~18–29 PT**.

---

## 9. Risiken (UI-spezifisch)

Ergaenzt die Migrations-/Plattformrisiken aus Doc 12 §6 (nicht wiederholt).

| Risiko | W'keit | Auswirkung | Mitigation |
|---|---|---|---|
| **R1 Zahl-Locale beim Eingeben** (Dezimalkomma → Engine erwartet Punkt) | hoch | hoch — falsche Werte/Audit-untauglich | `NumberInput` normalisiert **vor** dem Senden auf invariant; nur Anzeige lokalisiert; Locale-Test in CI (analog Engine-Prinzip). |
| **R2 Typ-/Schema-Drift** (TS-Typen vs. `schemaVersion`) | mittel | hoch | Typen + Zod **generiert** aus `schemas/engine-api/*`; CI prueft `schemaVersion === "1.0"`; Generator im Build-Schritt. |
| **R3 Audit-Treue verletzt** (UI reformatiert/rechnet Trace-Zahlen) | mittel | hoch — Bericht/Trace inkonsistent | Trace-/Explain-Strings **verbatim** rendern; Berichte ausschliesslich via `reports:export`; Lint-/Review-Regel "keine Neuformatierung von Engine-Strings". |
| **R4 Live-Calc-Race** (veraltete Antwort ueberschreibt neue) | mittel | mittel | TanStack Query + AbortController, Debounce, Anzeige nur der letzten Query; expliziter "Berechnen"-Fallback. |
| **R5 Warnung vs. Form-Fehler vermischt** (wieder S10) | mittel | mittel | Zwei getrennte Kanaele: Zod-Form-Fehler am Feld; `result.warnings` im `WarningPanel`/inline; nie in denselben Topf. |
| **R6 Fehlercode-Ueberladung der Engine** (`profile.unknown` auch fuer fehlende Datei; Export-Pfad → `reference_dir.invalid`) | hoch | mittel | Client mappt `error.code` **kontextabhaengig** (Endpunkt + Aktion) auf nutzerlesbare Texte; bekannte Limitierungen (Doc 13 §"Limitierungen") als Sonderfaelle behandeln. |
| **R7 Datei-Pfade im WebView** (Browser kennt keine echten Pfade) | mittel | mittel | Pfade ausschliesslich ueber Tauri-Dialog/-fs holen; nie aus dem WebView konstruieren. |
| **R8 Tabellen-Performance/Editierbarkeit** (grosse Replikat-/Import-Reihen) | gering | mittel | TanStack Table + Virtualisierung; CSV-Import gebatcht; Inline-Validierung debounced. |
| **R9 shadcn-Versions-Disziplin** (copy-in-Code driftet/altert) | gering | gering | Komponenten zentral unter `ui/src/components/ui/`, Updates kuratiert; A11y-Tests halten Regressionsschutz. |
| **R10 PDF-Anzeige im WebView** (PDF von Engine, Renderer soll nur zeigen) | gering | mittel | PDF **nicht** im Renderer erzeugen; via Tauri-Opener extern oeffnen oder eingebettet anzeigen — nie clientseitig neu rendern. |
| **R11 Sidecar-Startfenster** (UI ruft, bevor Engine `ok` ist) | mittel | mittel | Splash/Disabled-State bis `/health = ok`; Retry mit Backoff; Fehlerbanner bei Timeout. |

---

## 10. Zusammenfassung

- **Problem:** Die Avalonia-UI ist funktional, aber freitext-lastig (S1),
  flach navigiert (S2), warnungs-blind (S3), ohne Dashboard (S4) und ohne
  Live-Feedback (S7), getragen von einem God-Object (S6).
- **Loesung:** Eine projekt-zentrierte, in vier Workflow-Gruppen geordnete IA mit
  persistenter Ergebnis-Rail und zentralem Warnungs-Hub; strukturierte
  Tabellen-Eingabe statt Freitext; ein prominenter, verbatim gerenderter
  Audit-Trail.
- **Bausteine:** 8 Kernkomponenten (LayoutShell, ProjectWizard, MetricCard,
  WarningPanel, DataTableEditor, CalculationTraceViewer, ValidationRunView,
  ReportExportPanel) + unterstuetzende Primitive.
- **Stack:** React + TS + Vite + Tauri + Tailwind + shadcn/ui; Zustand (App) +
  TanStack Query (Engine), React Hook Form + Zod (aus den Engine-Schemata
  generiert).
- **Aufwand:** ~43–70 PT gesamt, MVP ~18–29 PT.
- **Eiserne Regel:** Die UI rechnet nicht und formatiert keine audit-relevanten
  Zahlen neu. Engine bleibt Wahrheitsanker, Vertrag `1.0` unveraendert.
