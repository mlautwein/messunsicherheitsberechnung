# UX- und Produkt-Roadmap v2 — Nächste Ausbaustufe

> Status: **Spezifikation, nicht implementiert.** Dieses Dokument beschreibt die
> nächste Ausbaustufe der Messunsicherheit-Desktop-App (React/Tauri-UI über der
> Engine.Host-API v1.0) als Grundlage für einen späteren Umsetzungsdurchlauf.
> Rechenkern, Formelstrategien und die bestehende Unsicherheitsberechnung sind
> ausdrücklich **nicht** Gegenstand; GUM/Monte-Carlo wird nur geplant
> (vgl. `docs/11-roadmap-gum-modul.md`).
>
> Bezugsdokumente: `docs/14-ux-ui-konzept-typescript-ui.md` (UX-Konzept),
> `docs/15-ui-architektur.md` (Architektur-Invarianten),
> `docs/13-engine-api.md` (Vertrag).

Analysierter Stand: `main` nach RC2-Härtung (PR #3) — CI für PRs/main,
atomisches Speichern, Dirty-Guard, Sidecar-/Port-/Timeout-Härtung,
uiMetadata-Persistenz, eindeutige Fehlercodes, Zusatzkomponenten-Editor,
MRU-Liste, Referenzvalidierungs-UX, Settings über `tauri-plugin-store`.
Stabilität und Datensicherheit gelten als abgeschlossen.

---

## 1. Executive Summary

### Reifegrad

Die App ist eine **funktional vollständige, audit-treue und robuste
Fachanwendung**: alle neun Seiten arbeiten gegen die echte Engine, der
Vertrag 1.0 wird eingehalten, der Rechenweg ist verbatim nachvollziehbar,
Berichte entstehen ausschließlich in der Engine. Teststand: .NET-Suiten
(Domain/Application/Engine.Host), Vitest-Unit-/Integrationstests und
Playwright-E2E gegen die echte Engine, CI auf jedem PR.

Was die App noch nicht ist: **verständlich ohne Vorwissen, geführt und
visuell aussagekräftig.** Sie setzt voraus, dass der Nutzer das
ISO-11352-Verfahren, die Seitenreihenfolge und die eigenen Daten bereits
kennt — und sie zeigt das zentrale Produktergebnis (ein Unsicherheits-
*budget*) ausschließlich als Zahlenkolonnen.

### Größte UX-Probleme (Befunde)

1. **Layoutdefekt und starre Platznutzung.** Die Ergebnis-Rail
   (`ui/src/app/layout/ResultRail.tsx`) ist fest 320 px breit, nicht
   einklappbar und unterhalb 1024 px ersatzlos unsichtbar. In
   `ui/src/app/layout/LayoutShell.tsx` erhält das Grid seine dritte Spalte
   erst ab `xl` (1280 px), die Rail wird aber schon ab `lg` (1024 px)
   sichtbar — im Fensterbereich 1024–1279 px bricht die Rail mutmaßlich in
   eine implizite zweite Grid-Zeile. Die Fenster-Mindestbreite (1040 px,
   `tauri.conf.json`) liegt genau in dieser Zone. Dashboard-Karten schneiden
   lange Projektnamen ab; Seiten nutzen die Höhe nicht einheitlich
   (`EinstellungenPage` hat `max-w-2xl`, andere volle Breite); `density` und
   `sidebarCollapsed` existieren im `ui-store`, sind aber **nirgends
   verdrahtet** (toter State).
2. **Keine Nutzerführung.** Es gibt einen guten 6-Schritt-Wizard und
   verlinkte Leerzustände, aber keinen roten Faden
   Projekt → Daten → Berechnung → Export, keine Erledigt-Anzeige, keine
   Kontexthilfe, keine Tooltips, und Fehlermeldungen
   (`ui/src/api/engine-error.ts`) nennen das Problem ohne
   Korrekturempfehlung.
3. **Kein erlebbares Produkt ohne eigene Daten.** Alle Projektvorlagen
   (`ui/src/features/project/project-templates.ts`) enthalten **leere
   Datenarrays**. Ein neuer Nutzer sieht nie ein Ergebnis, einen Rechenweg
   oder einen Bericht, ohne zuerst Labordaten einzutippen.
4. **Sprache ist Flickwerk, Visualisierung fehlt vollständig.** Ein
   34-Zeilen-Strings-Modul (`ui/src/shared/i18n/strings.ts`), der Rest
   hartkodiert; deutsche Texte ohne echte Umlaute („Praezision" steht
   sichtbar in der Sidebar); englische Vertrags-Tokens („Passed"/„Failed")
   mitten in deutschen Sätzen. Es existiert kein einziges Diagramm.

### Größte Produktlücken

- Demo-/Beispielmodus (Erstkontakt scheitert an leeren Vorlagen).
- Unsicherheitsbudget als Grafik (Kernaussage des Produkts ist unsichtbar).
- Vollständige Sprachumschaltung Deutsch/Englisch.
- Berichtsvorschau und zielgruppenspezifische Berichtsvarianten.
- Szenario-/What-if-Vergleich (fachlich heute schon möglich, da die Engine
  beliebige Projektentwürfe berechnet — es fehlt nur UI).

### Wichtigste Hebel für Nutzerwert (absteigend)

1. **Demo-Projekt mit einem Klick** — verwandelt jeden Erstkontakt in eine
   vollständige Produktdemonstration.
2. **Geführter Workflow mit Projektstatus** — beantwortet permanent „Wo bin
   ich, was fehlt, was kommt als Nächstes?".
3. **Budget-Visualisierung** — macht die Kernaussage (welche Komponente
   dominiert die Unsicherheit?) auf einen Blick sichtbar.
4. **i18n-Fundament** — Voraussetzung für alle weiteren Texte (Hilfe,
   Onboarding, Empfehlungen) und für englischsprachige Labore.
5. **Layout-Reparatur** — kleinster Aufwand, beseitigt täglich sichtbare
   Defekte.

---

## 2. Layout und Responsive Design

### 2.1 Analyse

| Bereich | Befund |
|---|---|
| Sidebar | Fest 15 rem (240 px), immer ausgeklappt; `sidebarCollapsed` im Store vorhanden, ohne Wirkung |
| ResultRail | `hidden lg:flex`, fest `w-80` (320 px); kein Einklappen, kein Resize, unter 1024 px kein Ersatz; Inhalt: vier MetricCards ohne Anteile/Grafik |
| Shell-Grid | Basis `[15rem_1fr]`, erst `xl:` `[15rem_1fr_auto]` → Spalten-/Sichtbarkeits-Breakpoints inkonsistent (Defekt-Verdacht 1024–1279 px, **bei Umsetzung zuerst im echten Fenster verifizieren**) |
| Dashboard | Vier Karten + MRU; lange Werte werden abgeschnitten (Screenshot `ui/shell-dashboard-light.png`); große Leerfläche |
| Tabelleneditoren | Präzision/Bias/Zusatzkomponenten scrollen mit der Seite; keine Sticky-Header; keine Höhenausnutzung |
| Scroll-Verhalten | Eine globale Scrollfläche (`main` mit `overflow-y-auto p-6`); lange Traces/Tabellen scrollen Kopfbereiche aus dem Bild |
| Fenstergrößen | min. 1040×680, Start 1280×840; kein Verhalten für >1600 px definiert |
| Platznutzung | Kein Seitencontainer-Standard; Formularseiten teils volle Breite, teils `max-w-2xl` |

### 2.2 Breakpoint-Konzept

Desktop-App ⇒ wenige, exakt definierte Stufen statt fluider Web-Breakpoints:

| Stufe | Fensterbreite | Sidebar | ResultRail | Inhalt |
|---|---|---|---|---|
| **S (kompakt)** | 1040–1279 px | eingeklappt (Icons, 56 px) — initial, manuell übersteuerbar | eingeklappt (Mini-Leiste) oder Overlay | eine Spalte, volle Breite |
| **M (Standard)** | 1280–1599 px | ausgeklappt 240 px | ausgeklappt 320 px | Standard |
| **L (breit)** | ≥ 1600 px | ausgeklappt | ausgeklappt, max. 400 px, optional resizable | Inhalt zentriert mit `max-w`, Rail darf Visualisierung zeigen |

Verbindliche Regel: **Sichtbarkeit und Grid-Spalten hängen an denselben
Breakpoints.** Der bestehende `lg`/`xl`-Mismatch wird beseitigt; ein
Playwright-Test mit 1100-px-Viewport sichert das Nebeneinander von Sidebar,
Inhalt und Rail dauerhaft ab.

### 2.3 ResultRail-Konzept

Drei Zustände, persistiert im `ui-store` (Muster wie `theme`):

1. **Ausgeklappt** (heutiger Zustand + künftig Mini-Budget-Grafik, s. §6).
2. **Eingeklappt:** schmale Leiste (~56 px) mit dem wichtigsten Wert
   (erweiterte Unsicherheit, gekürzt formatiert nur in dieser Mini-Ansicht —
   der vollständige Wert bleibt einen Klick entfernt) und Warnungszähler.
   Das Ergebnis verschwindet nie vollständig.
3. **Overlay** (Stufe S): Rail öffnet über dem Inhalt (Sheet von rechts),
   gleicher Inhalt wie ausgeklappt, schließt per Klick außerhalb/Esc.

Toggle: Icon-Button im Header (rechts) + Tastenkürzel; `aria-expanded`,
Fokus-Management beim Overlay.

**Resizable (Ausbaustufe 2):** Drag-Handle an der Rail-Innenkante,
Breite 280–480 px, Persistenz `resultRailWidth`. Erst nach Einklappen/Overlay
umsetzen — Einklappen löst den Großteil des Platzproblems.

### 2.4 Seitencontainer-Standard („PageLayout")

Ein gemeinsames Muster für alle Seiten, drei Typen:

| Typ | Verhalten | Seiten |
|---|---|---|
| **Formular** | Inhalt `max-w-2xl`–`3xl`, Seite scrollt | Projekt, Einstellungen, Wizard |
| **Tabelle/Editor** | Kopf + Toolbar fix, Tabellenbereich füllt Resthöhe (`min-h-0`) mit eigenem Scroll und Sticky-Header | Präzision, Bias/Referenz, Zusatzkomponenten, Validierung (Detailliste) |
| **Dokument** | volle Breite, Seite scrollt, Abschnitts-Anker | Rechenweg, Export, Dashboard |

Damit wird das Scroll-Verhalten einheitlich: genau **eine** definierte
Scrollfläche pro Seite; Kopfzeilen und Aktionsleisten bleiben sichtbar.

### 2.5 Kompaktmodus und Sidebar-Kollaps

- `density` („comfortable" | „compact") aus dem `ui-store` wird verdrahtet:
  `data-density`-Attribut am Root, Tailwind-Tokens für Zeilenhöhen, Paddings
  und Schriftgrößen leiten davon ab. Schalter in den Einstellungen
  (Karte „Darstellung"). Kompakt reduziert v. a. Tabellenzeilenhöhe und
  Kartenabstände — Zielgruppe: kleine Laptops, Stufe S.
- `sidebarCollapsed` wird verdrahtet: Icons-only-Leiste (56 px) mit
  Tooltip-Labels, Toggle im Sidebar-Fuß + automatische Vorbelegung in
  Stufe S. Gruppenüberschriften entfallen im kollabierten Zustand.

---

## 3. Nutzerführung

### 3.1 Projektstatus-Modell (Grundlage für alles Weitere)

Eine **reine Zustandsableitung** aus dem Projektobjekt — keine Berechnung,
keine Engine-Logik-Duplikation (vgl. §10). Modul-Vorschlag:
`ui/src/features/project/project-status.ts`.

| Schritt | Status-Regel (Ableitung) |
|---|---|
| Stammdaten | Pflichtfelder gefüllt (vorhandene `getMissingProjectFields`-Logik wiederverwenden) |
| Präzisionsdaten | je Modus: ≥ 1 Replikat / Gruppe / Range erfasst; Anzahl wird angezeigt, **nicht bewertet** (Bewertung — z. B. „zu wenige Werte" — bleibt Engine-Warnung) |
| Bias/Referenz | Modus ≠ None ⇒ ≥ 1 Referenz erfasst; Modus None ⇒ Schritt „nicht erforderlich" |
| Zusatzkomponenten | optionaler Schritt, Status „n erfasst" |
| Berechnung | Ergebnis im calculation-store vorhanden und nicht `isDirty` |
| Validierung | optionaler Schritt; letzter Lauf + Gesamtstatus (verbatim Engine-Token) |
| Export | mindestens ein Export in dieser Sitzung (Session-Merkmal, kein Persistenzanspruch) |

Status-Werte je Schritt: `complete` | `incomplete` | `optional-empty` |
`not-required` | `stale` (nur Berechnung).

### 3.2 Geführter Workflow & Fortschrittsanzeige

- **Sidebar-Statuspunkte:** kleine Status-Indikatoren an den
  Navigationseinträgen Projekt/Präzision/Bias/Berechnung (✓, ○, !-stale).
  Dezent (Punkt + Tooltip), keine Ampel-Inflation.
- **„Nächster Schritt"-System:** deterministische Funktion
  `nextStep(status)` → erste unvollständige Station des Workflows. Anzeige
  als prominente Karte im Dashboard („Nächster Schritt: Präzisionsdaten
  erfassen" + Button) und als schmale Hinweisleiste auf Seiten, deren
  Vorbedingung fehlt (ersetzt die heutigen generischen EmptyStates inhaltlich,
  behält deren Komponente).
- **Wizard-Übergabe:** Der letzte Wizard-Schritt („Berechnung") endet mit
  Verweis auf die Checkliste/den nächsten Schritt statt offen.

### 3.3 Onboarding (First-Run)

Beim ersten Start (Flag im `ui-store`, persistiert): zentrales Overlay mit
drei gleichwertigen Einstiegen:

1. **Demo öffnen** (synthetisches Beispielprojekt, §4),
2. **Neues Projekt** (Wizard),
3. **Projekt laden** (Dialog/MRU).

Kein Wizard-Zwang, jederzeit wegklickbar, erneut aufrufbar über
Hilfe-Menü/Einstellungen. Eine geführte Feature-Tour ist bewusst **nicht**
Teil des First-Run (P2, s. §11) — drei klare Türen schlagen jede Tour.

### 3.4 Kontexthilfe, Tooltips, Hilfe-Panel

Drei Ebenen, alle Inhalte über i18n (§5), keine Engine-Texte:

1. **`InfoTip`** (neue Basis-Komponente): Icon neben Feldlabels/Überschriften,
   Tooltip bei Hover/Fokus, bei Klick ausführlicher Popover. A11y:
   `aria-describedby`, per Tastatur erreichbar.
2. **„Was muss ich hier eintragen?"-Boxen:** einklappbare Infobox am
   Kopf jedes Editors (Präzision, Bias, Zusatzkomponenten, Wizard-Schritte):
   Was gehört hierher, woher kommen die Daten typischerweise, welcher Modus
   passt wann (Replicates vs. PooledGroups vs. Ranges;
   Single/MultipleReferences/Recovery). Zustand „eingeklappt" wird gemerkt.
3. **Hilfe-Panel:** seitenbezogenes, einblendbares Panel (Drawer rechts,
   teilt sich den Platz-Mechanismus mit der Rail — nie beide als Overlay
   gleichzeitig): erklärt die aktuelle Seite, verlinkt Glossarbegriffe
   (kombinierte/erweiterte Unsicherheit, k-Faktor, Bias-Korrektur).
   Inhaltsquelle Stufe 1: statische i18n-Texte. Stufe 2 (P2): additiver
   Engine-Endpunkt `profiles:describe` liefert Formelmetadaten
   (Symbol/Bedeutung/Einheit aus dem Profil), damit Feldhilfen
   profilgetrieben werden — die Metadaten existieren engine-seitig bereits.

### 3.5 Fehler mit Handlungsempfehlungen

`describeEngineError` wird zu `describeEngineError(): { message, action?,
actionRoute? }` erweitert; `EngineErrorAlert` rendert Empfehlung und ggf.
Aktions-Button. Empfehlungs-Mapping (Auszug, vollständig bei Umsetzung):

| Code (Kontext) | Empfehlung | Aktion |
|---|---|---|
| `project.not_found` (load) | „Datei wurde verschoben oder gelöscht. Über ‚Zuletzt geöffnet' prüfen oder neu suchen." | Button „Durchsuchen…" |
| `export_dir.invalid` (export) | „Zielordner existiert nicht. Anderen Ordner wählen." | Button „Ziel wählen…" |
| `request.invalid_json` | „Eingaben prüfen — vermutlich ungültiges Zahlenformat in einem Feld." | Link zur betroffenen Seite |
| `calculation.failed` | „Eingabedaten unvollständig für das gewählte Profil — fehlende Schritte in der Checkliste prüfen." | Link „Nächster Schritt" |
| `engine.unreachable` / `engine.timeout` | „Engine neu verbinden; bleibt der Fehler, Diagnose in den Einstellungen prüfen." | Button „Erneut verbinden" |
| `profile.unknown` | „Formelprofil-Pfad in den Einstellungen prüfen." | Link Einstellungen |

Engine-Warnungen (fachlich) erhalten analog ein **UI-Empfehlungs-Mapping je
Warncode** (`precision.too-few-values` → „Mehr Replikate erfassen; das Profil
fordert mindestens n."). Der Engine-Text bleibt dabei immer verbatim sichtbar;
die Empfehlung steht klar abgesetzt daneben (Zusatz, nie Ersatz — §10).

---

## 4. Demo-Projekt / Beispielmodus

### 4.1 Bereitstellungsweg (Entscheidung)

**UI-Template als Hauptweg** (neuer Eintrag in `project-templates.ts`),
ergänzt um eine **Tauri-Ressource nur für die Referenzvalidierung**:

- Template: kein Dateipfad, kein FS-Zugriff, funktioniert in Browser-Dev,
  E2E und Desktop identisch; die Berechnung läuft trotzdem **echt** über die
  Engine — es gibt keine vorgetäuschten Ergebnisse.
- `samples/reference-validation/` wird zusätzlich als Tauri-Ressource
  gebündelt (analog `data/formulas` in `tauri.conf.json`); beim Demo-Start
  wird `referenceDir` in den Einstellungen automatisch auf das gebündelte
  Verzeichnis gesetzt (mit Hinweis), damit auch die Validierungsseite ohne
  Vorarbeit demonstrierbar ist.
- Ein „Engine-Sample laden" (Datei) wird **nicht** gebaut: doppelte Wahrheit,
  Pfad-/Fehlerpfade ohne Zusatznutzen.

### 4.2 Inhalt des Demoprojekts (Datenspezifikation)

Fachlich plausibles, **eindeutig synthetisches** Szenario. Die konkreten
Zahlen unten sind Spezifikationswerte; beim Umsetzen wird das exakte
Engine-Ergebnis einmal berechnet und als Snapshot-/E2E-Erwartung fixiert.

| Feld | Wert |
|---|---|
| Name | „Demoprojekt (synthetisch) — Nitrat in Trinkwasser" |
| Profil | `iso-11352-2025` |
| Methode | „Ionenchromatographie (Demo)" · Parameter „Nitrat (NO₃⁻)" · Matrix „Trinkwasser" · Einheit `mg/L` |
| Beschreibung (uiMetadata) | „Synthetisches Demoprojekt. Alle Werte sind erfunden und dienen nur der Produktdemonstration." |
| Präzision | Modus `Replicates`, **12 Replikate** um 8,4 mg/L (z. B. 8,31–8,52, realistisch streuend) — bewusst unter der Profil-Mindestanzahl, s. 4.3 |
| Bias | Modus `SingleReference`: zertifizierter Wert 8,00 mg/L, u_ref 0,08 mg/L, n = 6, Mittelwert 8,18 mg/L (≈ +2,3 % Bias); **Korrekturmodus aktiv** — zeigt Restunsicherheits-Pfad |
| Zusatzkomponenten | 2 Einträge: „Volumenmessung Probenahme" u = 0,04 mg/L; „Kalibrierstandard-Reinheit" u = 0,03 mg/L |
| Ergebniskontext | measuredValue 8,4 mg/L, decimalPlaces 4 |

### 4.3 Absichtlich erzeugte Warnungen

- `precision.too-few-values` (12 < geforderte Mindestanzahl des Profils) —
  demonstriert WarningHub, Warnungs-Badge in der Rail und (künftig) die
  Empfehlungs-Texte aus §3.5.
- Genau **eine** Warnungsart ist gewollt: Die Demo soll „gesund mit einem
  Lernmoment" wirken, nicht defekt. Weitere Warnungen werden beim Umsetzen
  gegen die echte Engine geprüft und ggf. durch Datenanpassung vermieden.

### 4.4 Demonstrierte Funktionen (Abdeckungsmatrix)

| Bereich | Was die Demo zeigt |
|---|---|
| Projekt/Stammdaten | vollständige Metadaten inkl. Beschreibung |
| Präzision | gefüllte Replikat-Tabelle, Excel-Paste-Hinweis |
| Bias/Referenz | Single-Reference mit aktiver Korrektur, Referenz-Editor |
| Zusatzkomponenten | zwei Standardunsicherheiten |
| Berechnung | echtes Engine-Ergebnis inkl. einer Warnung, Restunsicherheits-Werte |
| Rechenweg | mehrstufiger Verbatim-Trace (Präzision, Bias, Kombination, Erweiterung) |
| Validierung | Lauf gegen gebündelte Referenz-Suiten (Inline + Referenz) |
| Export | PDF/JSON/CSV in frei wählbaren Zielordner |
| ResultRail/Dashboard | gefüllte Kennzahlen, Warnungszähler, Checkliste „alles ✓ außer Export" |

### 4.5 Einstieg & Kennzeichnung

- **Dashboard:** Im Leerzustand (kein Projekt) prominenter Block mit
  „Demo öffnen" neben „Neues Projekt"/„Projekt laden"; bei geladenem Projekt
  als kleiner Sekundärlink.
- **First-Run-Overlay:** „Demo öffnen" als erster der drei Einstiege (§3.3).
- **Wizard:** zusätzliches Template „Demoprojekt (synthetisch)" — wer den
  Wizard erkundet, bekommt denselben Inhalt.
- **Kennzeichnung:** additives optionales uiMetadata-Feld
  `dataProvenance: "synthetic" | "real"` (kleine, rückwärtskompatible
  Vertragserweiterung; Default `real`/abwesend). UI zeigt bei `synthetic`
  ein dauerhaftes Badge „Synthetische Daten" in Header und ResultRail —
  auch nach Speichern/Laden. Berichte bleiben unverändert (die Engine kennt
  die Beschreibung; keine UI-Injektion in Berichte).

---

## 5. Internationalisierung (Deutsch/Englisch)

### 5.1 Grundsatzentscheidungen

- **Zwei getrennte Einstellungen:** `language: "de" | "en"` (UI-Texte, neu)
  und bestehendes `locale` (Zahlen-/Datumsformat). Ein deutsches Labor darf
  englische UI mit deutschem Zahlenformat fahren und umgekehrt. Beide im
  settings-store (Tauri-Store-Persistenz vorhanden).
- **Technologie:** i18next + react-i18next mit typisierten Keys
  (Standardlösung; Interpolation, Pluralisierung, Namespace-Lazy-Loading).
  Bewusste Alternative, falls Abhängigkeitsdisziplin Vorrang hat: Ausbau von
  `strings.ts` zu typisierten DE/EN-Dictionaries mit eigenem `t()`-Hook.
  Empfehlung: **i18next**, da Hilfe-Panel, Onboarding und
  Empfehlungstexte (§3) substanzielle Textmengen mit Interpolation bringen.
- **Quellsprache Deutsch**, Fallback `en → de` (fehlender EN-Key zeigt DE,
  nie leere Strings). CI-Check auf Key-Parität beider Kataloge.
- **Echte Umlaute:** Die Migration ersetzt sämtliche ASCII-Transliterationen
  („Praezision", „ueber", „fuer") in UI-Texten durch korrekte Umlaute.

### 5.2 Schlüsselstruktur

Namespaces je Feature, flache beschreibende Keys, kein Wiederverwenden von
Texten über Kontexte hinweg:

```
common.*        (Aktionen: speichern, abbrechen, weiter, schließen …)
nav.*           shell.*         dashboard.*
project.*       wizard.*        precision.*     bias.*    components.*
calculation.*   trace.*         validation.*    export.*  settings.*
errors.*        (je Fehlercode: message + action)
warnings.*      (je Warncode: recommendation — NICHT der Engine-Text)
help.*          (InfoTips, „Was eintragen?"-Boxen, Hilfe-Panel, Glossar)
onboarding.*
tokens.*        (Anzeige-Labels für Vertrags-Tokens, s. 5.4)
```

### 5.3 Migration bestehender Texte

1. **Infrastruktur:** i18next-Setup, `language` im settings-store,
   Sprachumschalter in Einstellungen (Karte „Darstellung"), Live-Wechsel
   ohne Neustart.
2. **Extraktion feature-weise** (ein PR-Schnitt je Namespace-Gruppe):
   Shell/Nav → Projekt/Wizard → Editoren → Auswertung → Validierung/Export →
   Einstellungen/Fehler/Hilfe. DE-Katalog entsteht aus den heutigen Texten
   (mit Umlaut-Korrektur).
3. **EN-Übersetzung** als eigener Schritt nach abgeschlossener Extraktion
   (nie parallel zur Extraktion — Konfliktgarantie).
4. **Absicherung:** ESLint-Regel gegen JSX-String-Literale in `pages/`,
   `features/`, `components/` (Whitelist: Einheiten, Formelzeichen,
   Interpunktion); Render-Smoke-Test je Sprache; Pseudo-Locale-Lauf
   (überlange Texte) gegen Layoutbruch; Key-Paritätstest DE/EN.

### 5.4 Engine-Strings, Audit-Texte, Warnungen (harte Regeln)

| Kategorie | Beispiele | Regel |
|---|---|---|
| **UI-Chrome** | Labels, Buttons, Hilfe, Empfehlungen, Fehlertexte des Clients | übersetzen (i18n-Katalog) |
| **Vertrags-Tokens** (Werte, keine Texte) | `Passed`/`Failed`/`Invalid`, Modi (`Replicates`, `SingleReference`), `dataStatus` (`dummy`/`reference`) | UI mappt auf lokalisierte **Anzeige-Labels** (`tokens.*`); der Originaltoken bleibt im Tooltip/Detail sichtbar; Mapping ist reine Anzeige |
| **Engine-Freitexte** | Warnungstexte, Trace-Einträge, Explain-Dokumente, Berichtsinhalte, Formelquellen | **niemals übersetzen, niemals umformatieren** — verbatim (docs/15 §8.2). Sprache der Berichte = Sprache der Engine/des Profils |
| **Warnungen konkret** | `precision.too-few-values` + Engine-Text | Engine-Text verbatim; daneben optional übersetzte UI-Empfehlung aus `warnings.*` (klar als Empfehlung gekennzeichnet) |

Eine spätere Engine-Lokalisierung (Profil-/Warnungstexte mehrsprachig) wäre
eine **Engine-/Profil-Datenfrage**, kein UI-Thema — bewusst außerhalb dieser
Roadmap (Audit-Treue: ein Bericht hat genau eine Textfassung).

---

## 6. Visualisierung

### 6.1 Verfügbare Datenquellen (Inventar)

| Quelle | Felder (Auszug) | Visualisierungspotenzial |
|---|---|---|
| `calculate`-Response | `precisionStandardUncertainty`, `biasStandardUncertainty`, `biasResidualStandardUncertainty`, `combinedStandardUncertainty`, `expandedUncertainty`, `relativeUncertaintyPercent`, `coverageFactor`, reported-Werte, `warnings[]` (mit Codes) | Budget, Beiträge, Warnverteilung, Ergebnis-Karten |
| Trace (`calculate`/`explain`) | je Eintrag: Formel-ID, Version, Eingaben, Zwischenwerte, Ergebnis, Warnungen | Flow-/Abhängigkeitsgraph |
| `validate`-Response | Suiten → Fälle → `MetricComparison` (`expected`, `actual`, `tolerance`, `difference`, `passed`), Status-Tokens, `dataStatus` | Matrix/Heatmap, Toleranz-Charts |
| Projektobjekt | Replikate, Referenzen, Komponenten, Konzentrationsbereiche | Rohdaten-Sparklines, Checklisten-Status |
| Sitzung/Verlauf | `calculatedAt`, MRU | Trends erst mit Berechnungs-Historie (s. 6.3 V10) |

**Nicht vorhanden** (und daher nur mit additiver API möglich): prozentuale
Beitragsanteile, Berichts-Inhalt ohne Datei, u(c)-Funktionsverlauf.

### 6.2 Technik-Standard

Eine Chart-Schicht `ui/src/components/charts/` auf **Recharts**-Basis (SVG,
React-idiomatisch, theme-fähig; Alternative visx bei Spezialbedarf):
gemeinsame Theme-Tokens (Light/Dark), einheitlicher Hover-Tooltip (zeigt
**exakte Engine-Werte unverkürzt**, nur Trennzeichen lokalisiert),
A11y-Fallback (jedes Diagramm hat eine zugängliche Tabellen-/Textalternative).
Falls ein UI-Derivat unvermeidlich ist: isoliert in `viz/derived.ts`,
dokumentiert als „Anzeige-Näherung, nie berichts-/auditrelevant" (§10).

### 6.3 Visualisierungskatalog

| # | Visualisierung | Nutzen | Datenquelle | UI-Komponente | Aufwand | Risiken |
|---|---|---|---|---|---|---|
| V1 | **Unsicherheitsbudget-Balken** (u_precision, u_bias/residual, Zusatzkomponenten vs. u_c; horizontal, sortiert) | Kernaussage „Was dominiert?" auf einen Blick | calculate-Response; **Anteile (u_i²/u_c²) als additives `contributions[]` aus der Engine** (Application-Schicht, kein Rechenkern) | `BudgetChart` (Berechnung + Rail-Mini-Variante) | M (inkl. Vertragserweiterung) | Anteils-Berechnung darf nicht ins Frontend rutschen; Übergangslösung: Rohwert-Balken ohne Prozent |
| V2 | **Komponentenbeiträge in MetricCards** (Mini-Bar/Donut in Rail) | Dauerpräsenz des Budgets | wie V1 | `MetricCard`-Erweiterung | S (nach V1) | Platz in der Rail (→ §2.3) |
| V3 | **Warnungsverteilung** (Gruppierung nach Code-Präfix `precision.`/`bias.`/… mit Zähl-Badges) | Ordnung statt Liste; Sprungmarken | `warnings[].code` | `WarningPanel`-Ausbau | S | keins — reine Gruppierung, Texte verbatim |
| V4 | **Validierungs-Matrix/Heatmap** (Suiten × Fälle, Zellen Pass/Fail/Invalid, Klick → Detail) | Regressionsblick bei vielen Suiten | validate-Details (vorhanden) | `ValidationMatrix` | M | Zellenzahl (Virtualisierung ab ~50 Suiten) |
| V5 | **Toleranz-Ansicht je Metrik** (expected vs. actual mit Toleranzband, Bullet-Stil) | macht „knapp bestanden" sichtbar | `MetricComparison` (vollständig vorhanden) | `ToleranceBar` in Falldetails | S–M | keins — alle Werte aus Engine |
| V6 | **Rechenweg-Flow** (DAG: Eingaben → Formelknoten → Zwischen-/Endwerte; Klick → Trace-Eintrag) | Struktur des Rechenwegs erfassbar; Lern-/Audithilfe | Trace (Formel-IDs, Inputs, Intermediates) | `TraceFlow` (Layout: dagre/elk) | M–L | Layout-Komplexität; Zahlen strikt verbatim; Text-Trace bleibt führend |
| V7 | **Ergebnisdarstellung absolut ↔ relativ** (Umschalt-Karte, beide Werte stets sichtbar) | versteht den Berichtsmodus | calculate-Response (vorhanden) | `ResultPresentation` | S | keine stille Umrechnung — nur vorhandene Felder zeigen |
| V8 | **Exportvorschau** | Vertrauen vor dem Schreiben | **neuer additiver Endpunkt** `reports:render` (Inhalt ohne Datei) | `ReportPreview` (JSON strukturiert, PDF eingebettet) | M | PDF-Einbettung im WebView (Doc-14 R10: nie clientseitig rendern — nur anzeigen) |
| V9 | **u(c)-Kurve + Crossover-Punkt** (absoluter vs. relativer Anteil über Konzentration, Schnittpunkt markiert, Hover-Werte) | Brücke zur Berichtspraxis (Bereichsangaben) | **neuer additiver Auswertungs-Endpunkt** (Application komponiert bestehende Formeln über Stützstellen; Rechenkern unverändert) | `UncertaintyCurve` | L | neue Application-Logik braucht eigene Referenzfälle; fachlich nah an GUM-Vergleich → spät einplanen (P3) |
| V10 | **Trenddarstellung** (Ergebnis über Berechnungs-/Projektstände) | Methodenüberwachung über Zeit | erfordert lokale Berechnungs-Historie (neuer, klar als Komfort gekennzeichneter UI-Speicher; Audit bleibt der Bericht) | `HistorySparkline` | M–L | Scope-Falle Richtung QC-Software — bewusst P3, minimal halten |
| V11 | Histogramm + Coverage-Intervall (Monte-Carlo) | — | GUM-Phase 2.0, Daten vollständig aus Engine | nutzt Chart-Schicht | (GUM) | s. §7 |

Heatmaps/Matrixansichten sind mit V4 abgedeckt; weitere Matrizen
(Korrelationsmatrix) gehören zu §7.

---

## 7. Erweiterte Fachfunktionen (nur Planung)

Alles in diesem Abschnitt ist **Phase 2.0+ bzw. explizit zukünftig**; nichts
davon wird in dieser Ausbaustufe implementiert. Grundlage:
`docs/11-roadmap-gum-modul.md`.

### 7.1 Szenarioanalysen / What-if (frühester Kandidat, ohne Rechenkern-Änderung)

Fachlich heute schon möglich, weil die Engine beliebige Projektentwürfe
berechnet: Die UI hält **zwei Entwürfe** (Basis + Szenario als Kopie),
schickt beide an `calculate` und zeigt die **beiden Engine-Antworten** als
Diff (Kennzahlen nebeneinander, Budget-Charts V1 gespiegelt, Delta-Spalte).
Regeln: Die UI vergleicht nur Anzeigewerte zweier Engine-Ergebnisse, rechnet
keine Deltas „fachlicher" Natur selbst (Differenzbildung zur Anzeige ist
zulässiges Derivat, gekennzeichnet); Szenarien sind Sitzungszustand, kein
neues Dateiformat; Export weiterhin nur je Einzelprojekt (Vergleichsbericht
s. §8). Einordnung: P2/P3, reine UI + bestehende API.

### 7.2 GUM nach JCGM 100 (Phase 2.0)

- **Vorphase 1.1 (additiv, risikoarm):** Vertragsfelder `distribution`,
  `divisor`, `degreesOfFreedom`, Methoden-Diskriminator
  (`TopDown`/`GumGuf`/`GumMonteCarlo`/`Hybrid`). Die UI zeigt den
  Diskriminator ab dann als **Methoden-Badge** in Ergebnis, Rechenweg und
  Export — sichtbar, auch solange immer „TopDown".
- **UI-Flächen 2.0** (additiv, nur bei GUM-/Hybrid-Profil aktiv):
  **Messmodell-Editor** (Messgleichung + Eingangsgrößen: Symbol, Bestwert,
  Einheit, Typ A/B, Verteilung + Parameter, ν_i — wiederverwendet
  DataTableEditor/NumberInput), **Verteilungs-Dialog** je Größe
  (Normal/Rechteck/Dreieck/U-förmig/direkt; Divisor sichtbar),
  **Budget-Tabelle** als Kernansicht (u(x_i), c_i, Beitrag, relativer Anteil,
  ν_i) — visualisiert durch dieselbe `BudgetChart`-Komponente aus V1.
- **Sensitivitätsanalyse:** c_i = ∂f/∂x_i kommen vollständig aus der Engine
  (numerisch/analytisch, Phase 2.0); die UI zeigt Tornado-/Beitragssicht
  (Chart-Schicht vorhanden). Keine UI-seitige Ableitung, kein Formel-Parsing
  im Frontend (§10).
- **Korrelationsmatrix:** Editor als klar gekennzeichnete
  Fortgeschrittenen-Funktion; Default unkorreliert; bei gesetzten
  Korrelationen zeigt die UI die Engine-Warnung zu Welch-Satterthwaite.

### 7.3 Monte-Carlo nach JCGM 101 (Phase 2.0)

UI-Plan: **MC-Panel** mit Laufzahl, Konvergenztoleranz, **Seed (sichtbar,
editierbar, im Audit-Trail)** → Reproduzierbarkeit; Konvergenzdiagnostik
(adaptive Läufe, Stabilitätsanzeige aus Engine-Daten); **Histogramm** der
Ausgabeverteilung + **Coverage-Intervall** (symmetrisch/kürzestes) — alle
Verteilungsdaten liefert die Engine, die UI rendert ausschließlich (V11).

### 7.4 Hybrid & Vergleichsansichten

Hybridverfahren (empirische Top-down-Anteile als Eingangsgröße im
GUM-Budget) gemäß docs/11 §4. **Vergleichsansicht** Top-down vs. GUF vs.
Monte-Carlo mit JCGM-101-Konsistenzhinweis; hier dockt die u(c)-/
Crossover-Kurve (V9) final an. Die aktive Methode ist überall sichtbar —
keine stille Umschaltung (Leitsatz aus docs/11).

### 7.5 Voraussetzungen & Validierung

GUM/MC ist eine Hauptversion mit eigener Validierungskampagne
(JCGM-100-Anhang-H- und JCGM-101-§9-Beispiele als öffentliche Referenzfälle).
Diese Roadmap liefert die **Vorleistungen**: Chart-Schicht (V1/V11),
Hilfe-/Glossar-System (§3.4), Methoden-Badge (1.1), Szenario-Diff (7.1)
als UX-Muster für die Vergleichsansicht.

---

## 8. Export und Reporting

### 8.1 Analyse

Heute: Export PDF/CSV/JSON via Engine (`reports:export` schreibt Datei),
„Im Ordner zeigen", Explain-Vorbedingung mit Fehlerbehandlung. Das PDF ist
ein technischer Textbericht (`TextPdf`, absichtlich minimal). Keine
Vorschau, keine Varianten, kein Vergleich.

### 8.2 Maßnahmen

| Maßnahme | Beschreibung | Einordnung |
|---|---|---|
| **Berichtsvorschau** | Additiver Endpunkt `reports:render` (Format + Projekt → Inhalt, ohne Datei); UI zeigt JSON strukturiert bzw. PDF eingebettet (nur Anzeige, kein Client-Rendering) und bietet danach „Jetzt exportieren" | Engine.Host additiv + UI (V8) |
| **PDF-Verbesserungen** | Engine-seitige Strukturierung: Deckblatt (Projekt, Methode, Profilversion, Datum), Abschnitt Ergebnis (inkl. k, absolut/relativ), Budget-**Tabelle**, Warnungen, vollständiger Trace im Anhang. Bewusst tabellarisch — keine UI-erzeugten Diagramm-Bilder in Berichten (Audit-Regel §10); ein engine-seitig gerendertes Budget-Diagramm ist optional spätere Engine-Aufgabe | Infrastructure/Application (Exporter), kein Rechenkern |
| **Berichtsvarianten** | Additiver Parameter `variant`: `full` (heutiger Audit-Bericht), `technical` (ohne Deckblatt-Prosa, voller Trace), `management` (1 Seite: Ergebnis, erweiterte Unsicherheit mit k, Warnstatus, Methoden-/Profilangabe) | Engine.Host/Exporter additiv |
| **Audit-Bericht** | bleibt der heutige vollständige Bericht (`full`) — unverändert Wahrheitsanker; Varianten sind Teilmengen, nie abweichende Zahlen | — |
| **Vergleichsberichte** | Stufe 1 (mit §7.1): UI-Druckansicht des Szenario-Diffs, klar „Vergleich (nicht auditierbar)" gekennzeichnet; Stufe 2 (GUM 2.0): engine-seitiger Vergleichsbericht Top-down vs. GUM gemäß docs/11 §6 | Stufe 1 UI; Stufe 2 GUM |

---

## 9. Dashboard-Vision

Das Dashboard wird vom Status-Anzeiger zur **Kommandozentrale**: Es
beantwortet in dieser Reihenfolge „Woran arbeite ich? Was ist der nächste
Schritt? Ist alles gesund? Wo will ich hin?".

```
┌────────────────────────────────────────────────────────────────────┐
│ Projektkopf: Name · Profil · Provenance-Badge   [Nächster Schritt →]│
├──────────────┬──────────────┬──────────────┬───────────────────────┤
│ Engine-Status│ Letzte Berech.│ Warnungen   │ Validierung (letzter  │
│ (Statuskarte)│ + stale-Flag  │ nach Kateg. │ Lauf, Status-Token)   │
├──────────────┴──────────────┴──────────────┴───────────────────────┤
│ Projekt-Checkliste (§3.1)            │ Unsicherheitsbudget (V1,    │
│ ✓ Stammdaten  ✓ Präzision (12)       │ Mini-Variante, ab Ergebnis) │
│ ✓ Bias  ○ Berechnung (veraltet) …    │                             │
├──────────────────────────────────────┴─────────────────────────────┤
│ Zuletzt geöffnete Projekte (MRU, vorhanden)                        │
├────────────────────────────────────────────────────────────────────┤
│ Leerzustand stattdessen: [Demo öffnen] [Neues Projekt] [Laden]     │
└────────────────────────────────────────────────────────────────────┘
```

- **Kennzahlen/Statuskarten:** die vier heutigen Karten bleiben, bekommen
  Truncation-Fix, Klickziele und beim Berechnungsstand ein „veraltet"-Flag
  (`isDirty`).
- **Aufgaben:** ausschließlich **abgeleitete** nächste Schritte aus dem
  Projektstatus (§3.1) — bewusst keine eigene Task-/Todo-Verwaltung
  (Scope-Grenze).
- **Warnungen:** Zähler je Kategorie (V3) mit Sprung in den WarningHub.
- **Einstiegspunkte:** Leerzustand = drei Türen (Demo/Wizard/Laden, §3.3);
  mit Projekt = „Nächster Schritt"-CTA im Kopf.
- **Projektübersicht über mehrere Projekte** bleibt die MRU-Liste; eine
  echte Multi-Projekt-Verwaltung (Ordner-Scan, Status über Projekte hinweg)
  ist bewusst **nicht** Teil dieser Stufe (P3-Kandidat, erst mit
  Berechnungs-Historie V10 sinnvoll).

---

## 10. Architektur-Grenzen (Was die UI niemals tut)

Verbindliche Invarianten, geerbt aus `docs/15-ui-architektur.md` §8 und hier
für die neuen Features konkretisiert. **Jedes** Paket dieser Roadmap muss
dagegen geprüft werden:

1. **Keine Berechnungen.** Die UI berechnet keine Unsicherheiten, Anteile,
   Statistiken oder Toleranzen. Prozentanteile des Budgets kommen aus der
   Engine (`contributions[]`), nicht aus der UI.
2. **Keine Rechenwegsynthese.** Der Flow-Graph (V6) ordnet ausschließlich
   vorhandene Trace-Einträge an; er erfindet keine Knoten, Kanten oder
   Zwischenwerte und bleibt dem Text-Trace untergeordnet.
3. **Keine Formelinterpretation.** Die UI parst, evaluiert oder leitet keine
   Formeln ab — auch nicht für Tooltips oder den künftigen
   Messmodell-Editor (der Editor erfasst Text; Interpretation ist
   Engine-Sache der Phase 2.0).
4. **Keine Duplizierung von Engine-Logik.** Der Projektstatus (§3.1) prüft
   nur Vorhandensein/Anzahl von Eingaben, nie fachliche Gültigkeit
   (Mindestanzahlen, Plausibilität = Engine-Warnungen).
5. **Keine Reformatierung von Audit-Daten.** Engine-Strings (Warnungen,
   Trace, Explain, Berichte) werden verbatim gezeigt — nie übersetzt,
   gekürzt, gerundet oder umformuliert. Lokalisierte Labels gibt es nur für
   Vertrags-**Tokens** (Werte), mit sichtbarem Originaltoken.
6. **Keine clientseitige Berichtserzeugung.** Vorschau zeigt
   Engine-gerenderten Inhalt; UI-Diagramme wandern nicht in Berichte.
7. **Keine stille Methoden-/Modus-Umschaltung.** Jede Umschaltung
   (Darstellung absolut/relativ, künftig Methoden) ist eine sichtbare
   Nutzerentscheidung; der Berichtsinhalt bleibt davon unberührt.
8. **Keine Pfad-Konstruktion im WebView.** Dateipfade stammen ausschließlich
   aus Tauri-Dialogen/-Ressourcen (bestehende Regel, gilt auch für
   Demo-Ressourcen).
9. **Vertragsänderungen nur additiv** und über den Schema-→Codegen-Weg;
   `schemaVersion`-Disziplin; jede Erweiterung mit Schema-Beispiel + Tests.
10. **Derivat-Ausnahme eng gefasst:** Reine Anzeige-Derivate (z. B.
    Differenz zweier Engine-Ergebnisse im Szenario-Diff) sind nur zulässig,
    wenn sie (a) in `viz/derived.ts` isoliert, (b) als Näherung/Anzeige
    gekennzeichnet und (c) von Export/Trace/Bericht ausgeschlossen sind.

Durchsetzung: Review-Checkliste je PR (Punkte 1–10), ESLint-Regeln
(String-Literale §5.3, Importgrenzen für `viz/derived.ts`), bestehende
Schema-/Äquivalenztests als CI-Gate.

---

## 11. Priorisierte Roadmap

Aufwand: S < 1 PT · M = 1–3 PT · L > 3 PT (Netto-Personentage).

### P0 — Sichtbare Defekte und Sofort-UX (~4–6 PT)

| Paket | Inhalt | Nutzen | Aufwand | Risiken | Parallel? |
|---|---|---|---|---|---|
| **P0-1 Shell-Reparatur** | lg/xl-Rail-Umbruch verifizieren + fixen (Viewport-E2E 1100 px), Dashboard-Truncation, PageLayout-Standard (§2.4) | beseitigt täglich sichtbare Defekte; Fundament für alles Layout-Folgende | M | gering; berührt alle Seiten → als erstes, allein | ❌ exklusiv |
| **P0-2 ResultRail-Zustände** | einklappbar + Mini-Leiste + Overlay (§2.3), Persistenz | Platzgewinn auf kleinen Fenstern; Ergebnis nie weg | M | gering | nach P0-1 |
| **P0-3 Fehler-Empfehlungen** | `action`-Mapping + Buttons (§3.5), Warncode-Empfehlungen | aus Sackgassen werden Handlungen | S | keins | ✅ |
| **P0-4 Text-Sofortpass** | echte Umlaute in sichtbaren Texten, EmptyStates mit konkretem nächsten Schritt | Qualitätseindruck | S | Doppelarbeit mit P1-1 minimieren (nur sichtbare Strings, keine Struktur) | ✅ |

### P1 — Große Nutzerwert-Pakete (~16–22 PT)

| Paket | Inhalt | Nutzen | Aufwand | Risiken | Parallel? |
|---|---|---|---|---|---|
| **P1-1 i18n-Fundament** | §5 komplett: i18next, `language`-Setting, Extraktion, EN, Guards | Voraussetzung für Hilfe/Onboarding/EN-Markt | L (4–6 PT) | Konfliktgarantie in fast jeder Datei | ❌ exklusiv (Extraktionsphase) |
| **P1-2 Demo-Projekt** | §4 komplett: Template, Ressourcen-Bündelung, Einstiege, `dataProvenance`-Badge | größter Einzelhebel Erstkontakt | M (2–3 PT) | Vertragserweiterung klein; Demo-Werte gegen echte Engine fixieren | ✅ Spur A |
| **P1-3 Geführter Workflow** | §3.1–3.3: Projektstatus, Sidebar-Punkte, Nächster-Schritt, First-Run-Overlay, Wizard-Übergabe | roter Faden; Dashboard wird Kommandozentrale (Basis §9) | M (3–4 PT) | Status-Regeln diszipliniert ohne Fachbewertung halten (§10.4) | ✅ Spur A |
| **P1-4 Visualisierung Stufe 1** | Chart-Schicht + V1 (inkl. `contributions[]`), V2, V3, V5, V7 | Kernaussage sichtbar; Validierung lesbar | L (4–6 PT) | Anteils-Disziplin (§10.1); eine Vertragserweiterung | ✅ Spur B |
| **P1-5 Kontexthilfe** | §3.4: InfoTip, „Was eintragen?"-Boxen, Hilfe-Panel (statisch) | Verständlichkeit an der Stelle des Geschehens | M (3 PT) | Textpflege; braucht P1-1 | ✅ Spur C (nach P1-1) |

### P2 — Produktreife (~12–17 PT)

| Paket | Inhalt | Nutzen | Aufwand | Risiken | Parallel? |
|---|---|---|---|---|---|
| **P2-1 Validierungs-Matrix** | V4 Heatmap Suiten × Fälle | Regressionsüberblick | M | Virtualisierung bei vielen Suiten | ✅ |
| **P2-2 Exportvorschau + Varianten** | §8.2: `reports:render`, `variant` management/technical/full, PDF-Struktur | Vertrauen + Zielgruppenberichte | L | zwei additive Vertragsänderungen bündeln | ✅ (eigene Vertragswelle) |
| **P2-3 Kompaktmodus + Sidebar-Kollaps** | §2.5: density verdrahten, Icons-Sidebar, Breakpoint-Matrix final | kleine Displays | M | gering | ✅ |
| **P2-4 Onboarding-Tour** | geführte, abbrechbare Tour (nach Demo-Einstieg) | Tiefen-Erschließung | M | Tour-Müdigkeit — kurz halten | ✅ |
| **P2-5 Rail resizable** | §2.3 Stufe 2 | Komfort | S–M | gering | nach P0-2 |
| **P2-6 Rechenweg-Flow** | V6 DAG-Ansicht | Audit-/Lernhilfe | M–L | Layout-Aufwand; verbatim-Regel | ✅ |
| **P2-7 profiles:describe** | §3.4 Stufe 2: profilgetriebene Feldhilfen | Hilfe wird wartungsarm | M | Vertragserweiterung (bündeln mit P2-2) | mit P2-2 |

### P3 — Ausblick (vor/parallel zu GUM-Vorbereitung)

| Paket | Inhalt | Nutzen | Aufwand | Risiken | Parallel? |
|---|---|---|---|---|---|
| **P3-1 Szenario/What-if** | §7.1: Zwei-Entwürfe-Diff über echte Engine-Aufrufe + UI-Vergleichsdruck | Methodenentwicklung; UX-Muster für GUM-Vergleich | L | Derivat-Disziplin (§10.10) | ✅ |
| **P3-2 u(c)-Kurve + Crossover** | V9 inkl. additivem Auswertungs-Endpunkt | Berichtspraxis Bereiche; GUM-Brücke | L | neue Application-Logik → eigene Referenzfälle | ❌ nicht parallel zu anderen Vertragsänderungen |
| **P3-3 Berechnungs-Historie + Trends** | V10 minimal (lokal, Komfort) | Verlaufsblick | M–L | Scope-Falle QC-Software | ✅ |
| **P3-4 GUM-Vorphase 1.1** | additive Felder + Methoden-Badge (§7.2) | entkoppelt Phase 2.0 | M | additiv, risikoarm | als eigene Vertragswelle |

**GUM/Monte-Carlo Phase 2.0** bleibt außerhalb dieser Roadmap (Hauptversion,
eigene Validierungskampagne — docs/11 §9); diese Roadmap liefert die
Vorleistungen (Chart-Schicht, Hilfe-System, Methoden-Badge, Vergleichs-UX).

---

## 12. Umsetzungsempfehlung

### Empfohlene Reihenfolge (Wellen)

1. **Welle 0 — P0 komplett** (P0-1 zuerst und exklusiv, dann P0-2; P0-3/P0-4
   parallel dazu). Ein zusammenhängender Zug, ~1 Woche.
2. **Welle 1 — P1-1 i18n exklusiv.** Kurzer, konzentrierter
   Extraktionsdurchgang; niemand arbeitet parallel an UI-Texten.
3. **Welle 2 — drei parallele Spuren:**
   - Spur A: P1-2 Demo + P1-3 Workflow (gleiche Feature-Zone „project",
     idealerweise eine Person),
   - Spur B: P1-4 Visualisierung (enthält die einzige Vertragserweiterung
     dieser Welle: `contributions[]` + `dataProvenance` aus P1-2 **in einem
     Schema-/Codegen-PR bündeln**),
   - Spur C: P1-5 Kontexthilfe (startet nach i18n, textlastig).
4. **Welle 3 — P2:** P2-2 + P2-7 als gemeinsame Vertragswelle; P2-1, P2-3,
   P2-4, P2-5, P2-6 frei parallelisierbar.
5. **Welle 4 — P3:** P3-1/P3-3 parallel; P3-2 und P3-4 als getrennte
   Vertragswellen nacheinander.

### Was zusammen umgesetzt werden sollte

- **P0-1 + P0-2** (Shell und Rail — gleiche Dateien).
- **P1-2 + P1-3** (Demo und Workflow teilen Dashboard-Einstiege,
  First-Run und project-Feature).
- **Alle Vertragserweiterungen einer Welle in einem PR**
  (`contributions[]` + `dataProvenance`; später `reports:render` +
  `variant` + `profiles:describe`): ein Schema-Durchlauf, ein
  Codegen-Stand, ein Review.
- **P1-5 Hilfe-Inhalte + EN-Übersetzung** der neuen Texte im selben Zug.

### Was niemals parallel laufen darf

- **i18n-Extraktion (P1-1) mit irgendeinem anderen UI-Paket** —
  Merge-Konflikte in praktisch jeder Komponente.
- **Shell-/Layout-Umbau (P0-1/P0-2) mit Seiten-Features** — erst der
  Container-Standard, dann Inhalte.
- **Zwei Vertragserweiterungen gleichzeitig** in getrennten Branches —
  Schema-/Codegen-/Testkonflikte; immer bündeln oder sequenzieren.
- **Rail-Inhalts-Features (V2) mit Rail-Verhaltens-Umbau (P0-2/P2-5)** —
  erst Verhalten, dann Inhalt.

### Definition of Done (je Welle)

Bestehende Gates bleiben Pflicht: `dotnet test` (Wahrheitsanker),
`CI=1 npm test`, `npm run e2e`, `cargo check` — plus je Welle: neue
E2E-Abdeckung der gelieferten Flows (z. B. Demo-Flow End-to-End:
Demo öffnen → Berechnung → Rechenweg → Export), aktualisierte Screenshots
in `ui/`, Review gegen die Architektur-Grenzen aus §10.
