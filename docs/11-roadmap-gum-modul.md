# Roadmap: GUM-Modul (Konzept)

> Status: **Konzept, nicht implementiert.** Dieses Dokument plant ein spaeteres
> GUM-Modul rein fachlich/architektonisch. Es definiert keine Implementierung
> und aendert das aktuelle MVP-Verhalten (Phase 1.0) nicht.

## 1. Zweck und Einordnung

Das heutige MVP rechnet **top-down** nach `ISO 11352:2025` und Nordtest
`NT TR 537`: Messunsicherheit wird aus Validierungs- und QC-Daten
(Praezision, Bias/Richtigkeit, Zusatzkomponenten) als Wurzel der Quadratsumme
kompatibler Standardunsicherheitsanteile geschaetzt.

Das GUM-Modul ergaenzt dazu den **bottom-up**-Ansatz nach
`JCGM 100 (GUM)` und `JCGM 101 (GUM Supplement 1, Monte Carlo)`: ausgehend von
einem expliziten Messmodell `Y = f(X1, ..., Xn)` werden Einzelbeitraege ueber
Sensitivitaetskoeffizienten und Verteilungsannahmen zu einer kombinierten
Unsicherheit propagiert.

Beide Ansaetze bleiben **nebeneinander** gueltig. Das Modul ersetzt den
Top-down-Kern nicht, sondern stellt eine zweite, frei waehlbare Methode bereit
und erlaubt den Abgleich beider Ergebnisse.

### Lizenz-/Quellenvorteil

`JCGM 100` und `JCGM 101` sind ueber das BIPM frei verfuegbar. Im Gegensatz zu
`ISO 11352` koennen daher die offiziellen GUM-/MC-Rechenbeispiele direkt als
oeffentliche Referenzfaelle herangezogen werden (vgl.
`docs/reference-validation-priority-a.md`). Das vereinfacht den
Validierungsnachweis erheblich.

## 2. Ansatzvergleich: Top-down vs. GUM

| Aspekt | ISO 11352 / Nordtest (heute) | GUM (geplant) |
| --- | --- | --- |
| Richtung | Top-down (empirisch) | Bottom-up (Modell) |
| Datenbasis | Validierungs-/QC-Daten | Messmodell + Einzelgroessen |
| Kernformel | RSS aus Praezision + Bias + Zusatz | `uc^2 = sum(ci^2 * u^2(xi)) + Korrelationsterme` |
| Verteilungen | implizit, normal-nah | explizit je Eingangsgroesse |
| Freiheitsgrade | meist nicht gefuehrt | Type A je Groesse, `ν_eff` ueber Welch-Satterthwaite |
| Nichtlinearitaet | nicht modelliert | linear (GUF) oder exakt (Monte-Carlo) |
| Korrelationen | nicht modelliert | explizit ueber Kovarianz/Korrelationsmatrix |

Leitsatz aus dem MVP gilt weiter: **keine stille Umrechnung, keine stille
Methodenumschaltung.** Welcher Ansatz ein Ergebnis erzeugt hat, ist immer
sichtbar und im Audit-Trail dokumentiert.

## 3. Konzeptbausteine

### 3.1 GUM-Unsicherheitsbudget

- Datenstruktur `UncertaintyBudget` mit Zeilen je Eingangsgroesse `Xi`:
  - Symbol, Bedeutung, Bestwert `xi`, Einheit.
  - Quelle/Typ (Type A = statistisch, Type B = sonstige Information).
  - Verteilung und Verteilungsparameter (siehe 3.3).
  - Standardunsicherheit `u(xi)` inkl. Divisor je Verteilung.
  - Sensitivitaetskoeffizient `ci` (siehe 3.2) und Beitrag `ci * u(xi)`.
  - Freiheitsgrade `νi` (siehe 3.5).
- Ausgabe: kombinierte Standardunsicherheit `uc(y)`, erweiterte Unsicherheit
  `U = k * uc(y)`, Budget-Tabelle mit relativen Beitragsanteilen.
- Jede Budgetzeile erzeugt analog zum heutigen Audit-Trail einen
  strukturierten Trace-Eintrag (Formel-ID, Eingaenge, Zwischenwerte, Rundung).

### 3.2 Sensitivitaetskoeffizienten

- `ci = ∂f/∂Xi`, ausgewertet an den Bestwerten.
- Zwei Berechnungspfade, beide deterministisch:
  - **Numerisch** (finite Differenzen, zentral): robust, modellunabhaengig,
    Standardpfad fuer beliebige Messgleichungen.
  - **Analytisch** (symbolische Ableitung): optional fuer bekannte
    Formelbausteine, dient zugleich als Gegenprobe zum numerischen Pfad.
- Voraussetzung: ein parsebarer Ausdruck der Messgleichung. Benoetigt einen
  sicheren, deterministischen Formel-Parser/-Evaluator (kein dynamischer
  Code, keine Kultur-abhaengige Zahlenformatierung).

### 3.3 Verteilungen

- Katalog je Eingangsgroesse mit definiertem Divisor zur Standardunsicherheit:

  | Verteilung | Parameter | `u(xi)` |
  | --- | --- | --- |
  | Normal | `U`, `k` (z. B. aus Kalibrierschein) | `U / k` |
  | Rechteck/Gleich | Halbbreite `a` | `a / sqrt(3)` |
  | Dreieck | Halbbreite `a` | `a / sqrt(6)` |
  | U-foermig | Halbbreite `a` | `a / sqrt(2)` |
  | Direkt | `u` als Standardunsicherheit | `u` |

- Verteilung ist Profil-/Eingabedatum, kein hartkodierter Algorithmuswert
  (konsistent mit "keine magischen Zahlen"). Das Feld `distribution` ist im
  Datenmodell bereits als Platzhalter vorgesehen
  (`docs/02-data-model.md`, `docs/10-...` Zusatzkomponente).
- Verteilungen dienen dem GUF-Pfad (Divisor) und dem Monte-Carlo-Pfad
  (Sampling, siehe 3.6).

### 3.4 Korrelationen

- Optionale Korrelationskoeffizienten `r(xi, xj)` bzw. eine Kovarianzmatrix
  zwischen Eingangsgroessen.
- Erweiterte Kombinationsformel:
  `uc^2 = sum(ci^2 * u^2(xi)) + 2 * sum_{i<j}(ci * cj * u(xi) * u(xj) * r(xi,xj))`.
- Defaultzustand: unkorreliert (`r = 0`), damit das einfache Budget unveraendert
  bleibt. Korrelationen sind eine bewusste, sichtbare Eingabe.
- Hinweis: Welch-Satterthwaite in Standardform setzt Unkorreliertheit voraus;
  bei gesetzten Korrelationen wird `ν_eff` mit Warnung/Naeherung gekennzeichnet
  oder die MC-Abdeckung bevorzugt (siehe 3.5/3.6).

### 3.5 Welch-Satterthwaite (effektive Freiheitsgrade)

- `ν_eff = uc^4(y) / sum( ci^4 * u^4(xi) / νi )`.
- Type-A-Beitraege liefern `νi = n - 1`; Type-B-Beitraege gelten als gut
  bekannt (`νi -> ∞`) und fallen aus der Summe.
- Aus `ν_eff` folgt der `t`-basierte Erweiterungsfaktor `k(ν_eff, P)` fuer das
  gewuenschte Ueberdeckungsniveau (z. B. 95 %). `k = 2` bleibt konfigurierbarer
  Default und wird verwendet, wenn keine Freiheitsgrade gepflegt sind.
- `t`-Tabelle/Quantile als konfigurierbare Profildaten, nicht hart im Code.

### 3.6 Monte-Carlo-Simulation (GUM-S1 / JCGM 101)

- Propagation der **Verteilungen** statt nur der Unsicherheiten: je Lauf werden
  alle `Xi` aus ihrer PDF gezogen, `Y = f(...)` ausgewertet, die Ausgabeverteilung
  aufgebaut.
- Ergebnisse: Erwartungswert (Schaetzwert), Standardabweichung
  (Standardunsicherheit), Ueberdeckungsintervall (z. B. 95 %, symmetrisch oder
  kuerzestes Intervall).
- **Adaptives Verfahren** mit Konvergenzkriterium nach numerischer Toleranz;
  Mindest-/Maximallaufzahl konfigurierbar.
- **Reproduzierbarkeit** ist Pflicht: fester, dokumentierter RNG-Seed je
  Berechnung, damit gleiche Eingaben gleiche Ergebnisse liefern (deckt das
  bestehende Determinismus-Prinzip ab). Seed und Laufparameter wandern in
  Audit-Trail und Bericht.
- Korrelierte Eingaenge: Sampling ueber Cholesky-Zerlegung der Kovarianzmatrix.
- MC dient zugleich der internen Validierung des GUF-Ergebnisses (3.9).

## 4. Crossover-/Umschaltlogik

Die Methodenwahl ist explizit und nachvollziehbar, nie still:

- **Top-down (heute)**, wenn nur Validierungs-/QC-Daten vorliegen
  (Praezision + Bias), aber keine charakterisierte Messgleichung.
- **GUM bottom-up**, wenn ein explizites Messmodell und charakterisierte
  Eingangsgroessen verfuegbar sind.
- **Hybrid**: empirische Top-down-Anteile (z. B. Praezision aus QC) gehen als
  einzelne Eingangsgroesse mit eigener Verteilung/`νi` in das GUM-Budget ein.
- **GUF vs. Monte-Carlo** innerhalb von GUM: GUF als Standard; Monte-Carlo bei
  starker Nichtlinearitaet oder deutlich nicht-normaler Ausgabe. Eine
  Konsistenzpruefung (JCGM 101 Abschnitt 8, Toleranz aus numerischer Aufloesung)
  entscheidet, ob das GUF-Ergebnis "validiert" gilt; sonst Warnung mit Empfehlung
  zur MC-Abdeckung.

Die aktive Methode (und ggf. der Wechselgrund) wird im Ergebnisobjekt, im
Audit-Trail und im Bericht gefuehrt. Ein "method discriminator"
(`TopDown` / `GumGuf` / `GumMonteCarlo` / `Hybrid`) markiert jedes Ergebnis.

## 5. Datenmodell-Auswirkungen

Additive, moeglichst nicht brechende Erweiterungen:

- Neue Aggregatwurzel `MeasurementModel` (Messgleichung, Eingangsgroessen,
  optionale Korrelationen).
- `InputQuantity`: Symbol, Bestwert, Einheit, Typ (A/B), Verteilung +
  Parameter, Freiheitsgrade, optionaler Sensitivitaetskoeffizient.
- `UncertaintyBudget` und `BudgetLine` als Ergebnis-/Berichtsstruktur.
- `CorrelationMatrix` (optional, default leer/unkorreliert).
- Erweiterung des `Ergebnisobjekt` um `uncertaintyMethod`, `effectiveDof`,
  `coverageInterval`, `monteCarloSettings` (Seed, Laufzahl, Konvergenz).
- Persistenz bleibt portables JSON; neue Felder optional und versioniert.

## 6. Architektur-/Layer-Auswirkungen

- **Domain**: neue Formelbausteine (Sensitivitaet, GUF-Kombination,
  Welch-Satterthwaite), Verteilungs-Strategien, MC-Engine, Formel-Parser/
  -Evaluator. Weiterhin ohne UI-/Infrastruktur-Abhaengigkeit.
- **Application**: neuer Use Case `CalculateGumUncertainty`, Vergleichs-Use-Case
  `CompareTopDownVsGum`, Erweiterung von Explain Calculation und Berichtsbuilder.
- **Infrastructure**: Serialisierung der neuen Modelle, Import von Messmodellen,
  Export der Budget-/MC-Berichte.
- **UI**: neue Seiten/Bereiche (siehe 8).
- GUM wird als zusaetzliches `CalculationProfile`/Methodensatz modelliert
  (z. B. `gum-jcgm-100`), passend zum bestehenden profilgetriebenen Formelmodell.

## 7. UI-Auswirkungen

- **Messmodell-Editor**: Eingabe der Messgleichung und der Eingangsgroessen.
- **Budget-Tabelle**: Groesse, Wert, Verteilung, `u(xi)`, `ci`, Beitrag,
  relativer Anteil, `νi` — als Kernansicht des GUM-Ergebnisses.
- **Verteilungs-/Parameterdialog** je Eingangsgroesse.
- **Korrelations-Editor** (optionale Matrix), klar als Fortgeschrittenenfunktion.
- **Monte-Carlo-Einstellungen**: Laufzahl, Konvergenz, Seed, Ergebnisverteilung
  (Histogramm, Ueberdeckungsintervall).
- **Vergleichsansicht** Top-down vs. GUM (GUF) vs. Monte-Carlo mit
  Abweichungs-/Konsistenzhinweis.
- **Methodenanzeige**: aktiver Ansatz sichtbar in Ergebnis, Rechenweg, Bericht.
- Bestehende neun Seiten bleiben; GUM-Seiten kommen additiv hinzu und sind nur
  aktiv, wenn ein GUM-/Hybrid-Profil gewaehlt ist.

## 8. Validierungsbedarf

- **Oeffentliche Referenzfaelle**: GUM-Rechenbeispiele (`JCGM 100`, u. a.
  Anhang H) und Monte-Carlo-Beispiele (`JCGM 101`, Abschnitt 9) als
  Validierungssets im bestehenden Testfallformat.
- **Interne Kreuzvalidierung**:
  - analytische vs. numerische Sensitivitaetskoeffizienten,
  - GUF vs. Monte-Carlo (JCGM-101-Konsistenzpruefung),
  - Welch-Satterthwaite-`ν_eff` gegen bekannte Beispiele.
- **Reproduzierbarkeit**: identische MC-Ergebnisse bei festem Seed
  (Regressionstest), kultur-invariante Serialisierung.
- **Toleranzbasierter Vergleich** wie im heutigen Validierungslauf
  (bestanden/nicht bestanden/ungueltig), Toleranzen profilseitig konfigurierbar.
- Akzeptanzkriterien analog `docs/09-vollstaendige-teststrategie.md`.

## 9. Phaseneinordnung

**Empfehlung: Das vollstaendige GUM-Modul gehoert in Phase 2.0.** Es fuehrt ein
neues Paradigma (explizites Messmodell, Verteilungen, Korrelationen,
Monte-Carlo) samt Formel-Parser, MC-Engine und mehreren neuen UI-Flaechen ein
und braucht eine eigene Validierungskampagne. Das ist eine Hauptversion, kein
inkrementelles Feature.

| Phase | Inhalt | Charakter |
| --- | --- | --- |
| **1.0** (MVP, vorhanden) | Top-down ISO 11352 / Nordtest, Audit-Trail, Berichte, Validierung | Released-Basis |
| **1.1** (Vorbereitung) | Nicht-brechende Grundlagen: Datenmodell-Felder (`distribution`, `divisor`, `degreesOfFreedom`, Methoden-Diskriminator), Abstraktion der Kombinationslogik, Stub fuer Vergleichsbericht | Additiv, risikoarm |
| **2.0** (GUM-Modul) | Messmodell, Sensitivitaeten, Verteilungen, Korrelationen, Welch-Satterthwaite, Monte-Carlo, Vergleich + Crossover, GUM-Validierungssets, GUM-UI | Hauptversion |

Phase 1.1 enthaelt also nur die rueckwaertskompatible Vorbereitung (Felder,
Schnittstellen, Diskriminator), **nicht** die GUM-Berechnung selbst. So bleibt
das MVP stabil, und Phase 2.0 baut auf vorbereiteten Strukturen auf.

## 10. Annahmen, Risiken, Nicht-Ziele

Annahmen:

- Messgleichungen liegen als parsebarer, deterministisch auswertbarer Ausdruck
  vor; kein dynamischer Code.
- GUM-/MC-Referenzbeispiele sind ueber BIPM oeffentlich nutzbar.

Risiken:

- Formel-Parser und MC-Engine sind die groessten neuen Komponenten
  (Sicherheit, Determinismus, Performance der adaptiven Laeufe).
- Korrelationen + Welch-Satterthwaite haben fachliche Sonderfaelle (Naeherungen,
  Warnungen noetig).
- UI-Komplexitaet (Budget, Matrix, MC) darf das einfache Top-down-Bedienkonzept
  nicht verwaessern.

Bewusste Nicht-Ziele dieses Konzepts:

- Keine Implementierung in diesem Schritt.
- Kein Ersatz des Top-down-Kerns.
- Keine Aenderung des bestehenden MVP-Verhaltens (Phase 1.0).
