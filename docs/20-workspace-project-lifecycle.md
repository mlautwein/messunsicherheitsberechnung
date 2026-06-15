# Workspace- / Projektlebenszyklus — Architekturanalyse & Redesign

> Status: **Analyse + Redesign-Plan, noch keine Implementierung.** Dieses
> Dokument erfuellt die Vorbedingung „erst Architektur verstehen und
> dokumentieren". Implementierung beginnt erst nach fachlicher Freigabe.
>
> Ziel: Der Nutzer soll **nicht mehr automatisch immer in einem geladenen
> Projekt landen**; Projektlebenszyklus und Workspace-Zustand sollen explizit,
> sichtbar und konsistent sein.
>
> Harte Grenzen (unveraendert): **keine Aenderung an Berechnungen, Formeln,
> Unsicherheitsalgorithmen oder Engine-APIs.** Diese Welle ist rein
> UI-/State-/Navigations-Architektur.

Bezug: [`14-ux-ui-konzept-typescript-ui.md`](./14-ux-ui-konzept-typescript-ui.md),
[`15-ui-architektur.md`](./15-ui-architektur.md),
[`17-ux-product-roadmap-v2.md`](./17-ux-product-roadmap-v2.md).

---

## 1. Vorgehensweise der Analyse

Untersucht wurden: Projektstore, Sessionstore, Dashboard, Routing, Projekt-
Laden/-Speichern (IO), Demodatenfluss, MRU, Unsaved-Changes-Mechanik und die
Statusableitung. Quellen (Stand der Analyse):

| Bereich | Datei(en) |
| --- | --- |
| Projektstore | `ui/src/stores/project-store.ts` |
| Sessionstore | `ui/src/stores/session-store.ts` |
| UI-/Client-State | `ui/src/stores/ui-store.ts` |
| MRU | `ui/src/stores/mru-store.ts`, `ui/src/components/RecentProjectsList.tsx` |
| Dashboard | `ui/src/pages/DashboardPage.tsx`, `ui/src/components/FirstRunCards.tsx` |
| Routing/Shell | `ui/src/app/router.tsx`, `ui/src/app/App.tsx`, `ui/src/app/layout/{Header,StatusBar}.tsx` |
| Projekt-IO | `ui/src/features/project/hooks/use-project-io.ts`, `features/project/components/ProjectIoPanel.tsx` |
| Demofluss | `ui/src/features/project/use-open-demo.ts`, `features/project/project-templates.ts` |
| Status/Workflow | `ui/src/features/project/project-status.ts`, `use-project-status.ts` |
| Unsaved Changes | `ui/src/app/UnsavedChangesGuard.tsx`, `shared/hooks/use-unsaved-changes-guard.ts` |

---

## 2. Ist-Architektur (Befund)

### 2.1 Projektstore (`project-store.ts`)
Einziger Schreibpfad fuer Projektdaten. Hält `project | null`, `uiMetadata`,
`path | null`, `isDirty`. Aktionen: `createProject` (markiert *dirty*, path
null), `setProject` (markiert *sauber*, z. B. nach Load), `patchProject`/
`patchUiMetadata` (markiert *dirty*), `markSaved`, `setPath`, **`clear`**
(setzt auf projektlos zurueck). **Wichtig: Default ist bereits `project = null`**
(„Phase 2.1: kein Projekt vorbelegt"). Projektwechsel/`clear` resetten
`calculation-store` und `session-store`.

### 2.2 Sessionstore (`session-store.ts`)
Sitzungs-Flags (Validierung gelaufen, Export erfolgt, Ergebnis gesehen).
Bewusst **nicht** persistiert. Wird bei Projektwechsel/`clear` zurueckgesetzt.
Sauber entkoppelt.

### 2.3 Routing (`router.tsx`, `App.tsx`)
`createBrowserRouter`; Index-Route = Dashboard. **Keine Loader, kein Redirect,
keine Auto-Erzeugung** eines Projekts. Pages werden lazy geladen. Es gibt keinen
Mechanismus, der beim Start ein Projekt lädt.

### 2.4 Demodatenfluss (`use-open-demo.ts`)
`useOpenDemoProject` ist eine **explizite Nutzeraktion** (Button), die das
synthetische Template lädt und auf das Dashboard navigiert. `showDemoData`
(ui-store) ist **standardmaessig `false`** — der Demo-Einstieg wird nur
angeboten, wenn der Nutzer ihn in den Einstellungen aktiviert. **Kein
Auto-Open.**

### 2.5 Dashboard (`DashboardPage.tsx`)
Behandelt den projektlosen Zustand bereits weitgehend:
- `!project` → `<FirstRunCards />`, Empfehlungen „Neues Projekt / Projekt
  öffnen / Demo", `projectHealthLabel = statusMissingProject`;
- Budget-, Checklisten-, Quick-Action- und Übersichts-Sektionen sind hinter
  `{project ? … : null}` gegated;
- MRU (`RecentProjectsList`) immer sichtbar.

### 2.6 Projekt-IO (`use-project-io.ts`, `ProjectIoPanel.tsx`)
`useLoadProject` (→ `setProject`, MRU-Upsert „opened"), `useSaveProject` (→
`markSaved`, MRU-Upsert „saved"). Pfad kommt aus Tauri-Dialog oder Textfeld.
Speichern verlangt immer einen Pfad. MRU markiert fehlende Dateien.

### 2.7 Shell-Anzeige (`Header.tsx`, `StatusBar.tsx`)
Header zeigt aktiven Projektnamen (oder `t.shell.noProject`), einen
*Dirty-Punkt* bei `isDirty`, und ein Synthetic-Badge bei Demo-Daten. StatusBar
zeigt Profil/Sprache/Datenquelle/berechnet/validiert. **Kein** kombinierter
Lebenszyklus-Status, **keine** Lifecycle-Aktionen (Neu/Öffnen/Speichern/
Schließen) in der Shell.

### 2.8 Unsaved Changes
`isDirty` im Store; `UnsavedChangesGuard`/`use-unsaved-changes-guard` fangen das
**Tauri-Fenster-Schließen** ab und verlangen Bestätigung. Funktioniert.

### 2.9 Pages ohne Projekt
- `PraezisionPage`, `BiasPage`: explizite `if (!project)`-Leerzustände.
- `ScenarioComparisonPage`: `EmptyState`.
- `BerechnungPage`: Panels hinter `{project ? …}`.
- `RechenwegPage`, `ExportPage`: gaten nur die Header-Action; Body delegiert an
  Panels, die den Leerfall intern behandeln.
- `ProjektPage`: rendert konditional.

---

## 3. Lückenanalyse (Ist vs. gewuenschtes Soll)

| Anforderung | Status heute | Lücke |
| --- | --- | --- |
| Start ohne Projekt | **erfüllt** (Store `null`, kein Auto-Load) | — (nur verifizieren/absichern per Test) |
| Kein Auto-Laden | **erfüllt** (`showDemoData=false`, kein Loader) | — |
| Dashboard „Kein Projekt"-Zustand | **weitgehend erfüllt** | Feinschliff/expliziter Leerzustands-Header |
| Neues Projekt | erfüllt (Wizard) | optional: globaler Einstieg |
| Projekt öffnen | erfüllt (IO-Panel/MRU) | optional: globaler Einstieg |
| Projekt speichern | erfüllt (IO-Panel) | **kein globaler „Speichern" (an Pfad gebunden)** |
| Speichern unter | implizit (Pfadfeld) | **keine getrennte „Speichern unter"-Semantik** |
| **Projekt schließen** | **fehlt** — `clear()` existiert, ist aber **nirgends verdrahtet** | **HAUPTLÜCKE** |
| Zuletzt verwendete | erfüllt (MRU) | — |
| Ungespeicherte Änderungen erkennen | erfüllt (`isDirty`, Guard) | Close muss Guard berücksichtigen |
| Workspace-Status Neu/Geändert/Gespeichert/Demo | **fehlt** (nur Dirty-Punkt + Demo-Badge) | **kein einheitlicher Lifecycle-Status** |
| Demo vs. Benutzerprojekt unterscheiden | teilweise (Synthetic-Badge/Provenance) | in Lifecycle-Status integrieren |
| Seiten ohne Projekt fehlerfrei | erfüllt | Rechenweg/Export-Leerzustände vereinheitlichen |

**Kernbefund:** Die App startet bereits projektlos und lädt nichts automatisch.
Die eigentlichen Lücken sind eng umrissen:
1. **Es gibt keine „Projekt schließen"-Aktion** (zurueck in den projektlosen
   Zustand) in der UI.
2. **Es gibt keinen einheitlichen, sichtbaren Workspace-Status**
   (Neu/Geändert/Gespeichert/Demo).
3. **Speichern vs. Speichern unter** sind nicht als getrennte Semantik
   modelliert.
4. Leerzustände sind uneinheitlich (manche Pages explizit, manche delegiert).

---

## 4. Soll-Architektur (Workspace-Modell)

### 4.1 Leitprinzipien
- **Explizit statt implizit:** kein automatisches Projekt; jeder Übergang
  (open/new/close) ist eine sichtbare Nutzeraktion.
- **Single source of truth bleibt `project-store`** — keine Parallelzustände.
- **Reine Anzeige-Ableitung** für den Status (keine Berechnung, keine
  Engine-Calls), konsistent mit den bestehenden Selektoren.
- **Keine Engine-/Formel-/Berechnungsänderung.**

### 4.2 Workspace-Status (abgeleitet, neu)
Neuer **reiner Selektor** `useWorkspaceStatus()` (Ableitung aus vorhandenem
Store-State, kein neuer persistierter Zustand):

| Status | Bedingung | Quelle |
| --- | --- | --- |
| `none` | `project === null` | project-store |
| `demo` | `project && uiMetadata.dataProvenance === "synthetic"` | project-store |
| `new` | `project && path === null && isDirty` (noch nie gespeichert) | project-store |
| `modified` | `project && path !== null && isDirty` | project-store |
| `saved` | `project && !isDirty` | project-store |

Anzeige: ein **WorkspaceStatusBadge** in Header und/oder StatusBar. `demo` und
`new/modified/saved` koennen kombiniert dargestellt werden (Demo ist Herkunft,
gespeichert/geändert ist Persistenzstand).

### 4.3 Projektlebenszyklus (Aktionen)
Zentralisiert in einem **`useWorkspaceActions()`**-Hook (kapselt Store +
Navigation + Unsaved-Guard), damit Header-Menü, Dashboard und Tastenkürzel
denselben Pfad nutzen:

- **Neu** → Wizard (bestehend); bei Dirty zuerst Unsaved-Bestätigung.
- **Öffnen** → IO-Load / MRU (bestehend); bei Dirty zuerst Bestätigung.
- **Speichern** → wenn `path` gesetzt: direkt `useSaveProject` mit `path`;
  sonst Fallback auf „Speichern unter".
- **Speichern unter** → Pfadwahl (Tauri-Dialog / Textfeld), dann speichern,
  `setPath` + `markSaved`.
- **Schließen** *(neu)* → bei Dirty Unsaved-Bestätigung; danach
  `project-store.clear()` (resettet calculation/session automatisch) und
  Navigation auf Dashboard (= projektloser Zustand).

### 4.4 Startzustand & Navigation
- Start: projektlos (bereits so). Dashboard zeigt den expliziten „Kein Projekt
  geöffnet"-Zustand mit klaren Einstiegen (Neu/Öffnen/Demo wenn aktiviert).
- Schließen führt deterministisch zurück auf das Dashboard im projektlosen
  Zustand.
- Alle Seiten zeigen ohne Projekt einen **kontextuellen Leerzustand**
  (vereinheitlicht über eine kleine `RequireProject`-Hülle bzw. konsistente
  `EmptyState`-Nutzung) und werfen keine Fehler.

### 4.5 Demo vs. Benutzerprojekt
`dataProvenance` (`synthetic`/`real`) bleibt die Unterscheidung. Demo-Projekte
sind sichtbar als `demo` markiert (Badge), zählen lifecycle-seitig aber wie ein
normales (ungespeichertes) Projekt — Speichern/Schließen funktionieren gleich.

---

## 5. Vorgeschlagene Änderungen (Dateiebene, additiv)

> Noch nicht umgesetzt — Plan zur Freigabe.

**Neu:**
- `ui/src/features/workspace/workspace-status.ts` — reine Statusableitung
  (`WorkspaceStatus`-Typ + `getWorkspaceStatus`).
- `ui/src/features/workspace/use-workspace-status.ts` — Selektor-Hook.
- `ui/src/features/workspace/use-workspace-actions.ts` — new/open/save/saveAs/
  **close** mit Unsaved-Guard + Navigation.
- `ui/src/features/workspace/components/WorkspaceStatusBadge.tsx`.
- `ui/src/features/workspace/components/ProjectMenu.tsx` — Lifecycle-Menü in der
  Shell (Neu/Öffnen/Speichern/Speichern unter/Schließen).
- `ui/src/features/workspace/index.ts`.
- ggf. `ui/src/components/RequireProject.tsx` — einheitliche Leerzustands-Hülle.

**Geändert (minimal):**
- `app/layout/Header.tsx` — WorkspaceStatusBadge + ProjectMenu einbinden.
- `pages/DashboardPage.tsx` — Leerzustand/Statusanzeige feinschleifen
  (vorhandene Logik wiederverwenden).
- `pages/{Rechenweg,Export,Projekt}Page.tsx` — Leerzustände vereinheitlichen.
- `shared/i18n/messages.{de,en}.ts` — neue Labels (Schließen, Speichern unter,
  Statusnamen, Leerzustände). **Symmetrisch.**
- evtl. `app/UnsavedChangesGuard.tsx` — Schließen-Aktion über denselben Guard.

**Bewusst NICHT geändert:** `stores/calculation-store`, Engine-Client,
Endpoints, Schemas, Domain/Application/Engine.Host, jegliche Rechen-/Formel-/
Unsicherheitslogik.

---

## 6. Teststrategie

**Unit**
- `workspace-status.test.ts`: alle 5 Status aus Store-Kombinationen
  (none/demo/new/modified/saved).
- `use-workspace-actions.test.ts(x)`: close → `clear` + Navigation; save vs.
  saveAs Pfadlogik; Dirty-Guard wird konsultiert.
- WorkspaceStatusBadge-Render je Status.

**Integration (RTL + MSW)**
- Dashboard projektlos: Leerzustand + Einstiege sichtbar, keine
  Projekt-Sektionen.
- Öffnen → Status `saved`; Bearbeiten → `modified`; Speichern → `saved`;
  Schließen → `none` + Dashboard.
- Pages ohne Projekt: rendern Leerzustand ohne Fehler.

**E2E (Playwright)** — gefordert:
- Neues Projekt (Wizard) → Projekt aktiv, Status `new`.
- Öffnen (MRU/IO) → Status `saved`.
- Speichern → Dirty weg, Status `saved`.
- Schließen → projektloser Zustand, Dashboard-Leerzustand.
- Ungespeicherte Änderungen: Schließen/Öffnen mit Dirty → Bestätigungsdialog;
  Abbrechen behält Projekt, Bestätigen verwirft.

Bestehende E2E (`unsaved-changes.spec.ts`, `recent-projects.spec.ts`,
`demo-flow.spec.ts`, `project-wizard.spec.ts`, `shell.spec.ts`) als Regression
beibehalten/erweitern.

---

## 7. Risiken

| Risiko | Gegenmaßnahme |
| --- | --- |
| Doppelte Lifecycle-Pfade (Shell-Menü vs. IO-Panel) divergieren | Gemeinsamer `useWorkspaceActions`-Hook als einzige Quelle |
| Schließen verliert ungespeicherte Daten | Pflicht-Unsaved-Guard vor `clear` |
| Leerzustände erzeugen Render-Fehler/Null-Zugriffe | `RequireProject`-Hülle + Tests je Page |
| i18n-Lücken (neue Labels) | Symmetrische de/en-Pflege, durch Typecheck erzwungen |
| E2E-Flakiness bei Dialogen | Stabile `data-testid`, deterministische Selektoren (vgl. bestehende Specs) |
| Scope-Creep in Berechnung/Engine | Harte Grenze (§Nicht-Ziele); reine UI/State-Welle |

---

## 8. Offene Entscheidungen (vor Implementierung zu klären)

1. **Lifecycle-Aktionen-Ort:** globales Shell-Menü (Header) **und/oder**
   Dashboard-Aktionen? (Empfehlung: Shell-`ProjectMenu` als kanonischer Ort,
   Dashboard verlinkt darauf.)
2. **Speichern unter im Browser-Dev:** ohne Tauri-Dialog nur Textfeld — genügt
   das, oder eigener Mini-Dialog?
3. **Status-Anzeigeort:** Badge im Header, in der StatusBar oder beides?
4. **„Speichern" ohne Pfad:** still auf „Speichern unter" fallen (Empfehlung)
   oder Button deaktivieren?

---

## 9. Nicht-Ziele dieser Welle

- Keine Änderung an Berechnungen, Formeln, Unsicherheitsalgorithmen.
- Keine Änderung an Engine-APIs, Schemas, DTOs, Codegen-Verträgen.
- Kein neuer persistierter Zustand für den Lifecycle-Status (rein abgeleitet).
- Keine Mehrprojekt-/Tab-Verwaltung (ein aktives Projekt bleibt das Modell).

---

*Ende der Analyse/Planung. Implementierung erst nach Freigabe; Reihenfolge:
Status-Selektor → Actions-Hook (inkl. Close) → Shell-Menü/Badge →
Leerzustände → Tests.*
