# Einheitliches Rundungssystem & Budget-Darstellung

> Status: **umgesetzt (nur Darstellung).** Reine Anzeige-/Erklärungs-Welle —
> keine Änderung an Berechnungen, Formeln, Unsicherheitsalgorithmen oder
> Engine-APIs. Die Engine bleibt alleinige Quelle aller Zahlen.

Diese Welle vereinheitlicht (A) die Rundung/Formatierung über das gesamte
Produkt und macht (B) das Unsicherheitsbudget für Laboranwender verständlicher.

---

## Teil A — Zentraler RoundingService

### A.1 Problem (Ist-Analyse)
Vor dieser Welle gab es **keine** zentrale Rundungslogik: `formatNumber`
(dünner `Intl.NumberFormat`-Wrapper) wurde an ~40 Stellen in 14 Dateien mit
ad-hoc `maximumFractionDigits` (4, 2, 20 …) aufgerufen. Die Engine liefert
bereits GUM-gerundete Werte (`reportedValue`, `reportedStandardUncertainty`,
`reportedExpandedUncertainty`) und einen strukturierten Deskriptor
`rounding`, **die UI ignorierte beides** und zeigte die ungerundeten Rohwerte.

### A.2 Quelle der Wahrheit
Die GUM-Rundung passiert in der **Engine** (Domain/Application), nicht im
Frontend. Beispiel-Deskriptor:

```
standardUncertaintyDigits=4; relativePercentDigits=2; resultDecimalPlaces=4; midpoint=AwayFromZero
```

`src/shared/lib/rounding.ts` ist der einzige Ort, der diesen Deskriptor
interpretiert und die Darstellung entscheidet (`parseRoundingDescriptor`,
`absoluteDecimals`, `relativeDecimals`, `formatRounded`, `formatMeasurement`,
`plainDecimals`).

### A.3 Fachliche Rundungsregeln (GUM)
1. **Unsicherheit zuerst runden** — die Engine rundet die Standardunsicherheit
   auf `standardUncertaintyDigits` signifikante Stellen.
2. **Messwert auf dieselbe Stelle** — Ergebnis und absolute Unsicherheiten
   werden auf `resultDecimalPlaces` Nachkommastellen angeglichen (in der Anzeige
   mit nachlaufenden Nullen, „padding", damit Wert und Unsicherheit dieselbe
   Stelle zeigen).
3. **Erweiterte Unsicherheit** — `U = k·uc` wird gleich behandelt (gleiche
   Stelle wie das Ergebnis).
4. **Relative Unsicherheit** — konsistent auf `relativePercentDigits` (Default 2)
   Nachkommastellen, ohne Stellenangleichung.
5. **Erweiterungsfaktor k** — informativ, max. 2 Nachkommastellen.

### A.4 Benutzereinstellung (neu)
`settings.roundingMode` + `settings.roundingDecimals` (persistiert):
- **Automatisch (Standard):** zeigt die GUM-gerundeten `reported*`-Werte mit den
  Stellen aus dem Engine-Deskriptor.
- **Manuell:** wendet eine feste Stellenzahl (0–10) auf die **Rohwerte** an
  (kein Doppelrunden). Steuerung unter *Einstellungen → Rundung*.

### A.5 Abgedeckte Anzeigebereiche
Ergebnis-Rail (Ergebnisseite), Unsicherheitsbudget (Diagramm + Tabelle),
Dashboard-Budget, Verlauf/Historie (Karte + Trendtabelle), Exportvorschau.
Eingabefelder (Präzision/Bias/NumberInput) bleiben bewusst **unberührt** — sie
sind Eingaben, keine Ergebnis-Darstellung. Die **Berichte selbst** (PDF/CSV/
JSON) werden von der Engine gerendert und runden dort bereits GUM-konform.

### A.6 Vorher / Nachher (Automatik, Deskriptor `resultDecimalPlaces=4`)
| Größe | Engine-Rohwert | Vorher (UI) | Nachher (UI) |
| --- | --- | --- | --- |
| Ergebniswert | 10.15 | `10,15` | `10,1500` (reportedValue, angeglichen) |
| Kombinierte u | 0.26931 | `0,26931` | `0,2693` (reported, GUM) |
| Erweiterte U | 0.53861 | `0,53861` | `0,5385` (reported, GUM) |
| Relativ % | 5.31 | `5,31` | `5,31` |

Manuell (2 Stellen) auf dieselben Werte: `10,15` · `0,27` · `0,54` · `5,31`.

---

## Teil B — Verständliches Unsicherheitsbudget

### B.1 Wie die Prozentwerte entstehen (Ist-Analyse)
Die Engine liefert je Komponente `standardUncertainty` (uᵢ),
`varianceContribution` (uᵢ²) und `relativeContributionPercent`. Letzteres ist
bereits der **Varianzanteil**: `100 · uᵢ² / Σ uⱼ²` (= `100 · uᵢ² / uc²`). Die
Anteile summieren sich zu 100 %. Die UI sortierte/rundete bisher nur und
beschriftete den Wert irreführend als „53 % Bias" — als wäre es ein
Unsicherheits-Betrag.

### B.2 Überarbeitete Terminologie (begründet)
„53 % Bias" suggeriert fälschlich, der Bias *sei* 53 % der Unsicherheit.
Tatsächlich ist es der **Varianzanteil**. Gewählte Bezeichnung:
**„Varianzanteil"** (primär, fachlich korrekt), erläutert über
**„Beitrag zur Gesamtunsicherheit"** in den Hilfetexten. Je Komponente werden
jetzt **drei** Werte transparent gezeigt:

| Größe | Bedeutung | Quelle |
| --- | --- | --- |
| Absoluter Beitrag | uᵢ (Standardunsicherheit der Komponente, in Einheit) | `standardUncertainty` |
| Varianzbeitrag | uᵢ² (Diagnosegröße, in Einheit²) | `varianceContribution` |
| Varianzanteil | 100·uᵢ²/uc² (% der Gesamtvarianz, Summe 100 %) | `relativeContributionPercent` |

### B.3 Hilfetexte (Tooltips / Erklärblock)
- **Was ist der Varianzanteil?** Beitrag der Komponente zur Gesamtvarianz
  (uᵢ²/uc²) — Einfluss, nicht Betrag.
- **Warum 100 %?** Die Anteile teilen die Gesamtvarianz vollständig auf.
- **Warum ist uc trotzdem kleiner?** Unsicherheiten addieren sich quadratisch
  (uc = √Σuᵢ²), nicht linear — uc ist kleiner als die Summe der Einzelbeiträge.

### B.4 Visualisierung & Ergebnisseite
Pareto-Darstellung beibehalten, Sortierung nach Beitrag (bestehend), dominante
Komponente (> 50 %) hervorgehoben (bestehend). Neu: durchgängige
Varianzanteil-Beschriftung in Achse/Legende/Tabelle/Tooltip, ein Erklär-Block
(`<details>`) und auf der Ergebnisseite der Hinweis: **„Budgetanteile sind keine
Unsicherheiten, sondern Varianzanteile."**

---

## Architekturgrenzen (eingehalten)
Keine Änderung an Berechnung, Formeln, Unsicherheitsalgorithmen, Engine-APIs,
Schemas, DTOs oder Codegen. `npm run codegen` erzeugt keinen Diff. Geändert
wurden ausschließlich UI-Darstellung, der settings-store (Anzeigeoption) und
i18n.
