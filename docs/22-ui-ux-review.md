# UI/UX- & Design-Review

> Status: **Review/Bestandsaufnahme.** Reine Analyse — keine Codeänderung.
> Stand: 2026-06-15, nach Merge von PR #18 (`main` @ `09dba71`).
> Grundlage: Lesen des UI-Quellcodes (`ui/src`) **plus live visueller Durchgang**
> über den Vite-Dev-Server (5 gerenderte Zustände, siehe §3).

---

## 1. Gesamturteil

Eine **überdurchschnittlich reife, professionell gebaute Desktop-Laboroberfläche**.
Token-basiertes Designsystem, durchdachte Severity-Semantik, saubere i18n-Trennung
(Sprache ≠ Anzeige-Locale), tabellarische Ziffern für Messwerte, solide Tastatur-/
Landmark-Grundlage. **Keine kritischen (P1) Mängel.** Der größte Hebel liegt nicht
in Einzelbugs, sondern in **kognitiver Last des Dashboards**, **Robustheit (kein
globaler ErrorBoundary)** und einigen **Konsistenz-/Semantik-Feinheiten** bei
Farben und Tokens.

Schweregrade: **P1** = bald beheben · **P2** = spürbare Verbesserung · **P3** =
Politur.

---

## 2. Stärken (bewusst hervorgehoben)

- **Designsystem** (`ui/src/styles/index.css`): vollständige HSL-Tokens
  (Spacing/Radius/Shadow/Typo/Density), semantische Severity-Farben, kompletter
  Light/Dark-Satz, dedizierte Chart-Palette. Alpha-fähig via `hsl(var(--token))`.
- **Metrologie-gerechte Typografie:** `font-variant-numeric: tabular-nums` global
  und an Messwerten → ausgerichtete Ziffern. Genau richtig für ein Unsicherheitstool.
- **Shell-Architektur** (`ui/src/app/layout/LayoutShell.tsx`): Skip-Link,
  `<header>/<main tabindex=-1>/<footer>`-Landmarks, Flexbox statt
  breakpoint-gekoppeltem Grid (kein Spaltenversatz 1024–1279), Ergebnis-Rail auf
  jeder Breite über die Mini-Leiste präsent.
- **Navigation** (`ui/src/app/layout/AppSidebar.tsx`): gruppiert, aktiver
  `NavLink`-Status, dezente Status-Punkte mit `aria-label`-Anreicherung
  („Präzision, vollständig"), Collapsed-Modus mit `title` + sr-only-Label.
- **i18n:** DE/EN-Parität strukturell durch `Messages = typeof de` erzwungen;
  Locale strikt nur Darstellung.
- **Guidance-Tiefe:** Onboarding, Checklist, NextStep, FirstRun, HelpBox,
  InfoTip, Empty-States, EngineErrorAlert.
- Mehrere `aria-live`/`role=alert|status`-Stellen → ordentliche dynamische Ansagen.

---

## 3. Visueller Durchgang (durchgeführt)

Live über den Vite-Dev-Server gerendert und begutachtet (ohne .NET-Engine, daher
keine echte Berechnung/Budget-Visualisierung). Begutachtete Zustände:

1. Dashboard, **kein Projekt, Light**, 1280 px.
2. Dashboard, **kein Projekt, Dark**, 1280 px.
3. Dashboard, **Demo-Projekt geladen, Dark**, 1280 px.
4. **Einstellungen**, Dark, 1280 px (inkl. neue „Rundung"-Karte).
5. Dashboard, **Demo-Projekt geladen, schmal (1000 px)**.

**Positiv bestätigt:**
- **Dark-Mode ist sauber:** klare Kartenränder, lesbarer `muted-foreground`-Text,
  kein „Schwarz auf Schwarz". Der unter D vermutete Kontrastzweifel ist *kein*
  Problem.
- **Responsive-Collapse intentional & sauber** (1000 px): Sidebar → Icon-Leiste,
  Rail → Mini-Leiste (immer präsent), Status-Cluster blendet sich aus, kein
  horizontaler Overflow. Bestätigt F1 als bewusstes Desktop-Verhalten.
- **Workspace-Karte entdoppelt:** im Leerzustand nur Status; mit Projekt
  „Speichern / Speichern unter / Projekt schließen" + Status-Badge („Demo").
- **Provenance** durchgängig sichtbar („Synthetische Daten"-Badge im Header).
- **Neue Rundungs-Einstellung** sauber dargestellt (Modus + GUM-Hinweis).

**Visuell entdeckte Befunde (neu, siehe §4 V1–V2 und A1).**

Lokal nachstellen:
```
cd ui && npm run dev      # http://localhost:5173
```
Theme-Umschalter oben rechts; Fenster schmaler ziehen für die eingeklappte Shell;
Demo via Einstellungen → „Demodaten anzeigen" → „Demo öffnen".

---

## 4. Findings nach Kategorie

### A. Kognitive Last & Informationsarchitektur
| # | Schwere | Befund | Empfehlung |
|---|---|---|---|
| A1 | **P2** | Das Dashboard stapelt viele konkurrierende „Was tun?"-Flächen: `OnboardingCardSystem` + `WorkspaceCard` + `FirstRunCards` + `DashboardRecommendations` + `ProjectChecklist` + `NextStepCard` + Health-Summary (`ui/src/pages/DashboardPage.tsx`). **Visuell bestätigt:** im Leerzustand erscheint „Neues Projekt" über drei Flächen verteilt; bei geladenem Projekt zeigen „Erste Schritte" (**2 von 6**) und „Projektstatus" (**5/7, 71 %**) **zwei verschiedene Fortschrittszahlen** für denselben Workflow. | Eine **Guidance-Hierarchie** definieren: genau *eine* primäre Handlungsaufforderung und *eine* Fortschrittsmetrik je Zustand. Onboarding/Checklist/NextStep konsolidieren. |
| A2 | P3 | Bei geladenem Projekt sind Verlauf, Budget, Empfehlungen, Health gleichzeitig sichtbar → langes Scrollen. | Sekundäres (History/Health-Detail) in Tabs/Akkordeon bündeln. |

### B. Datenvisualisierung / Farb-Semantik
| # | Schwere | Befund | Empfehlung |
|---|---|---|---|
| B1 | **P2** | `BudgetChart.categoryColor` färbt **Bias = `--warning` (Amber)** (`ui/src/components/charts/BudgetChart.tsx`). Amber ist im System die *Warn*-Severity (auch der „dominant >50 %"-Hinweis ist amber) → vermischt „Datenkategorie" mit „Problem". | Die **dedizierten Chart-Tokens** nutzen — `--chart-precision/bias/additional` existieren bereits in `index.css`, werden aber ignoriert (Chart nutzt `--primary/--warning/--info` direkt). Auf eine severity-unabhängige Datenpalette umstellen. |
| B2 | P3 | Kategorie-Unterscheidung primär über Farbe (Legende vorhanden, keine Muster). | Für Farbfehlsicht zusätzliche Textlabels/Patterns. (Der Tabellen-Fallback ist a11y-seitig bereits vorbildlich.) |

### C. Robustheit
| # | Schwere | Befund | Empfehlung |
|---|---|---|---|
| C1 | **P2** (für ein Desktop-Tool grenzwertig P1) | **Kein globaler ErrorBoundary** (keiner im Code). Ein Render-Fehler in einer Lazy-Page reißt die ganze App in den Weißbildschirm. | Top-Level-`ErrorBoundary` in `ui/src/app/providers` mit freundlichem Fallback, plus per-Route-Boundary um den `<Outlet/>`. |

### D. Accessibility (Feinschliff — Basis ist gut)
| # | Schwere | Befund | Empfehlung |
|---|---|---|---|
| D1 | P3 | `InfoTip` (`ui/src/components/InfoTip.tsx`): Button hat `aria-haspopup="dialog"`, der Inhalt aber `role="tooltip"` — Rollen-Mismatch; Tooltips sollen keinen interaktiven Inhalt tragen. | Entweder echtes `role="dialog"` mit Fokus-Management **oder** konsistentes Tooltip-Muster (`aria-describedby`, kein `haspopup`). |
| D2 | P3 | Rail-Overlay nutzt `role="dialog" aria-modal="true"` (`ui/src/app/layout/ResultRail.tsx`) mit Esc + Fokus-Rückgabe, aber **ohne echte Fokus-Falle** — Tab kann hinter das Overlay wandern. | Fokus-Trap ergänzen oder `aria-modal` entfernen, wenn bewusst nicht-modal. |
| D3 | P3 | Kein `prefers-reduced-motion`. `animate-pulse`-Skeletons/Transitions laufen immer. | `motion-reduce:`-Varianten respektieren. |
| D4 | P3 | `NumberInput` (`ui/src/components/NumberInput.tsx`) ohne `aria-invalid`/Fehlerkopplung bei ungültiger Eingabe (Parse → `null` ohne sichtbares Feedback). | Bei Parse-Fehler `aria-invalid` + Hinweis. |

### E. Konsistenz & Wartbarkeit
| # | Schwere | Befund | Empfehlung |
|---|---|---|---|
| E1 | **P2** | **Kompaktmodus ist fragil** (`ui/src/styles/index.css`, `@layer components`): Die Compact-Overrides zielen auf Tailwind-Utility-Klassennamen (`.p-4`, `.py-2`, `.space-y-3`). Ändert eine Komponente `p-4`→`p-3`, bricht die Dichte still. | Auf die bereits definierten Density-Tokens (`--density-card-padding` etc.) umstellen und Komponenten diese nutzen lassen, statt CSS an Utility-Namen zu koppeln. |
| E2 | P3 | Token-/Radius-Inkonsistenz: `Input`/`Button` nutzen `--density-control-height` + `rounded-control`; `NumberInput` hat hartes `h-9` + `rounded-md` → schrumpft im Kompaktmodus nicht mit. | `NumberInput` auf dieselben Tokens heben. |
| E3 | P3 | `PageHeader` (`ui/src/components/PageHeader.tsx`) hat einen `actions`-Prop, den `PageLayout` nie nutzt (PageLayout baut den Header-Flex selbst) → toter Pfad + doppelte Header-Logik. | `actions` aus `PageHeader` entfernen oder PageLayout darüber rendern lassen. |
| E4 | P3 | Nur **eine** native `<select>`-Stelle (Einstellungen) ohne Select-Primitive → optisch/fokus-seitig inkonsistent. | Bewusst nativ lassen (a11y ok) oder ein `Select`-Primitive ergänzen. |

### F. Responsive
| # | Schwere | Befund | Empfehlung |
|---|---|---|---|
| F1 | P3 | Nur **ein** Breakpoint (`useIsWideLayout`, 1280 px). 1024–1279 bekommt die komplett eingeklappte Shell. Für eine Electron/Tauri-Desktop-App akzeptabel. | Falls Fenster <1100 px real vorkommen, Zwischenstufe prüfen; sonst Desktop-only dokumentieren. |

### G. Im visuellen Durchgang gefundene Defekte
| # | Schwere | Befund | Empfehlung |
|---|---|---|---|
| V1 | **P2** | **MetricCard-Werte/Labels werden abgeschnitten.** Im „Projektstatus"-Raster (`xl:grid-cols-6`, `ui/src/pages/DashboardPage.tsx` + `ui/src/components/MetricCard.tsx`) zeigt der Engine-Status auf 1280 px „**Engin**" statt „Engine getrennt", die Überschrift „**PROJEKTSTAT**" statt „Projektstatus". Bei 6 Spalten sind die Karten für diese Inhalte zu schmal. | Werte umbrechen lassen statt clippen, kürzere Werte/Labels (z. B. „getrennt"), oder weniger Spalten (4) bzw. `auto-fit/minmax`. |
| V2 | P3 | Die Ergebnis-Rail („ERGEBNIS / Noch kein Ergebnis") ist **auf jeder Seite** präsent — auch auf der **Einstellungen**-Seite, wo sie keinen Bezug hat und nur horizontalen Platz belegt. | Rail auf Seiten ohne Ergebnis-Kontext (Einstellungen, Projekt-IO) standardmäßig einklappen. |

---

## 5. Priorisierte Quick-Wins

1. **MetricCard-Truncation beheben** (V1) — sichtbarer Defekt, kleiner CSS-Fix.
2. **Globaler ErrorBoundary** (C1) — höchster Robustheitsgewinn, ~1 Komponente.
3. **Chart-Tokens statt Severity-Farben** im Budget (B1) — semantische Klarheit, kleiner Diff.
4. **Dashboard-Guidance konsolidieren** (A1) — größter wahrgenommener UX-Gewinn.
5. **Density-Tokens statt Utility-Klassen-Overrides** (E1) — entschärft eine stille Bruchstelle.
6. A11y-Feinschliff `InfoTip`/Overlay-Fokus/reduced-motion (D1–D3) — günstig, rundet die solide Basis ab.

---

## 6. Bezug zur jüngsten Welle (PR #18, Rundung/Budget/Workspace)

- **Rundung/Budget** sind rein darstellungsseitig sauber umgesetzt (zentraler
  `RoundingService`, Varianzanteil-Terminologie, Hilfetexte). Offene visuelle
  Frage: Lesbarkeit der drei Werte (absoluter Beitrag / Varianzbeitrag /
  Varianzanteil) je Budgetzeile auf schmaler Rail — in §7 zu prüfen.
- **Workspace-Karte** wurde bereits entdoppelt (keine konkurrierenden
  Einstiegsknöpfe mehr zu FirstRunCards). Denselben Maßstab auf die übrigen
  Dashboard-Guidance-Flächen anwenden (A1).

---

## 7. Visuelle QA-Checkliste (lokal abzuarbeiten)

**Light/Dark (Theme-Umschalter oben rechts):**
- [ ] Kontrast der `muted-foreground`-Texte in beiden Themes (WCAG AA).
- [ ] Severity-Badges (info/warning/danger/success) gut unterscheidbar, Text lesbar.
- [ ] Dark-Mode: Karten-Ränder/Schatten sichtbar, kein „Schwarz auf Schwarz".

**Leerzustand (kein Projekt):**
- [ ] Genau eine klare primäre Aktion erkennbar? (vgl. A1 — sind es zu viele Karten?)
- [ ] „Kein Projekt"-Status im Workspace-Badge korrekt.

**Projekt geladen (Demo via Einstellungen → Demodaten → „Demo öffnen"):**
- [ ] Workspace-Status „Demo"/„Gespeichert"/„Geändert" plausibel.
- [ ] Checkliste, NextStep, Empfehlungen widersprechen sich nicht.
- [ ] Sidebar-Status-Punkte stimmen mit dem Fortschritt überein.

**Budget (benötigt Engine-Berechnung):**
- [ ] Bias-Balken-Farbe wirkt nicht wie eine Warnung (B1).
- [ ] Drei Werte je Zeile auf der schmalen Rail lesbar/nicht abgeschnitten.
- [ ] Erklär-`<details>` und „Anteile ≠ Unsicherheiten"-Hinweis verständlich.

**Responsive:**
- [ ] Fenster auf ~1100 px: Sidebar + Rail eingeklappt, Mini-Leiste sichtbar.
- [ ] Kein horizontaler Overflow in Tabellen (Budget/Verlauf/Validierung).

**Dichte:**
- [ ] Einstellungen → Dichte „Kompakt": Paddings/Zeilenhöhen reduzieren sich überall
      konsistent (vgl. E1 — Stellen suchen, die sich *nicht* verdichten).

---

*Ende des Reviews. Auf Wunsch setze ich einzelne Findings um (z. B. ErrorBoundary
oder Budget-Chart-Tokens) — jeweils als eigener Branch/PR.*
