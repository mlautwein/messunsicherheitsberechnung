# Datenmodell

## Uebersicht

Das Datenmodell trennt fachliche Messdaten, Methodenmetadaten, Berechnungsprofil
und Ergebnisbericht. Alle Modelle sind JSON-serialisierbar und koennen spaeter
verlustfrei in SQLite-Tabellen abgebildet werden.

## Kernobjekte

### UncertaintyProject

- `id`: stabile Projekt-ID.
- `name`: Projektname.
- `createdAt`, `modifiedAt`: Zeitstempel in UTC.
- `laboratory`, `analyst`: Berichtsdaten.
- `method`: Messmethode und Anwendungsbereich.
- `calculationProfileId`: z. B. `iso-11352-2025`.
- `precisionData`: Praezisionsdaten.
- `biasData`: Bias-/Richtigkeitsdaten.
- `additionalComponents`: optionale weitere Standardunsicherheitsanteile.
- `resultContext`: Ergebniswert, Einheit, Grenzwert, Berichtskonzentration.

### MeasurementMethod

- `methodName`: Methodenname.
- `parameter`: Messgroesse/Analyt.
- `matrix`: Matrix.
- `unit`: Ergebniseinheit.
- `calibrationRange`: Funktions- oder Kennlinienbereich.
- `concentrationRanges`: fachliche Konzentrationsbereiche.
- `uncertaintyMode`: `Absolute`, `Relative` oder `Auto`.

### ConcentrationRange

- `name`: z. B. `low`, `working`, `high`.
- `lower`, `upper`: Grenzen in Ergebniseinheit.
- `uncertaintyPresentation`: bevorzugte Angabe.
- `switchConcentration`: optionaler Umschaltpunkt absolut/relativ.
- `notes`: freie fachliche Begruendung.

### PrecisionDataSet

- `mode`: `Replicates`, `PooledGroups`, `Ranges`.
- `replicates`: Einzelwerte eines Kontroll- oder Routinedatensatzes.
- `groups`: Gruppen fuer gepoolte Standardabweichung.
- `ranges`: Spannweiten aus Wiederholmessungen.
- `coversWholeAnalyticalProcess`: fachliche Angabe zur Abdeckung.

### BiasDataSet

- `mode`: `SingleReference`, `MultipleReferences`, `Recovery`, `ExternalQualityControl`.
- `correctionMode`: `NoCorrection`, `CorrectedResult`, `MethodCorrection`.
- `references`: Referenzdatensaetze.

### ReferenceMeasurement

- `name`: Referenzmaterial/Probe.
- `observedValues`: Messwerte.
- `referenceValue`: Soll-/Referenzwert.
- `referenceStandardUncertainty`: Standardunsicherheit des Referenzwerts.
- `unit`: Einheit.

### AdditionalUncertaintyComponent

- `name`: Komponente, z. B. Probenvorbereitung.
- `standardUncertainty`: Standardunsicherheit.
- `unit`: Einheit.
- `distribution`: optional fuer spaetere GUM-nahe Erweiterungen.
- `source`: Herkunft/Begruendung.

### ResultContext

- `measuredValue`: Ergebnis vor optionaler Bias-Korrektur.
- `correctedValue`: Ergebnis nach Korrektur, falls angewandt.
- `unit`: Einheit.
- `reportingLimit`: optionaler Grenzwert.
- `decimalPlaces`: Zielrundung.

## Ergebnisobjekte

### UncertaintyResult

- `precisionStandardUncertainty`
- `biasStandardUncertainty`
- `biasResidualStandardUncertainty`
- `combinedStandardUncertainty`
- `expandedUncertainty`
- `residualCombinedStandardUncertainty`
- `residualExpandedUncertainty`
- `absoluteUncertainty`
- `relativeUncertaintyPercent`
- `selectedPresentation`
- `correctedResult`
- `coverageFactor`
- `warnings`
- `trace`

### CalculationTrace

- `stepId`
- `formulaId`
- `formulaName`
- `sourceReference`
- `inputs`
- `intermediateResults`
- `output`
- `unit`
- `rounding`
- `conditions`
- `warnings`

## Persistenz

### JSON

Eine Projektdatei enthaelt Projekt, Profil-ID und optional einen Snapshot des
verwendeten Profils. Fuer Audits ist der Snapshot empfohlen.

### SQLite

Tabellenentwurf fuer spaeter:

- `Projects`
- `Methods`
- `ConcentrationRanges`
- `PrecisionValues`
- `PrecisionGroups`
- `ReferenceMeasurements`
- `ReferenceObservedValues`
- `AdditionalComponents`
- `CalculationRuns`
- `CalculationTraceEntries`
- `FormulaProfiles`

