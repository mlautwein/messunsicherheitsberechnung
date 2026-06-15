# Technische Spezifikation: GUM / GUF / Monte-Carlo

> Status: **Spezifikation, keine Implementierung.** Dieses Dokument beschreibt
> fachlich und technisch verbindlich die naechste Hauptausbaustufe (Phase 2.0).
> Es aendert kein Verhalten und enthaelt keinen Code. Es konkretisiert das
> Konzept aus [`docs/11-roadmap-gum-modul.md`](./11-roadmap-gum-modul.md) und
> baut auf der bereits ausgelieferten additiven Vertrags-/UI-Vorphase auf
> ([`docs/gum-vorphase-1-1-abschlussbericht.md`](./gum-vorphase-1-1-abschlussbericht.md)).
>
> Verbindliche Grundprinzipien (uebernommen aus dem MVP):
> **keine stille Umrechnung, keine stille Methodenumschaltung, keine
> Frontend-Berechnung, Determinismus, kultur-invariante Serialisierung, alles
> auditierbar.**

Bezugsdokumente: [`11-roadmap-gum-modul.md`](./11-roadmap-gum-modul.md) (Konzept),
[`13-engine-api.md`](./13-engine-api.md) (API-Vertrag),
[`09-vollstaendige-teststrategie.md`](./09-vollstaendige-teststrategie.md) (Teststrategie),
[`08-fachliches-datenmodell.md`](./08-fachliches-datenmodell.md) (Datenmodell),
[`reference-validation-priority-a.md`](./reference-validation-priority-a.md) (Referenzfaelle).

---

## 0. Ausgangslage (Ist-Stand)

Bereits vorhanden und **nicht erneut zu erfinden**:

- Enum `UncertaintyMethodKind { TopDown, GumGuf, GumMonteCarlo, Hybrid }`
  (`Messunsicherheit.Domain.Models.Enums`), JSON-Feld `methodKind`.
- `UncertaintyProject.MethodKind` (Default `TopDown`) und
  `UncertaintyResult.MethodKind` (Rechenkern setzt heute hart `TopDown`).
- GUM-Vorphasenfelder auf Zusatzkomponenten (`MeasurementData.cs`):
  `distribution` (string), `divisor` (double?), `degreesOfFreedom` (double?).
- UI-Methoden-Badge auf Dashboard / Berechnung / Rechenweg / Export; Export-
  Metadaten fuehren `methodKind`; Save/Load roundtrippt die Vorphasenfelder.
- Engine-API-Konventionen: Endpunkte `/v1/<resource>:<verb>`, Envelope
  `EngineResponse<T>` = `{ schemaVersion: "1.0", engine, result, error }`,
  Warn-/Fehlercodes punktiert (`bereich.detail`), `DomainWarning { code,
  severity(Info|Warning|Error), message }`, JSON-Schemas unter
  `schemas/engine-api/`, Beispielpaare unter `samples/engine-api/`.

Dieses Dokument spezifiziert, was darauf **additiv** aufsetzt.

---

## 1. Zielbild

### 1.1 Was soll GUM/GUF leisten?

Bottom-up-Auswertung nach **JCGM 100 (GUM)**: Aus einem expliziten Messmodell
`Y = f(X1, ..., Xn)` und charakterisierten Eingangsgroessen wird die kombinierte
Standardunsicherheit `uc(y)` durch **lineare Unsicherheitsfortpflanzung (GUF =
GUM Uncertainty Framework)** berechnet:

```
uc^2(y) = Σ_i ci^2 · u^2(xi)  +  2 · Σ_{i<j} ci · cj · u(xi) · u(xj) · r(xi,xj)
```

mit Sensitivitaetskoeffizienten `ci = ∂f/∂Xi`, effektiven Freiheitsgraden
`ν_eff` (Welch-Satterthwaite) und erweiterter Unsicherheit `U = k · uc(y)`.
GUF liefert zusaetzlich das Unsicherheitsbudget (Beitragstabelle).

### 1.2 Was soll Monte Carlo leisten?

Auswertung nach **JCGM 101 (GUM Supplement 1)**: Propagation der **Verteilungen**
(nicht nur der Unsicherheiten) durch das Modell. Pro Lauf werden alle `Xi` aus
ihren PDFs gezogen, `Y = f(...)` ausgewertet und die Ausgabeverteilung
aufgebaut. Ergebnis: Schaetzwert (Mittelwert), Standardunsicherheit (Std.abw.),
Ueberdeckungsintervall, Histogramm-/Quantildaten. MC ist exakt fuer
Nichtlinearitaeten und nicht-normale Ausgaben und dient gleichzeitig als
**Validierungsreferenz** fuer GUF.

### 1.3 Was bleibt TopDown?

Der bestehende ISO-11352-/Nordtest-Kern (`UncertaintyCalculator`) bleibt
**unveraendert** und bleibt der Default. TopDown wird nicht ersetzt, nicht
intern auf GUM umgeleitet und nicht "verbessert". GUM/MC sind eine zweite,
**explizit gewaehlte** Methode. Die bereits existierende
[`uncertainty:evaluate-curve`](./13-engine-api.md)-Logik (u(c)-Kurve) bleibt
ebenfalls TopDown.

### 1.4 Sichtbare Trennung der Methoden

- Jedes Ergebnis traegt `methodKind` (existiert). GUM-Ergebnisse setzen
  `GumGuf` bzw. `GumMonteCarlo`, Hybrid setzt `Hybrid`.
- **Getrennte Endpunkte** je Methode (kein "magischer" Sammelendpunkt mit
  Auto-Wahl): `calculate` (TopDown), `gum:evaluate` (GUF), `montecarlo:run`.
- UI, Trace, Export und History zeigen die Methode unuebersehbar an (Badge,
  Trace-Wurzel, Berichtskopf, History-Spalte).
- **Keine automatische Methodenwahl.** Eine Empfehlung ("MC empfohlen, da
  GUF-Konsistenzpruefung fehlschlug") ist erlaubt; die Auswahl trifft der Nutzer.

---

## 2. Normative / fachliche Grundlage

| Quelle | Rolle | Nutzung im Tool |
| --- | --- | --- |
| **JCGM 100:2008 (GUM)** | Grundnorm Unsicherheitsfortpflanzung | GUF-Kern, Welch-Satterthwaite, `k`-Faktor; Annex-H-Beispiele als Referenzfaelle |
| **JCGM 101:2008 (Supplement 1, Monte Carlo)** | Verteilungspropagation | MC-Verfahren, adaptive Konvergenz (§7.9), Konsistenzpruefung GUF↔MC (§8), Beispiele (§9) |
| **JCGM 102** (optional, spaeter) | mehrere Ausgangsgroessen | Nicht-Ziel der ersten Stufe; Architektur soll es nicht verbauen |
| **ISO/IEC 17025** | Auditierbarkeit/Rueckverfolgbarkeit | Vollstaendiger, reproduzierbarer Audit-Trail inkl. Seed, Modell, Verteilungen, Versionen |
| **ISO 11352 / Nordtest NT TR 537** | aktuelle TopDown-Methodik | Bleibt eigenstaendig; GUM ist Ergaenzung, kein Ersatz |

### 2.1 Lizenz-/Quellenlage

JCGM 100 und JCGM 101 sind ueber das BIPM **frei** verfuegbar. Damit sind die
offiziellen Rechenbeispiele direkt als oeffentliche Referenzfaelle nutzbar
(Vorteil gegenueber ISO 11352). Das ist der zentrale Validierungshebel
(siehe §13).

### 2.2 Abgrenzung zu ISO-11352-TopDown

- TopDown ist **empirisch** (Validierungs-/QC-Daten, RSS aus Praezision/Bias/
  Zusatz), GUM ist **modellbasiert** (Messgleichung + Einzelgroessen).
- TopDown fuehrt i. d. R. keine Freiheitsgrade/Verteilungen explizit; GUM
  verlangt beides explizit.
- **Auditierbarer Unterschied:** Ein Ergebnis darf nie suggerieren, es sei
  zugleich TopDown und GUM. Methode, Eingangsdaten und Profilversion sind je
  Ergebnis eindeutig.

---

## 3. MethodKind-Modell

Werte (bestehend, unveraendert): `TopDown`, `GumGuf`, `GumMonteCarlo`, `Hybrid`.

| MethodKind | Eingang | Rechenweg | Endpunkt |
| --- | --- | --- | --- |
| `TopDown` | Validierungs-/QC-Daten | ISO 11352 RSS (heute) | `/v1/calculate` |
| `GumGuf` | Messmodell + Eingangsgroessen | lineare Fortpflanzung + WS | `/v1/gum:evaluate` |
| `GumMonteCarlo` | Messmodell + Verteilungen | Verteilungspropagation | `/v1/montecarlo:run` |
| `Hybrid` | TopDown-Anteil als Eingangsgroesse im GUM-Budget | GUF oder MC | `/v1/gum:evaluate` bzw. `/v1/montecarlo:run` |

### 3.1 Sichtbarkeit

- **UI:** vorhandenes Methoden-Badge (Vorphase) wird um `GumGuf`/`GumMonteCarlo`/
  `Hybrid` farbig/textlich differenziert; GUM-spezifische Panels nur sichtbar,
  wenn ein Messmodell vorliegt.
- **Trace:** Trace-Wurzel benennt Methode + Modellversion + (bei MC) Seed/Laufzahl.
- **Export:** Berichtskopf und Export-Metadaten fuehren `methodKind`, Seed und
  Konvergenzstatus (erweitert die bestehende Export-Metadatenanzeige).
- **History:** lokale History (vgl. `history-store`) erhaelt eine
  Methodenspalte; Trendvergleich mischt **nicht** stillschweigend Methoden,
  sondern kennzeichnet sie. History bleibt lokale Komfortfunktion, kein Audit.

---

## 4. Datenmodell

Additiv. Neue Aggregatwurzel **`MeasurementModel`**, optional an
`UncertaintyProject` haengend. Fehlt das Modell → reines TopDown-Verhalten,
unveraendert. Persistenz: portables, versioniertes JSON; neue Felder optional.

### 4.1 Messmodell (`MeasurementModel`)

| Feld | Typ | Bedeutung |
| --- | --- | --- |
| `id` | string | stabile Modell-ID |
| `expression` | string | Messgleichung `f` als parsebarer Ausdruck (siehe §11.3) |
| `measurand` | `Measurand` | Ausgangsgroesse `Y` |
| `inputs` | `InputQuantity[]` | Eingangsgroessen `Xi` |
| `correlations` | `CorrelationEntry[]?` | optionale Korrelationen (Default leer = unkorreliert) |
| `constants` | `NamedConstant[]?` | benannte Konstanten ohne Unsicherheit |
| `modelVersion` | string | fachliche Version des Modells (Audit) |

### 4.2 Messgroesse (`Measurand`)

`symbol` (string, z. B. `Y`/`c`), `name`, `unit`. Keine eigene Unsicherheit
(ergibt sich aus der Auswertung).

### 4.3 Eingangsgroesse (`InputQuantity`)

| Feld | Typ | Bedeutung |
| --- | --- | --- |
| `symbol` | string | eindeutiges Symbol, muss in `expression` vorkommen |
| `name` | string | Klartext |
| `unit` | string | Einheit (rein deklarativ; keine Auto-Umrechnung, §16) |
| `estimate` | number | Schaetzwert `xi` (Bestwert) |
| `type` | `A` \| `B` | Ermittlungsart (Typ A statistisch, Typ B sonstige Info) |
| `distribution` | enum | Verteilung (siehe §5); wiederverwendet Vorphasenfeld `distribution` |
| `distributionParams` | object | verteilungsspezifische Parameter (siehe §5) |
| `standardUncertainty` | number? | `u(xi)`; falls leer, aus Verteilung+Params abgeleitet |
| `divisor` | number? | Divisor zur Standardunsicherheit (Vorphasenfeld) |
| `degreesOfFreedom` | number? | `νi` (Vorphasenfeld; Typ B ⇒ optional ∞) |
| `sensitivity` | number? | optional vorgegebener `ci` (sonst numerisch ermittelt) |
| `provenance` | string? | rein beschreibende Datenherkunft (synthetic/real) |

### 4.4 Korrelationen (`CorrelationEntry`)

`symbolA`, `symbolB`, `coefficient` ∈ [-1, 1]. Intern in eine symmetrische
**Kovarianzmatrix** ueberfuehrt (Diagonale = `u(xi)^2`). Default: keine Eintraege
= Einheitskorrelation 0 (unkorreliert).

### 4.5 Constraints (Validierung des Datenmodells)

- jedes `symbol` eindeutig und in `expression` referenziert (und umgekehrt:
  keine freien Variablen ausser `inputs`/`constants`);
- `distributionParams` vollstaendig und gueltig je Verteilung (§5);
- abgeleitete oder gesetzte `u(xi) ≥ 0`, endlich;
- `degreesOfFreedom > 0` falls gesetzt (Typ A: ganzzahlig `n-1` empfohlen);
- Korrelationsmatrix muss **positiv semidefinit** sein (sonst Fehler
  `correlation.not-positive-semidefinite`);
- `points`/`runs`/`seed` (siehe §4.7) innerhalb der konfigurierten Grenzen.

### 4.6 Typ A / Typ B

- **Typ A:** aus wiederholten Beobachtungen; `u(xi) = s/√n`, `νi = n-1`. Optional
  uebernimmt das Modell vorhandene TopDown-Praezision als Typ-A-Eingang (Hybrid, §9).
- **Typ B:** aus anderer Information (Kalibrierschein, Datenblatt); Verteilung +
  Halbbreite/`(U,k)`; `νi` standardmaessig ∞ (faellt aus Welch-Satterthwaite).

### 4.7 Seeds und Simulationsparameter (`MonteCarloSettings`)

| Feld | Typ | Default/Grenze | Bedeutung |
| --- | --- | --- | --- |
| `seed` | uint64 | Pflicht (oder serverseitig erzeugt+zurueckgegeben) | Reproduzierbarkeit |
| `runs` | int | Default z. B. 1e6, hartes Max (z. B. 1e7) | Anzahl Laeufe `M` |
| `adaptive` | bool | true | adaptives Verfahren JCGM 101 §7.9 |
| `targetCoverage` | number | 0.95 | Ueberdeckungswahrscheinlichkeit `p` |
| `intervalType` | enum | `shortest` \| `symmetric` | Intervallwahl |
| `numericalTolerance` | object | aus signifikanten Stellen `ndig` | Konvergenzziel `δ` |
| `blockSize` | int | z. B. 1e4 | Laeufe je adaptivem Block |

Seed und alle Parameter wandern in Trace und Bericht (Audit-Pflicht).

---

## 5. Unterstuetzte Verteilungen

`distribution` ist ein **geschlossener Katalog** (Enum), kein Freitext. Nicht
gelistete Verteilungen sind ein Fehler (`distribution.unsupported`) — keine
"versteckten" Verteilungen (§16).

Notation: `a` = Halbbreite, `U` = erweiterte Unsicherheit, `k` = Erweiterungsfaktor.

### 5.1 Normal (`normal`)
- **Parameter:** `(U, k)` **oder** `standardUncertainty`.
- **u(xi):** `U / k` bzw. direkt `u`.
- **Sampling:** `xi + u · Z`, `Z ~ N(0,1)` (z. B. Box-Muller/Ziggurat, deterministisch).
- **Validierung:** `k > 0`, `U ≥ 0`.
- **UI-Erklaerung:** "Normalverteilung, z. B. aus Kalibrierschein (U, k)."

### 5.2 Rechteck / Gleichverteilung (`rectangular`)
- **Parameter:** Halbbreite `a` (oder `min`/`max`).
- **u(xi):** `a / √3`.
- **Sampling:** `xi + a · (2·Uᵤ − 1)`, `Uᵤ ~ U(0,1)`.
- **Validierung:** `a ≥ 0` bzw. `max > min`.
- **UI:** "Gleiche Wahrscheinlichkeit innerhalb der Grenzen (z. B. Aufloesung)."

### 5.3 Dreieck (`triangular`)
- **Parameter:** Halbbreite `a` (symmetrisch); optional `mode`.
- **u(xi):** `a / √6`.
- **Sampling:** Summe zweier U(0,1) bzw. inverse CDF.
- **Validierung:** `a ≥ 0`.
- **UI:** "Werte zur Mitte hin wahrscheinlicher."

### 5.4 U-foermig / Arcsine (`uShaped`)
- **Parameter:** Halbbreite `a`.
- **u(xi):** `a / √2`.
- **Sampling:** `xi + a · sin(2π·Uᵤ)` bzw. arcsine-Inverse.
- **Validierung:** `a ≥ 0`.
- **UI:** "Werte an den Raendern wahrscheinlicher (z. B. periodische Effekte)."

### 5.5 Student-t (`studentT`)
- **Parameter:** `scale` (≈ `u`), `degreesOfFreedom ν`.
- **u(xi):** `scale · √(ν/(ν−2))` fuer `ν > 2` (sonst Warnung `distribution.t-undefined-variance`).
- **Sampling:** `Z/√(W/ν)`, `Z~N(0,1)`, `W~χ²(ν)`.
- **Validierung:** `ν > 0`; fachlich sinnvoll v. a. bei kleinen Typ-A-Stichproben.
- **UI:** "Schwerere Raender bei kleinen Stichproben."

### 5.6 Empirisch / sample-based (`empirical`) — optional, spaetere Welle
- **Parameter:** Stichprobenwerte oder Quantil-Tabelle.
- **u(xi):** Stichproben-Std.abw.
- **Sampling:** Bootstrap/Resampling oder inverse empirische CDF.
- **Validierung:** Mindeststichprobengroesse; nur fuer MC sinnvoll, fuer GUF nur
  ueber abgeleitete `u`/`ci`.
- **UI:** "Direkt aus gemessenen Werten." **Nicht-Ziel der ersten Stufe** (§16).

> **GUF-Hinweis:** Fuer GUF zaehlt je Verteilung nur der Divisor → `u(xi)`. Die
> Verteilungsform wirkt sich erst im MC-Sampling aus. Beide Pfade nutzen
> denselben Katalog/Parameter, damit GUF und MC konsistent sind.

---

## 6. GUF-Rechnung (JCGM 100)

### 6.1 Sensitivitaetskoeffizienten `ci = ∂f/∂Xi`
- **Standardpfad: numerisch**, zentrale finite Differenzen
  `ci ≈ (f(...,xi+h,...) − f(...,xi−h,...)) / (2h)`, Schrittweite `h` aus
  `xi`-Skala (z. B. `h = ε^(1/3)·max(|xi|, scale)`), deterministisch.
- **Optional: analytisch** (symbolische Ableitung bekannter Bausteine) als
  Gegenprobe; Abweichung > Toleranz ⇒ Warnung `gum.sensitivity-mismatch`.
- Vorgegebene `sensitivity` (§4.3) hat Vorrang, wird aber gegen den numerischen
  Wert plausibilisiert.

### 6.2 Lineare Unsicherheitsfortpflanzung
`uc^2(y) = Σ ci^2 u^2(xi)` (unkorreliert) bzw. erweiterte Form mit
Korrelationen (§6.3). Beitrag je Zeile `|ci|·u(xi)` und relativer Anteil
`ci^2 u^2(xi) / uc^2` fuer die Budget-Tabelle.

### 6.3 Kovarianzmatrix
Aus `u(xi)` (Diagonale `u^2`) und Korrelationskoeffizienten:
`uc^2(y) = cᵀ Σ c` mit Sensitivitaetsvektor `c`. Σ muss positiv semidefinit sein.

### 6.4 Freiheitsgrade & Welch-Satterthwaite
```
ν_eff = uc^4(y) / Σ_i ( ci^4 · u^4(xi) / νi )
```
Typ B ⇒ `νi → ∞` (Term entfaellt). Bei gesetzten Korrelationen ist die
Standardform **nicht** gueltig ⇒ Warnung `gum.dof-with-correlation` und
Empfehlung MC.

### 6.5 Erweiterte Unsicherheit
`U = k(ν_eff, p) · uc(y)`. `k` aus t-Quantil zum Niveau `p` und `ν_eff`
(t-Tabelle als **konfigurierbare Profildaten**, nicht hart im Code). Sind keine
Freiheitsgrade gepflegt ⇒ konfigurierbarer Default `k = 2` mit Hinweis.

### 6.6 Grenzen der Linearisierung
GUF setzt naehrungsweise Linearitaet um die Bestwerte und (fuer `k`)
naeherungsweise Normalitaet der Ausgabe voraus. Bei starker Nichtlinearitaet
oder deutlich nicht-normaler Ausgabe ist GUF nur eine Naeherung ⇒ MC-Pruefung
(§8). Diese Grenze wird im Ergebnis transparent als Warnung gefuehrt, **nicht**
still korrigiert.

---

## 7. Monte-Carlo-Rechnung (JCGM 101)

### 7.1 RNG, Seed, Wiederholbarkeit
- Deterministischer, qualitativ hochwertiger PRNG (z. B. PCG64 / xoshiro256**),
  **nicht** `System.Random` als Vertrag.
- **Seed ist Pflicht** (vom Client gesetzt oder serverseitig erzeugt und im
  Ergebnis zurueckgegeben). Gleicher Seed + gleiche Eingaben ⇒ bit-identische
  Ergebnisse (Regressionstest, §13). RNG-Algorithmus + Seed stehen im Trace.
- Bei Parallelisierung: deterministisches Stream-Splitting (z. B. Counter-based
  RNG / Sub-Streams je Block), damit das Ergebnis **lauf- und thread-unabhaengig**
  reproduzierbar bleibt.

### 7.2 Anzahl Simulationen & adaptive Konvergenz
- Start mit `runs` (oder adaptiv ab Mindestzahl). **Adaptives Verfahren nach
  JCGM 101 §7.9:** in Bloecken (`blockSize`) rechnen, bis die numerische
  Standardabweichung der interessierenden Groessen (`y`, `u(y)`,
  Intervallgrenzen) unter die Toleranz `δ` faellt, die aus der geforderten Zahl
  signifikanter Stellen `ndig` folgt: `δ = ½ · 10^(floor(log10|u(y)|) − ndig + 1)`.
- Hartes Maximum (`runs`-Cap) verhindert Endlosrechnung ⇒ bei Nicht-Konvergenz
  Warnung `montecarlo.not-converged`.

### 7.3 Sampling & Korrelationen
- Je Eingangsgroesse aus ihrer PDF (§5).
- Korrelierte Eingaenge: gemeinsames Sampling ueber **Cholesky-Zerlegung** der
  Kovarianzmatrix (fuer normalverteilte Anteile); fuer gemischte/nicht-normale
  Korrelationen dokumentierte Naeherung mit Warnung.

### 7.4 Ergebnisverteilung & Statistik
- **Mittelwert** `ȳ` = Schaetzwert der Messgroesse.
- **Standardabweichung** `s(y)` = Standardunsicherheit `u(y)`.
- **Ueberdeckungsintervall** zum Niveau `p`:
  - `symmetric`: `[ȳ − U, ȳ + U]` ueber Quantile `(1−p)/2`, `(1+p)/2`;
  - `shortest` (Default): kuerzestes Intervall, das Anteil `p` der sortierten
    Stichprobe enthaelt (probabilistisch symmetrisch nur bei symmetrischer PDF).
- **Histogramm-/Quantildaten**: Bin-Kanten + Zaehlungen und/oder Quantiltabelle
  fuer die UI (die Engine liefert aggregierte Daten, **nicht** die Rohstichprobe;
  Speichergrenze, §11.6).

### 7.5 Performance
- Streaming-Aggregation (Welford fuer Mittelwert/Varianz, reservoir-/online-
  Quantilschaetzer oder zwei-Pass mit Block-Speicherung) statt Halten aller `M`
  Werte. Optionale Parallelisierung mit deterministischen Sub-Streams (§7.1).
- Zielgroessenordnung: `M = 1e6` in wenigen Sekunden fuer einfache Modelle;
  Modelle mit teurem `f` koennen laenger dauern ⇒ Asynchronitaet (§10.4).

---

## 8. Vergleich GUF vs. Monte Carlo

### 8.1 Wann vergleichen?
Auf Anforderung (eigener Vergleichs-Use-Case) oder automatisch, wenn beide
Ergebnisse fuer dasselbe Modell vorliegen. Der Vergleich **berechnet nicht neu**
und waehlt **nicht automatisch** eine Methode aus.

### 8.2 Konsistenzkriterium (JCGM 101 §8)
Vergleiche die Intervallgrenzen von GUF (`ȳ ± U`) und MC. Numerische Toleranz
`δ` aus `ndig` signifikanten Stellen von `u(y)`. Gilt
`|GUF-Grenze − MC-Grenze| ≤ δ` fuer beide Grenzen ⇒ GUF gilt als **validiert**.

### 8.3 Warnungen bei Abweichung
Ueberschreitet die Differenz `δ` ⇒ `gum.guf-mc-inconsistent` (Severity Warning)
mit Empfehlung, das MC-Ergebnis zu berichten. Kein stilles Ersetzen.

### 8.4 Darstellung im UI
Vergleichsansicht: GUF vs. MC (und optional TopDown) nebeneinander —
Schaetzwert, `u(y)`, Intervall, `ndig`/`δ`, Konsistenzstatus (validiert /
abweichend) mit Hinweis. Klar als Fortgeschrittenenansicht.

---

## 9. Hybrid-Modell

### 9.1 Idee
Empirische TopDown-Anteile (z. B. Praezision aus QC) gehen als **einzelne
Eingangsgroesse** mit eigener Verteilung und `νi` in das GUM-Budget ein.
Ergebnis `methodKind = Hybrid`.

### 9.2 Erlaubt
- TopDown-Praezision als Typ-A-Eingang `u = s/√n`, `ν = n−1`.
- TopDown-Bias-Restunsicherheit als zusaetzlicher Typ-B-Beitrag.
- Klare, sichtbare Kennzeichnung jeder uebernommenen Groesse (Herkunft im Trace).

### 9.3 Gefaehrlich / verboten
- **Doppelzaehlung:** dieselbe Streuung darf nicht zugleich im TopDown-RSS und
  als GUM-Eingang erscheinen ⇒ Pflicht-Check, Warnung `hybrid.double-counting`.
- Stilles Mischen ohne Kennzeichnung.
- Korrelationen zwischen uebernommenen TopDown-Anteilen ignorieren, wenn sie
  fachlich bestehen.

### 9.4 Audit-Hinweise
Jede uebernommene Groesse traegt Herkunft (TopDown-Quelle, Datenstand) im
Trace; der Bericht weist Hybrid-Eingaenge separat aus.

---

## 10. API-Design (additiv)

Konvention: `/v1/<resource>:<verb>`, Envelope `EngineResponse<T>`. Alle neuen
Endpunkte sind **additiv**; bestehende bleiben unveraendert.

### 10.1 `profiles:describe`-Erweiterungen (additiv)
Bestehende Antwort erhaelt optionale Felder:
`supportedMethods` (Liste aus `UncertaintyMethodKind`), `supportedDistributions`
(Verteilungs-Enum), `defaultCoverageFactor`, `tQuantileTableId`. Die UI liest
daraus, welche Methoden/Verteilungen ein Profil anbietet (kein Hardcoding).

### 10.2 `POST /v1/gum:evaluate`
- **Request:** `{ project, model }` (`model` = `MeasurementModel`, §4) bzw.
  `model` referenziert das im Projekt hinterlegte Messmodell.
- **Response (`GumEvaluateResult`):** `methodKind: "GumGuf"`, `measurand`
  (Schaetzwert, `uc`, `U`, `k`, `ν_eff`, Einheit), `budget` (Zeilen mit
  `symbol`, `estimate`, `distribution`, `u`, `ci`, `contribution`,
  `relativeContribution`, `νi`), `coverage` (`p`, Intervall), `warnings`,
  `trace`. Synchron (GUF ist guenstig).

### 10.3 `POST /v1/montecarlo:run`
- **Request:** `{ project, model, settings }` (`settings` = `MonteCarloSettings`, §4.7).
- **Response (`MonteCarloResult`):** `methodKind: "GumMonteCarlo"`, `measurand`
  (Mittelwert, `u(y)`), `coverage` (`p`, `intervalType`, Grenzen), `histogram`
  (Bins/Counts), `quantiles`, `runsExecuted`, `converged`, `seed`,
  `rngAlgorithm`, `numericalTolerance`, `warnings`, `trace`.
- **Synchron** mit hartem `runs`-Cap (Welle 3). Asynchron erst bei Bedarf (10.4).

### 10.4 Async-Variante (nur falls noetig, spaetere Welle)
Wenn `runs` × Modellkosten ein Sync-Zeitbudget sprengt:
- `POST /v1/montecarlo:run` antwortet `202` mit `{ jobId, status: "running" }`.
- `POST /v1/montecarlo:status` → `{ jobId, status: running|done|error|cancelled,
  progress, partial? }`.
- `POST /v1/montecarlo:cancel` → bricht den Job deterministisch ab.
- Jobs sind in-process, ephemer, **nicht** persistiert (kein Audit-Ersatz).
- **Empfehlung:** erste Stufe **synchron mit Cap**; Async ist Optimierung.

### 10.5 Result-DTOs
Neue `$defs` in `common.schema.json`: `measurementModel`, `inputQuantity`,
`distributionParams` (oneOf je Verteilung), `correlationEntry`,
`monteCarloSettings`, `gumEvaluateResult`, `budgetLine`, `monteCarloResult`,
`coverageInterval`, `histogramBin`. Antwort-Envelopes als eigene Schema-Dateien
(`gum-evaluate.{request,response}.schema.json`,
`montecarlo-run.{request,response}.schema.json`) mit Beispielpaaren unter
`samples/engine-api/` (Schema-Test, §13).

### 10.6 Error Codes (Severity Error, brechen die Auswertung)
`model.empty-expression`, `model.parse-error`, `model.unknown-symbol`,
`model.free-variable`, `distribution.unsupported`, `distribution.invalid-params`,
`correlation.not-positive-semidefinite`, `montecarlo.invalid-settings`,
`montecarlo.seed-missing`, `gum.singular-jacobian`.

### 10.7 Warning Codes (Severity Info/Warning, Ergebnis bleibt gueltig)
`gum.sensitivity-mismatch`, `gum.dof-with-correlation`,
`gum.coverage-factor-defaulted`, `gum.guf-mc-inconsistent`,
`gum.nonlinearity-suspected`, `montecarlo.not-converged`,
`montecarlo.seed-generated`, `montecarlo.correlation-approximation`,
`distribution.t-undefined-variance`, `hybrid.double-counting`. Punktierte
Namespaces, konsistent mit bestehenden Codes (`precision.*`, `bias.*`, `curve.*`).

---

## 11. Engine-Architektur

### 11.1 Schichtung (unveraendert in der Verantwortung)
- **Domain** (`Messunsicherheit.Domain`): reine Fachlogik, keine UI-/Infra-/HTTP-
  Abhaengigkeit. Neu: Verteilungs-Strategien, Sensitivitaets-Evaluator,
  GUF-Kombination, Welch-Satterthwaite, MC-Engine, Formel-Parser/-Evaluator,
  RNG-Abstraktion. Passend zur bestehenden `Formulas/Strategies`-Struktur.
- **Application** (`Messunsicherheit.Application`): neue Use Cases
  `EvaluateGumUncertaintyUseCase`, `RunMonteCarloUseCase`,
  `CompareGufVsMonteCarloUseCase`; Ports fuer Profile/Repos wie heute
  (`ICalculationProfileRepository` etc.). Spiegelt die vorhandene
  `Analysis/`-Struktur (vgl. `EvaluateUncertaintyCurveUseCase`).
- **Engine.Host** (`Messunsicherheit.Engine.Host`): nur HTTP-Mapping
  (`HttpHost`), DTOs (`EngineDtos`), Service-Verdrahtung (`EngineService`).
  Keine Fachlogik.
- **Infrastructure**: Serialisierung/Persistenz der neuen Modelle (portables
  JSON, kultur-invariant).
- **UI** (TypeScript): siehe §12.

### 11.2 Keine UI-Berechnung
Strikt wie bei `evaluate-curve`: die UI baut nur Requests und visualisiert
Engine-Werte. Keine Sensitivitaeten, kein Sampling, keine Intervalle im Frontend.

### 11.3 Formel-Parser — ja, aber eng begrenzt
- **Ja**, ein eigener, sicherer, deterministischer Ausdrucks-Parser/-Evaluator
  (kein `eval`, kein dynamischer Code, kultur-invariante Zahlen).
- Unterstuetzte Grammatik (erste Stufe, bewusst klein): `+ − * / ^`, Klammern,
  unaeres Minus, Funktionen `sqrt, exp, ln, log10, sin, cos, tan, abs`,
  Konstanten (`pi`, benannte `constants`), Variablen = Input-Symbole.
- **Keine** vollstaendige Symbolalgebra in der ersten Stufe (§16). Analytische
  Ableitung optional/spaeter; numerische Differenzen sind der Standardpfad.

### 11.4 Deterministische Simulation
RNG-Abstraktion mit explizitem Seed; bit-reproduzierbar inkl. Parallelisierung
(Counter-based Sub-Streams). Determinismus ist Vertrag und Testkriterium (§13).

### 11.5 Performance / Parallelisierung
Streaming-Statistik (§7.5), blockweise adaptive Konvergenz, optional parallele
Bloecke mit deterministischer Zusammenfuehrung. CPU-gebunden; kein I/O im
Hot-Path.

### 11.6 Speichergrenzen
Rohstichprobe (`M` Werte) wird **nicht** vollstaendig gehalten und **nicht**
ausgeliefert; nur Aggregate (Statistik, Histogramm-Bins, Quantile). Bin-Anzahl
und Quantilraster sind begrenzt/konfigurierbar. Harte Caps auf `runs`, `inputs`,
Histogramm-Bins schuetzen vor unbeabsichtigt grossen Anfragen (analog
`MaxPoints` der u(c)-Kurve).

---

## 12. UI-Konzept

Additiv; bestehende neun Seiten bleiben. GUM-Flaechen erscheinen nur bei
GUM-/Hybrid-Profil bzw. vorhandenem Messmodell. Passive Methoden-Badges
existieren bereits (Vorphase 1.1).

| Baustein | Inhalt |
| --- | --- |
| **Messmodell-Editor** | Messgleichung (`expression`), Messgroesse, Symbolpruefung gegen Ausdruck |
| **Eingangsgroessen-Tabelle** | Symbol, Wert, Einheit, Typ A/B, Verteilung, `u`, `ci`, `νi`, Beitrag |
| **Verteilungsdialog** | je Eingangsgroesse Verteilung + Parameter + Inline-Erklaerung (§5) |
| **Korrelations-Editor** | optionale Matrix; klar als Fortgeschrittenenfunktion; PSD-Hinweis |
| **GUF-Ergebnis** | Budget-Tabelle, `uc`, `U`, `k`, `ν_eff`, relative Beitragsanteile |
| **Monte-Carlo-Panel** | Settings (Seed, runs, Konvergenz, Intervalltyp), Ergebniskennzahlen |
| **Histogramm** | Engine-Bins als Chart (Lazy-Chart wie bestehende Charts) |
| **Coverage-Intervall** | Grenzen + `p` + Intervalltyp, visuell auf Histogramm |
| **Vergleichsansicht** | GUF vs. MC (vs. TopDown), Konsistenzstatus/Warnung (§8) |
| **Trace/Explain** | Methode, Modellversion, Seed, Schritte; erweitert bestehendes Explain |
| **Export** | Budget + MC-Kennzahlen + Seed + Konvergenz im Bericht; Methode im Kopf |

Bedienleitlinie: Das einfache TopDown-Bedienkonzept darf nicht verwaessert
werden; GUM ist sichtbar getrennt und optional.

---

## 13. Validierungsstrategie

Aufbauend auf [`docs/09-vollstaendige-teststrategie.md`](./09-vollstaendige-teststrategie.md)
und dem bestehenden toleranzbasierten Referenz-Validierungslauf
(`bestanden`/`nicht bestanden`/`ungueltig`).

| Klasse | Inhalt |
| --- | --- |
| **JCGM-100-Referenzfaelle** | Annex-H-Beispiele (z. B. End­maßvergleich, Kalibrierung) als Testfaelle im bestehenden Format |
| **JCGM-101-Referenzfaelle** | §9-Beispiele (additives Modell, Massenkalibrierung) fuer MC + GUF↔MC-Konsistenz |
| **Analytisch loesbare Faelle** | Summen/Produkte mit bekannter exakter `uc`/Verteilung als Soll |
| **MC-Reproduzierbarkeit** | fester Seed ⇒ bit-identisches Ergebnis (Regressionstest); thread-/parallel-invariant |
| **Toleranzen** | `δ` aus `ndig`; profilseitig konfigurierbar; GUF↔MC-Konsistenz nach §8 |
| **Schema-Tests** | neue Request/Response-Schemas + Beispielpaare (`samples/engine-api/`), wie bei `uncertainty-curve` |
| **Snapshot-Tests** | stabile Serialisierung von Budget/Histogramm/Quantilen |
| **Equivalence-Tests** | numerische vs. analytische Sensitivitaeten; GUF vs. MC im Konsistenzfenster |
| **Codegen-Contract** | generierte TS-Typen enthalten neue DTOs/Enums (wie Vorphase) |

Akzeptanzkriterien analog MVP: kultur-invariante Serialisierung, deterministische
Ergebnisse, vollstaendiger Trace, keine Regression im TopDown-Kern.

---

## 14. Risiken

| Risiko | Beschreibung | Gegenmassnahme |
| --- | --- | --- |
| **Fachliche Fehlinterpretation** | GUM/JCGM-Konzepte falsch umgesetzt (DoF, Intervall, Konsistenz) | Oeffentliche JCGM-Referenzfaelle als Pflicht-Validierung (§13); Spec vor Code |
| **Performance** | grosse `M`, teures `f`, Konvergenz | Streaming-Statistik, Caps, adaptive Konvergenz, optional async |
| **Numerische Stabilitaet** | finite Differenzen, Cholesky, Quantile, Aufhebung | Skalenabhaengiges `h`, PSD-Pruefung, robuste Quantilschaetzer, Toleranzpruefung |
| **Falsche Verteilungsparameter** | Nutzer waehlt unpassende Verteilung/Halbbreite | Strenge Param-Validierung (§5), Inline-Erklaerung, Warnungen |
| **UI-Komplexitaet** | Budget/Matrix/MC ueberfordert | Progressive Disclosure, optionale Flaechen, TopDown bleibt einfach |
| **Auditierbarkeit** | Seed/Modell/Version nicht nachvollziehbar | Seed+Modell+Versionen+Parameter im Trace und Bericht; History ≠ Audit |
| **Nichtlinearitaet** | GUF unterschaetzt/ueberschaetzt `U` | GUF↔MC-Konsistenzpruefung + Warnung; keine stille Korrektur |
| **Korrelationen** | WS ungueltig, Sampling-Naeherung | Warnungen `gum.dof-with-correlation`, `montecarlo.correlation-approximation`; PSD-Pflicht |
| **Parser-Sicherheit** | dynamische Auswertung | Eigener begrenzter Parser, kein `eval`, kultur-invariant, getestet |

---

## 15. Umsetzungsplan in Wellen

| Welle | Inhalt | Liefergegenstand |
| --- | --- | --- |
| **1 — Datenmodell + Vertrag + passive UI** | `MeasurementModel`/`InputQuantity`/`CorrelationEntry`/`MonteCarloSettings` als additive Modelle + Schemas + Codegen; `profiles:describe`-Erweiterung; Methoden-Badges differenziert; Formel-Parser-Grundgeruest **ohne** Rechnung; Persistenz-Roundtrip | additiv, risikoarm, keine Berechnung |
| **2 — GUF minimal (ohne Korrelationen)** | `gum:evaluate`: numerische Sensitivitaeten, lineare Fortpflanzung, WS, `k`, Budget-Tabelle; GUF-Referenzfaelle | erste echte GUM-Rechnung |
| **3 — Monte Carlo minimal (unabhaengig)** | `montecarlo:run` synchron mit Cap: deterministischer RNG+Seed, Sampling unabhaengiger Eingaenge, Mittelwert/`u(y)`/Intervall; Reproduzierbarkeits-Tests | exakte Methode fuer unabhaengige Faelle |
| **4 — Histogramm / Intervalle / Vergleich** | Histogramm-/Quantildaten, kuerzestes vs. symmetrisches Intervall, GUF↔MC-Konsistenzpruefung + Vergleichsansicht | Darstellung & Validierungslogik |
| **5 — Korrelationen + Hybrid** | Kovarianz/Cholesky in GUF & MC, Korrelations-Editor; Hybrid (TopDown-Anteile als Eingang) inkl. Double-Counting-Check | fortgeschrittene Faelle |
| **6 — Export / Validierung / Audit-Polish** | Budget/MC in Bericht+Export, vollstaendige JCGM-Validierungssets, Audit-Trail-Feinschliff, ggf. async MC (`status`/`cancel`) | Reifegrad / Audit |

---

## 16. Klare Nicht-Ziele der ersten Implementierung

- **Keine vollstaendige Symbolalgebra.** Nur ein begrenzter, sicherer
  Ausdrucks-Parser (§11.3); analytische Ableitungen optional/spaeter.
- **Keine beliebigen Einheitenumrechnungen.** Einheiten sind deklarativ; das
  Modell rechnet in konsistenten Einheiten der Eingaben. Keine Auto-Konversion
  (konsistent mit "keine stille Umrechnung").
- **Keine versteckte automatische Methodenwahl.** Methode ist immer explizit;
  nur Empfehlungen, keine stille Umschaltung.
- **Keine UI-Berechnung.** Alle Zahlen kommen aus der Engine.
- **Keine nicht validierten Verteilungen.** Geschlossener Katalog (§5);
  `empirical` erst spaeter, wenn validiert.
- **Keine mehreren Ausgangsgroessen (JCGM 102)** in der ersten Stufe.
- **Async MC nur bei Bedarf** — erste Stufe synchron mit Cap.

---

*Ende der Spezifikation. Implementierung beginnt fruehestens mit Welle 1 nach
fachlicher Freigabe dieses Dokuments.*
