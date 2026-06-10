# Vollstaendige Spezifikation

## Zweck und Zielbild

Diese Spezifikation beschreibt eine portable Windows-Desktop-App zur
Berechnung, Dokumentation und Validierung von Messunsicherheit und
Restunsicherheit fuer analytische Laborverfahren. Die Anwendung orientiert sich
an ISO/DIN ISO 11352, Nordtest TR 537 und der AQS-BW/Koch-Praxis fuer
tabellarisch nachvollziehbare Auswertung und Dokumentation.

Ziel ist auditierbare Laborsoftware ohne Installation:

- Windows x64, portable, self-contained, Single-File-Publishing.
- Keine Adminrechte, keine zentrale Datenbankpflicht, keine Cloudpflicht.
- Lokale Speicherung wahlweise in AppData oder neben der EXE.
- Strikte Trennung von Berechnungskern und UI.
- Jede Berechnung ist reproduzierbar und erklaerbar.

Die Anwendung uebernimmt keine geschuetzten DIN-/ISO-Texte. Formeltexte,
Quellenhinweise, Kapitelverweise, Rundungsregeln und Profilkonstanten werden
als konfigurierbare Metadaten gepflegt.

## Fachliche Grundlagen

Oeffentlich recherchierbare Metadaten:

- DIN Media fuehrt `ISO 11352:2025-09` als aktuelle Fassung; sie ersetzt
  `ISO 11352:2012-07`.
- ISO 11352 behandelt die Schaetzung der Messunsicherheit aus Validierungs- und
  Qualitaetskontrolldaten fuer Wasseranalytik.
- Nordtest `NT TR 537`, Edition 4.0, wurde 2017 freigegeben und beschreibt
  einen praxisnahen Top-down-Ansatz fuer Umweltlaboratorien.
- Oeffentliche AQS-BW/Koch-Unterlagen zeigen eine Excel-orientierte Umsetzung
  mit getrennten Bereichen fuer Praezision, Richtigkeit/Bias, Zusammenfassung
  und Dokumentation.

Referenzlinks fuer Metadaten und nicht lizenzierte Kontextinformationen:

- https://www.dinmedia.de/en/standard/iso-11352/395501495
- https://www.nordtest.info/wp/2017/11/29/handbook-for-calculation-of-measurement-uncertainty-in-environmental-laboratories-nt-tr-537-edition-4/
- https://www.eurachem.org/images/stories/workshops/2019_11_MU/pdf/PL5-02_Excel_ISO_11352_Koch.pdf

## Annahmen und Abgrenzungen

### Annahmen

- Das Standardprofil der App heisst `iso-11352-2025`.
- Exakte DIN-Kapitelhinweise werden vom lizenzierten Anwender lokal in den
  Formelmetadaten gepflegt.
- Der Rechenkern setzt einen Top-down-Ansatz um: Praezisionsdaten,
  Bias-/Richtigkeitsdaten und weitere Standardunsicherheitsanteile werden als
  Komponenten der kombinierten Standardunsicherheit behandelt.
- `k`, Mindestanzahlen, d2-Faktoren, Rundungsregeln, Bereichslogik und
  Akzeptanztoleranzen sind konfigurierbar.

### Abgrenzungen

- Keine Wiedergabe lizenzpflichtiger Normtexte.
- Keine automatische Norminterpretation ohne konfiguriertes Profil.
- Keine Rechtsbewertung von Grenzwertentscheidungen.
- Keine Probenahmeunsicherheit, sofern sie nicht als zusaetzliche Komponente
  eingegeben wird.
- Keine qualitative Analytik.
- Keine stille Einheitenumrechnung.
- Kein bottom-up-GUM-Ansatz in Phase 1.0; das GUM-Modul (Unsicherheitsbudget,
  Sensitivitaeten, Verteilungen, Korrelationen, Welch-Satterthwaite,
  Monte-Carlo) ist fuer Phase 2.0 konzipiert (`docs/11-roadmap-gum-modul.md`).

## Fachliche Anforderungen

### Projektverwaltung

- Projekte anlegen, oeffnen, speichern, kopieren, loeschen und exportieren.
- Projektmetadaten erfassen:
  - Projektname, Labor, Bearbeiter, Erstellungs-/Aenderungsdatum.
  - Analysenverfahren, Parameter, Matrix, Einheit.
  - Konzentrationsbereich und Kennlinien-/Funktionsbereich.
  - Berechnungsprofil und Profilversion.
- Projektdateien muessen portable JSON-Dokumente sein.
- Optionaler SQLite-Speicher darf die JSON-Exportierbarkeit nicht ersetzen.

### Methoden- und Parameterstammdaten

- Analysenverfahren mit Parameter, Matrix und Ergebniseinheit verwalten.
- Konzentrationsbereiche mit Unter-/Obergrenze definieren.
- Bereichsbezogene Wahl zwischen absoluter, relativer oder automatischer
  Unsicherheitsangabe.
- Umschaltkonzentration fuer absolute/relative Darstellung konfigurieren.
- Grenzwertnaehe und Kennlinienbereich pruefen.

### Datenerfassung

- Manuelle Eingabe von:
  - Qualitaetskontrolldaten.
  - Validierungsdaten.
  - Ringversuchs-/Referenzdaten.
  - Bias-/Richtigkeitsdaten.
  - Praezisionsdaten.
  - Zusatzkomponenten.
- CSV-Import fuer Praezisionswerte und Referenz-/Biasdaten.
- JSON-Import fuer Projekte und Validierungs-Testfaelle.
- Native Excel-Unterstuetzung ist als spaetere Infrastruktur-Erweiterung
  vorgesehen; CSV bleibt Mindestanforderung.

### Plausibilitaet und Warnungen

Die App muss Warnungen erzeugen fuer:

- Fehlende oder zu wenige Praezisionsdaten.
- Fehlende Bias-/Richtigkeitsdaten.
- Leere Referenzwertreihen.
- Negative Standardunsicherheiten.
- Nicht definierte relative Unsicherheit bei Ergebniswert 0.
- Abweichende Einheiten zwischen Ergebnis, Praezision, Bias und Zusatzanteilen.
- Ergebnis ausserhalb Kennlinien-/Funktionsbereich.
- Ergebnis nahe am Rand eines Konzentrationsbereichs.
- Grenzwert innerhalb des erweiterten Unsicherheitsintervalls.
- Fehlende d2-Faktoren oder Profilkonstanten.

Jede Warnung muss im Ergebnisobjekt, im Rechenweg und im Bericht erscheinen.

## Datenmodell

Alle fachlichen Objekte sind JSON-serialisierbar. Datumswerte werden als ISO
8601-Zeitstempel gespeichert. Zahlen werden culture-invariant serialisiert.

### Projekt

| Feld | Typ | Pflicht | Validierung |
| --- | --- | --- | --- |
| `id` | string/Guid | ja | eindeutig |
| `name` | string | ja | nicht leer |
| `createdAt` | DateTimeOffset | ja | UTC empfohlen |
| `modifiedAt` | DateTimeOffset | ja | >= createdAt |
| `laboratory` | string | nein | Berichtstext |
| `analyst` | string | nein | Berichtstext |
| `method` | MeasurementMethod | ja | vollstaendig fuer Berechnung |
| `calculationProfileId` | string | ja | muss ladbar sein |
| `precisionData` | PrecisionDataSet | ja | modusabhaengig |
| `biasData` | BiasDataSet | ja | darf `None` sein, erzeugt Warnung |
| `additionalComponents` | list | nein | Standardunsicherheiten >= 0 |
| `resultContext` | ResultContext | ja | Wert und Einheit erforderlich |

Beziehungen:

- Projekt besitzt genau eine Methode.
- Projekt besitzt ein Berechnungsprofil per ID.
- Projekt besitzt null bis viele Zusatzkomponenten.
- Projekt erzeugt null bis viele Berechnungslauf-Berichte.

### Analysenverfahren

| Feld | Typ | Pflicht | Validierung |
| --- | --- | --- | --- |
| `methodName` | string | ja | nicht leer |
| `parameter` | string | ja | nicht leer |
| `matrix` | string | ja | nicht leer |
| `unit` | string | ja | kompatibel zu Ergebnis |
| `calibrationRange` | NumericRange? | nein | lower < upper |
| `concentrationRanges` | list | nein | keine unklaren Ueberlappungen |
| `uncertaintyMode` | enum | ja | Absolute, Relative, Auto |

### Konzentrationsbereich

| Feld | Typ | Pflicht | Validierung |
| --- | --- | --- | --- |
| `name` | string | ja | eindeutig je Methode |
| `lower` | double | ja | < upper |
| `upper` | double | ja | > lower |
| `unit` | string | ja | keine stille Umrechnung |
| `uncertaintyPresentation` | enum | ja | Absolute oder Relative |
| `switchConcentration` | double? | nein | innerhalb des Bereichs |
| `notes` | string | nein | fachliche Begruendung |

### Praezisionsdaten

| Feld | Typ | Pflicht | Validierung |
| --- | --- | --- | --- |
| `mode` | enum | ja | Replicates, PooledGroups, Ranges |
| `replicates` | list<double> | modusabhaengig | mindestens 2 fuer Schaetzung |
| `groups` | list<PrecisionGroup> | modusabhaengig | jede Gruppe mindestens 2 Werte |
| `ranges` | list<RangeObservation> | modusabhaengig | d2-Faktor muss existieren |
| `unit` | string | ja | muss Ergebnis entsprechen oder warnen |
| `coversWholeAnalyticalProcess` | bool | nein | Berichtshinweis |

### Bias-/Richtigkeitsdaten

| Feld | Typ | Pflicht | Validierung |
| --- | --- | --- | --- |
| `mode` | enum | ja | None, SingleReference, MultipleReferences, Recovery, ExternalQualityControl |
| `correctionMode` | enum | ja | NoCorrection, CorrectedResult, MethodCorrection |
| `references` | list<ReferenceMeasurement> | modusabhaengig | fuer Biasberechnung nicht leer |
| `unit` | string | ja | muss Ergebnis entsprechen oder warnen |

### Referenzmessung

| Feld | Typ | Pflicht | Validierung |
| --- | --- | --- | --- |
| `name` | string | ja | nicht leer |
| `observedValues` | list<double> | ja | mindestens 1, besser >= Profilminimum |
| `referenceValue` | double | ja | fachlich plausibel |
| `referenceStandardUncertainty` | double | ja | >= 0 |
| `unit` | string | ja | muss Ergebnis entsprechen oder warnen |
| `sourceReference` | string | nein | Zertifikat, Ringversuch, AQS |

### Zusatzkomponente

| Feld | Typ | Pflicht | Validierung |
| --- | --- | --- | --- |
| `name` | string | ja | nicht leer |
| `standardUncertainty` | double | ja | >= 0 |
| `unit` | string | ja | muss Ergebnis entsprechen oder warnen |
| `distribution` | string | nein | fuer spaetere GUM-Erweiterung |
| `source` | string | nein | Begruendung |

### Ergebnis- und Berichtskontext

| Feld | Typ | Pflicht | Validierung |
| --- | --- | --- | --- |
| `measuredValue` | double | ja | numerisch |
| `correctedValue` | double? | nein | nur bei Korrekturmodus |
| `unit` | string | ja | Ergebniseinheit |
| `reportingLimit` | double? | nein | Grenzwert-/Beurteilungswarnung |
| `decimalPlaces` | int | ja | >= 0 |

### Ergebnisobjekt

| Feld | Typ | Inhalt |
| --- | --- | --- |
| `precisionStandardUncertainty` | double | Praezisionsanteil |
| `biasStandardUncertainty` | double | Biasanteil ohne Korrektur |
| `biasResidualStandardUncertainty` | double | verbleibender Bias-/Korrekturanteil |
| `combinedStandardUncertainty` | double | kombinierte Standardunsicherheit |
| `expandedUncertainty` | double | erweiterte Unsicherheit |
| `residualCombinedStandardUncertainty` | double? | Reststandardunsicherheit |
| `residualExpandedUncertainty` | double? | erweiterte Restunsicherheit |
| `absoluteUncertainty` | double | berichtete absolute Unsicherheit |
| `relativeUncertaintyPercent` | double? | berichtete relative Unsicherheit |
| `selectedPresentation` | enum | Absolute oder Relative |
| `reportedValue` | double | ggf. korrigierter Ergebniswert |
| `coverageFactor` | double | verwendeter k-Faktor |
| `unit` | string | Ergebniseinheit |
| `rounding` | string | Rundungsregel-Summary |
| `warnings` | list<DomainWarning> | Plausibilitaeten |
| `trace` | list<CalculationTraceEntry> | Audit-Trail |

## Formelmodell

### Grundprinzip

Jede Formel besteht aus zwei Teilen:

- Implementierte Strategy im Domain Layer.
- Konfigurierbare Metadaten im Berechnungsprofil.

Der Code darf die Formel-ID kennen, aber keine geschuetzten Normtexte und keine
kundenspezifischen Kapitelhinweise hart codieren.

### FormulaDefinition

| Feld | Typ | Pflicht | Zweck |
| --- | --- | --- | --- |
| `id` | string | ja | stabile technische Formel-ID |
| `version` | string | ja | Formelversionsstand |
| `name` | string | ja | Anzeige in UI/Bericht |
| `expression` | string | ja | mathematische Notation |
| `description` | string | ja | freie Beschreibung |
| `inputs` | list | nein | Parameter, Symbole, Einheit |
| `outputs` | list | nein | Ausgabeparameter |
| `source` | string | ja | konfigurierbarer Quellen-/Kapitelhinweis |
| `conditions` | list<string> | nein | Gueltigkeitsbedingungen |
| `rounding` | string | nein | Rundungsregel-Verweis |
| `constants` | dictionary | nein | Profilkonstanten |
| `algorithmKey` | string | nein | Zuordnung zur Strategy |

Akzeptanzkriterien:

- Keine Formel ohne `id`.
- Keine Formel ohne `source`.
- Keine Berechnung ohne Trace-Eintrag.
- Formelmetadaten sind versioniert und austauschbar.

### CalculationProfile

| Feld | Typ | Pflicht | Zweck |
| --- | --- | --- | --- |
| `id` | string | ja | z. B. `iso-11352-2025` |
| `displayName` | string | ja | Anzeige |
| `basis` | string | ja | Norm-/Leitfadenbasis |
| `effectiveFrom` | date | nein | Gueltigkeit |
| `minimumPrecisionReplicates` | int | ja | Warnschwelle |
| `minimumBiasReplicates` | int | ja | Warnschwelle |
| `coverageFactor` | double | ja | Erweiterungsfaktor |
| `rangeWarningFraction` | double | ja | Bereichsrandwarnung |
| `defaultPresentation` | enum | ja | Absolute/Relative |
| `rounding` | RoundingRule | ja | Rundungsregeln |
| `rangeFactors` | dictionary<int,double> | nein | d2-Faktoren |
| `formulas` | list<FormulaDefinition> | ja | Formelbibliothek |

## Berechnungslogik

### Ablauf

1. Projekt und Profil laden.
2. Eingabedaten syntaktisch und fachlich validieren.
3. Ergebniseinheit bestimmen.
4. Einheiten vergleichen; bei Abweichung warnen, nicht umrechnen.
5. Praezisionskomponente berechnen.
6. Bias-/Richtigkeitskomponente berechnen.
7. Zusatzkomponenten validieren und uebernehmen.
8. Kombinierte Standardunsicherheit berechnen.
9. Erweiterte Unsicherheit mit `k` berechnen.
10. Falls Bias-Korrektur aktiv ist, Restunsicherheit berechnen.
11. Berichteten Ergebniswert bestimmen.
12. Absolute/relative Darstellung waehlen.
13. Bereichs-, Grenzwert- und Plausibilitaetswarnungen erzeugen.
14. Ergebnis runden.
15. Audit-Trail und Explain-Calculation-Ausgaben erzeugen.

### Praezision

Unterstuetzte Modi:

- Einzelwerte: Standardabweichung der Werte.
- Gruppen: gepoolte Standardabweichung ueber Gruppen.
- Spannweiten: Standardabweichung aus Spannweite und d2-Faktor.

Jede Praezisionsberechnung dokumentiert:

- Werte oder Gruppen.
- Anzahl Messwerte.
- Mittelwert, falls sinnvoll.
- Standardabweichung.
- Relative Standardabweichung, falls definiert.
- Profilwarnung bei zu wenigen Daten.

### Bias/Richtigkeit

Unterstuetzte Modi:

- Kein Biasdatensatz: Warnung, Biasanteil wird mit 0 angesetzt.
- Einzelreferenz: beobachteter Bias, Standardfehler und Referenzunsicherheit.
- Mehrere Referenzen: aggregierter Bias ueber den relevanten Bereich.
- Recovery/Ringversuch: als Erweiterung ueber denselben Referenzdatenmechanismus.

Jede Biasberechnung dokumentiert:

- Referenzname.
- Beobachtete Messwerte.
- Referenzwert.
- Standardunsicherheit des Referenzwerts.
- Beobachteter Bias.
- Unsicherheit der Bias-/Korrekturschaetzung.

### Kombinierte Standardunsicherheit

Die kompatiblen Standardunsicherheitsanteile werden quadratisch kombiniert:

```text
u_c = sqrt(u_precision^2 + u_bias^2 + sum(u_additional_i^2))
```

Diese mathematische Darstellung ist nicht hart codierter Berichtstext, sondern
steht in den Formelmetadaten. Der Algorithmus berechnet deterministisch die
Quadratsumme.

### Erweiterte Unsicherheit

Die erweiterte Unsicherheit wird mit dem konfigurierten Erweiterungsfaktor
berechnet:

```text
U = k * u_c
```

`k` stammt aus dem Profil und wird im Bericht ausgewiesen.

### Relative Unsicherheit

Die relative Unsicherheit wird nur berechnet, wenn der Ergebniswert nicht 0 ist:

```text
U_rel_percent = 100 * U / abs(result)
```

Bei Ergebniswert 0 wird keine relative Unsicherheit berechnet; die App erzeugt
eine Warnung.

### Bereichs- und Grenzwertlogik

- Liegt das Ergebnis ausserhalb des Kennlinienbereichs, entsteht ein Fehlerhinweis.
- Liegt das Ergebnis nahe an einer Bereichsgrenze, entsteht ein Informations-
  oder Warnhinweis.
- Liegt ein Grenzwert innerhalb `result +/- U`, entsteht ein Warnhinweis.
- Die Software entscheidet nicht automatisch ueber Konformitaet, sondern weist
  die Unsicherheitslage aus.

## Restunsicherheitslogik

Restunsicherheit wird berechnet, wenn eine Bias-Behandlung dokumentiert ist:

- `NoCorrection`: Ergebnis bleibt unkorrigiert; Biasbetrag geht als Komponente
  in die kombinierte Standardunsicherheit ein.
- `CorrectedResult`: Anwender gibt ein korrigiertes Ergebnis an; der Biasbetrag
  wird nicht nochmals als Abweichung addiert.
- `MethodCorrection`: die Methode enthaelt eine dokumentierte Korrektur; die
  verbleibende Unsicherheit der Korrekturschaetzung bleibt relevant.

Logik:

1. Beobachteten Bias bestimmen.
2. Bei Korrektur berichteten Ergebniswert aus `correctedValue` oder
   `measuredValue - observedBias` bestimmen.
3. Residualen Biasanteil als Unsicherheit der Korrekturschaetzung verwenden.
4. Reststandardunsicherheit quadratisch kombinieren:

```text
u_residual = sqrt(u_precision^2 + u_bias_residual^2 + sum(u_additional_i^2))
```

5. Erweiterte Restunsicherheit berechnen:

```text
U_residual = k * u_residual
```

6. Ergebnisbericht muss ausweisen:
   - ob korrigiert wurde,
   - welcher Biasbetrag beobachtet wurde,
   - welcher Wert berichtet wird,
   - warum `u_bias` oder `u_bias_residual` verwendet wurde.

## Audit-Trail und Explain Calculation

Jeder Rechenschritt erzeugt einen `CalculationTraceEntry`.

Pflichtinhalte:

- `stepId`
- `formulaId`
- `formulaName`
- `sourceReference`
- Eingabewerte mit Einheit.
- Zwischenergebnisse.
- Ausgabe.
- Einheit.
- Rundung.
- Gueltigkeitsbedingungen.
- Warnungen.

Explain Calculation muss fuer jedes Endergebnis bereitstehen als:

- UI-kompatibles ViewModel.
- Markdown.
- PDF-Berichtsabschnitt.
- JSON.

Pflichtausgabe:

- Ergebnisname.
- Formelnotation.
- Variablenbedeutung.
- eingesetzte Werte.
- Zwischenergebnisse.
- Endergebnis.
- Einheit.
- Rundungsregel.
- Quelle/Referenzhinweis.
- Plausibilitaetswarnungen.

## Validierungsstrategie

### Ziel

Die Validierung weist nach, dass die App fuer bekannte Referenzbeispiele
reproduzierbare Ergebnisse innerhalb definierter Toleranzen erzeugt.

### Testfallformat

Validierungssets werden als JSON importiert und enthalten:

- Suite-ID, Name, Quelle, Version.
- Projekt-/Eingabedaten.
- Erwartete Zwischenergebnisse.
- Erwartete Endergebnisse.
- Toleranzen.
- Erwartete Warncodes.
- Quellenhinweise.

Lizenzierte DIN-/AQS-BW-/Koch-Beispiele werden nicht im Repository abgelegt,
sondern lokal durch berechtigte Anwender importiert.

### Validierungslauf

1. JSON-Schema pruefen.
2. Berechnungsprofil laden.
3. Alle Testfaelle ausfuehren.
4. Zwischenergebnisse und Endergebnisse vergleichen.
5. Warncodes vergleichen.
6. Bericht mit `passed`, `failed` oder `invalid` erzeugen.

### Testarten

- Unit Tests fuer jede Formelstrategie.
- Grenzwerttests.
- Tests fuer fehlende Eingaben.
- Einheitenfehler-Tests.
- Rundungstests.
- Importtests.
- Exporttests.
- Regressionstests mit Dummy- und lizenzierten Referenzdatensaetzen.
- Snapshot-Tests fuer Berichtsausgaben.

### Akzeptanzkriterien

- Keine Berechnung ohne dokumentierten Rechenweg.
- Keine Formel ohne Formel-ID und Quellenhinweis.
- Keine stillschweigende Einheitenumrechnung.
- Jede Warnung erscheint im Bericht.
- Wiederholte Berechnungen mit gleichem Projekt und Profil liefern identische
  Ergebnisse.

## UI-Konzept

### Leitbild

Die Oberflaeche ist ein ruhiges, tabellarisches Laborwerkzeug. Die erste Ansicht
ist keine Landingpage, sondern die Projektliste.

### Seiten

1. Start / Projektliste.
2. Neues Projekt.
3. Stammdaten Methode / Parameter.
4. Eingabedaten.
5. Berechnung.
6. Rechenweg.
7. Berichtsexport.
8. Validierung / Testfaelle.
9. Einstellungen / Formelquellen.

### Bedienkonzept

- Linke Navigation fuer Arbeitsbereiche.
- Hauptbereich mit formular- und tabellenbasierten Eingaben.
- Ergebnisuebersicht mit Kennzahlen und Warnliste.
- Rechenweg als aufklappbare Detailansicht.
- Validierungsansicht mit Import, Ausfuehren, Vergleich und Export.
- Einstellungen fuer Speicherort, Profilpfad und Formelquellen.

### UI-Regeln

- Warnungen direkt neben betroffenen Eingaben und gesammelt im Ergebnis.
- Keine versteckten Rechenschritte.
- Keine automatische Einheitenumrechnung im Hintergrund.
- Tabellen fuer Messwerte muessen kopier- und importierbar sein.
- Anzeige darf lokalisiert sein; gespeicherte Zahlen bleiben invariant.

## Berichtskonzept

### Berichtstypen

- Auditbericht fuer ein Projekt und einen Berechnungslauf.
- Validierungsbericht fuer eine Testfall-Suite.
- JSON-Export fuer maschinenlesbare Archivierung.
- CSV-Export fuer Excel-kompatible Weiterverarbeitung.
- PDF-Bericht fuer Audit- und QM-Ablage.

### Auditbericht

Pflichtabschnitte:

1. Berichtskopf mit Report-ID, Zeitstempel, Softwareversion.
2. Projektstammdaten.
3. Methode, Parameter, Matrix, Einheit.
4. Berechnungsprofil mit Profil-ID, Version und Quellenbasis.
5. Eingabedaten-Summary.
6. Ergebnisuebersicht.
7. Entscheidung absolute/relative Darstellung.
8. Restunsicherheitsabschnitt, falls Korrektur aktiv.
9. Vollstaendiger Rechenweg.
10. Explain-Calculation-Abschnitt.
11. Warnungen und Plausibilitaeten.
12. Validierungsstatus, falls vorhanden.
13. Norm- und Lizenzhinweis.

### Berichtsinhalte je Ergebnis

Jedes berichtete Ergebnis muss enthalten:

- Name des Ergebnisses.
- Zahlenwert.
- Einheit.
- Rundung.
- Unsicherheit absolut.
- Unsicherheit relativ, falls definiert.
- Formel-ID.
- Quellenhinweis.
- Eingaben.
- Zwischenergebnisse.
- Warnungen.

### Archivierung

- JSON-Bericht enthaelt vollstaendigen Trace und Profil-Snapshot.
- PDF-Bericht ist lesbar und auditfaehig.
- CSV-Bericht enthaelt Ergebnis-, Warnungs- und Trace-Zeilen.
- Berichtsexporte duerfen keine externen Dienste benoetigen.

## Technische Architektur

### Technologie

- .NET 8.
- Avalonia UI.
- MVVM.
- Windows x64 self-contained single file.
- Lokale JSON- und optionale SQLite-Persistenz.
- PDF, CSV und JSON-Export.

### Layer

#### Domain Layer

Verantwortung:

- Formeln.
- Einheiten-/Plausibilitaetsregeln.
- Berechnungsmodelle.
- Ergebnis- und Warnobjekte.
- Audit-Trail-Erzeugung.

Abhaengigkeiten:

- Keine UI-Abhaengigkeit.
- Keine Infrastruktur-Abhaengigkeit.

#### Application Layer

Verantwortung:

- Use Cases.
- Explain Calculation.
- Validierungsrunner.
- Berichtsbuilder.
- Ports fuer Import, Export und Profile.

#### Infrastructure Layer

Verantwortung:

- JSON-Persistenz.
- SQLite-Persistenz.
- CSV-Import.
- JSON/CSV/PDF-Export.
- Profil- und Testfall-Dateisystemzugriff.

#### UI Layer

Verantwortung:

- Avalonia Views.
- ViewModels.
- Navigation.
- Dialoge fuer Import/Export.
- Lokale Speicherort-Konfiguration.

### Deployment

Publish-Profil:

```text
RuntimeIdentifier = win-x64
SelfContained = true
PublishSingleFile = true
PublishTrimmed = false
IncludeNativeLibrariesForSelfExtract = true
```

Ziel:

- Ein portabler Ordner mit EXE und optionalen Konfigurations-/Datenordnern.
- Keine Installation.
- Keine Adminrechte.
- Speicherort konfigurierbar:
  - `%APPDATA%/Messunsicherheit`
  - `data-store` neben der EXE.

### Konfiguration

Konfigurierbar muessen sein:

- Berechnungsprofilpfad.
- Formelquellen und Kapitelhinweise.
- Rundungsregeln.
- Erweiterungsfaktor.
- Mindestdatenmengen.
- Bereichsrandwarnungen.
- d2-Faktoren.
- Validierungstoleranzen.
- Speicherort.

### Sicherheit und Auditierbarkeit

- Keine Telemetrie.
- Keine Cloudspeicherung.
- Keine automatische Normtextuebernahme.
- Profil-Snapshot im Bericht.
- Deterministische Serialisierung.
- UTC-Zeitstempel.
- Warnungen als strukturierte Codes.
- Rechenweg als strukturierte Daten, nicht nur als Text.

## Definition of Done

Eine Version gilt fachlich fertig, wenn:

- Alle geforderten Entitaeten im Datenmodell abbildbar sind.
- Jede Formel eine Strategy und Metadaten besitzt.
- Jede Berechnung einen vollstaendigen Audit-Trail erzeugt.
- Absolute und relative Unsicherheit unterstuetzt werden.
- Restunsicherheit bei Bias-Korrektur berechnet und erklaert wird.
- Validierungssets importiert und berichtet werden koennen.
- PDF, CSV und JSON exportiert werden.
- Unit-, Integrations-, Export- und Regressionstests gruen sind.
- Die portable Windows-x64-EXE ohne Installation laeuft.

