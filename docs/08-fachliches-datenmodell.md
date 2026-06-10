# Fachliches Datenmodell

App zur Berechnung der Messunsicherheit und Restunsicherheit nach
DIN ISO 11352 / Nordtest / AQS-BW-Koch.

Dieses Modell beschreibt fachliche Entitaeten, Validierungsregeln und
Beziehungen. Es bildet absolute und relative Unsicherheiten gleichrangig ab.
Normtexte, konkrete DIN-Kapitel und lizenzierte Beispieldaten werden nicht
fest eingebettet, sondern ueber konfigurierbare Referenzen abgebildet.

## Datentypen

| Typ | Bedeutung |
| --- | --- |
| `uuid` | Stabile technische ID |
| `string` | Text |
| `decimal` | Fachlicher Zahlenwert, JSON-Zahl |
| `integer` | Ganze Zahl |
| `boolean` | Wahr/Falsch |
| `date-time` | ISO-8601-Zeitstempel |
| `date` | ISO-8601-Datum |
| `enum` | Fester Wert aus definierter Liste |
| `array<T>` | Liste von Objekten eines Typs |
| `object` | Eingebettetes Objekt |

## Zentrale Enumerationen

| Enum | Werte |
| --- | --- |
| `UncertaintyKind` | `absolute`, `relative`, `both` |
| `UncertaintySelectionMode` | `absolute`, `relative`, `auto` |
| `DataOrigin` | `manual`, `csv`, `excel`, `json`, `sqlite`, `lims` |
| `CorrectionMode` | `none`, `resultCorrected`, `methodCorrection` |
| `PrecisionMode` | `replicates`, `pooledGroups`, `ranges`, `externalEstimate` |
| `BiasMode` | `none`, `singleReference`, `multipleReferences`, `recovery`, `proficiencyTest` |
| `WarningSeverity` | `info`, `warning`, `error` |
| `FormulaStatus` | `active`, `draft`, `deprecated` |

## 1. Projekt

### Zweck

Klammer fuer Methode, Daten, Berechnungen, Ergebnisse und Berichte.

### Felder

| Feld | Typ | Pflicht | Validierung |
| --- | --- | --- | --- |
| `id` | `uuid` | ja | Eindeutig |
| `name` | `string` | ja | 1 bis 200 Zeichen |
| `laboratory` | `string` | nein | Max. 200 Zeichen |
| `analyst` | `string` | nein | Max. 200 Zeichen |
| `createdAt` | `date-time` | ja | Nicht in der Zukunft |
| `modifiedAt` | `date-time` | ja | `>= createdAt` |
| `normProfileId` | `string` | ja | Muss existierendes Profil referenzieren |
| `calculationProfileVersion` | `string` | ja | Nicht leer |
| `analyticalProcedureId` | `uuid` | ja | Muss existieren |
| `status` | `enum` | ja | `draft`, `calculated`, `validated`, `approved`, `archived` |
| `notes` | `string` | nein | Keine Normtexte erzwingen |

### Beziehungen

- Ein Projekt hat genau ein Analysenverfahren.
- Ein Projekt hat viele Qualitaetskontrolldaten, Validierungsdaten,
  Ringversuchs-/Referenzdaten, Berechnungsschritte, Ergebnisse und Berichte.

### JSON-Beispiel

```json
{
  "id": "3c3d5d5d-9e7a-4c92-a7f4-4f5a4c0e25fd",
  "name": "MU Nitrat Abwasser 2026",
  "laboratory": "Labor A",
  "analyst": "M. Muster",
  "createdAt": "2026-06-10T08:00:00Z",
  "modifiedAt": "2026-06-10T09:15:00Z",
  "normProfileId": "iso-11352-2025",
  "calculationProfileVersion": "2025.1",
  "analyticalProcedureId": "2d11f36f-e32a-4c3f-aea2-c845dc629791",
  "status": "calculated",
  "notes": "Synthetisches Beispiel."
}
```

## 2. Analysenverfahren

### Felder

| Feld | Typ | Pflicht | Validierung |
| --- | --- | --- | --- |
| `id` | `uuid` | ja | Eindeutig |
| `name` | `string` | ja | 1 bis 200 Zeichen |
| `methodCode` | `string` | nein | Laborinterner Code |
| `parameterId` | `uuid` | ja | Muss existieren |
| `matrixId` | `uuid` | ja | Muss existieren |
| `resultUnitId` | `uuid` | ja | Muss existieren |
| `concentrationRangeIds` | `array<uuid>` | ja | Mindestens ein Bereich |
| `uncertaintySelectionMode` | `enum` | ja | `absolute`, `relative`, `auto` |
| `defaultCoverageFactor` | `decimal` | ja | `> 0`, typischerweise Profilwert |
| `calibrationRangeLower` | `decimal` | nein | Wenn gesetzt: `< upper` |
| `calibrationRangeUpper` | `decimal` | nein | Wenn gesetzt: `> lower` |
| `isActive` | `boolean` | ja | - |

### Beziehungen

- Verweist auf Parameter, Matrix, Einheit und Konzentrationsbereiche.
- Wird von Projekten verwendet.

### JSON-Beispiel

```json
{
  "id": "2d11f36f-e32a-4c3f-aea2-c845dc629791",
  "name": "Photometrische Nitratbestimmung",
  "methodCode": "NO3-PHOT-01",
  "parameterId": "38b24a98-d99d-44fd-87d3-5ac5f44da174",
  "matrixId": "2fd1e178-8d9d-4cc4-a55f-5dc45948b92f",
  "resultUnitId": "293638bb-ae64-49a4-b5a8-49c965064f8e",
  "concentrationRangeIds": ["6cf62a57-94d0-42fa-9d63-d81de27de554"],
  "uncertaintySelectionMode": "auto",
  "defaultCoverageFactor": 2.0,
  "calibrationRangeLower": 0.05,
  "calibrationRangeUpper": 50.0,
  "isActive": true
}
```

## 3. Parameter

### Felder

| Feld | Typ | Pflicht | Validierung |
| --- | --- | --- | --- |
| `id` | `uuid` | ja | Eindeutig |
| `name` | `string` | ja | 1 bis 200 Zeichen |
| `symbol` | `string` | nein | Max. 50 Zeichen |
| `casNumber` | `string` | nein | Formatpruefung optional |
| `description` | `string` | nein | Max. 1000 Zeichen |

### Beziehungen

- Wird von Analysenverfahren referenziert.

### JSON-Beispiel

```json
{
  "id": "38b24a98-d99d-44fd-87d3-5ac5f44da174",
  "name": "Nitrat",
  "symbol": "NO3-N",
  "casNumber": "14797-55-8",
  "description": "Parameter fuer Wasseranalytik."
}
```

## 4. Matrix

### Felder

| Feld | Typ | Pflicht | Validierung |
| --- | --- | --- | --- |
| `id` | `uuid` | ja | Eindeutig |
| `name` | `string` | ja | 1 bis 200 Zeichen |
| `matrixGroup` | `string` | nein | Z. B. Wasser, Abwasser, Schlamm |
| `description` | `string` | nein | Max. 1000 Zeichen |

### Beziehungen

- Wird von Analysenverfahren und Datenpunkten referenziert.

### JSON-Beispiel

```json
{
  "id": "2fd1e178-8d9d-4cc4-a55f-5dc45948b92f",
  "name": "Kommunales Abwasser",
  "matrixGroup": "Wasser",
  "description": "Ablauf Klaeranlage."
}
```

## 5. Konzentrationsbereich

### Felder

| Feld | Typ | Pflicht | Validierung |
| --- | --- | --- | --- |
| `id` | `uuid` | ja | Eindeutig |
| `name` | `string` | ja | 1 bis 100 Zeichen |
| `lowerLimit` | `decimal` | ja | `>= 0`, `< upperLimit` |
| `upperLimit` | `decimal` | ja | `> lowerLimit` |
| `unitId` | `uuid` | ja | Muss existieren |
| `preferredUncertaintyKind` | `enum` | ja | `absolute`, `relative`, `both` |
| `switchConcentration` | `decimal` | nein | Muss innerhalb des Bereichs liegen |
| `absoluteUncertaintyValid` | `boolean` | ja | - |
| `relativeUncertaintyValid` | `boolean` | ja | - |
| `nearLimitWarningFraction` | `decimal` | nein | `0 <= value <= 0.5` |

### Beziehungen

- Gehoert zu einem Analysenverfahren.
- Referenziert eine Einheit.
- Steuert die automatische Wahl absolut/relativ.

### JSON-Beispiel

```json
{
  "id": "6cf62a57-94d0-42fa-9d63-d81de27de554",
  "name": "Arbeitsbereich niedrig",
  "lowerLimit": 0.05,
  "upperLimit": 5.0,
  "unitId": "293638bb-ae64-49a4-b5a8-49c965064f8e",
  "preferredUncertaintyKind": "both",
  "switchConcentration": 1.0,
  "absoluteUncertaintyValid": true,
  "relativeUncertaintyValid": true,
  "nearLimitWarningFraction": 0.1
}
```

## 6. Einheit

### Felder

| Feld | Typ | Pflicht | Validierung |
| --- | --- | --- | --- |
| `id` | `uuid` | ja | Eindeutig |
| `symbol` | `string` | ja | 1 bis 50 Zeichen |
| `name` | `string` | ja | 1 bis 100 Zeichen |
| `quantityKind` | `string` | ja | Z. B. mass concentration |
| `conversionFactorToBase` | `decimal` | nein | `> 0`, falls konvertierbar |
| `baseUnitSymbol` | `string` | nein | Muss zu `quantityKind` passen |

### Beziehungen

- Wird von Methoden, Bereichen, Datenpunkten und Ergebnissen referenziert.

### JSON-Beispiel

```json
{
  "id": "293638bb-ae64-49a4-b5a8-49c965064f8e",
  "symbol": "mg/L",
  "name": "Milligramm pro Liter",
  "quantityKind": "mass concentration",
  "conversionFactorToBase": 1.0,
  "baseUnitSymbol": "mg/L"
}
```

## 7. Qualitaetskontrolldaten

### Felder

| Feld | Typ | Pflicht | Validierung |
| --- | --- | --- | --- |
| `id` | `uuid` | ja | Eindeutig |
| `projectId` | `uuid` | ja | Muss existieren |
| `analyticalProcedureId` | `uuid` | ja | Muss existieren |
| `sampleName` | `string` | ja | 1 bis 200 Zeichen |
| `controlLevel` | `string` | nein | Z. B. low, mid, high |
| `measurementDate` | `date` | ja | Nicht in der Zukunft |
| `value` | `decimal` | ja | Muss zur Einheit passen |
| `unitId` | `uuid` | ja | Muss existieren |
| `batchId` | `string` | nein | Max. 100 Zeichen |
| `origin` | `enum` | ja | Datenherkunft |
| `includedInPrecision` | `boolean` | ja | - |

### Beziehungen

- Kann als Praezisionsdaten aggregiert werden.
- Gehoert zu Projekt und Analysenverfahren.

### JSON-Beispiel

```json
{
  "id": "5f1d4ad8-21e1-4b6c-b4fa-e0bf3d8a5f49",
  "projectId": "3c3d5d5d-9e7a-4c92-a7f4-4f5a4c0e25fd",
  "analyticalProcedureId": "2d11f36f-e32a-4c3f-aea2-c845dc629791",
  "sampleName": "QC-low",
  "controlLevel": "low",
  "measurementDate": "2026-05-18",
  "value": 1.03,
  "unitId": "293638bb-ae64-49a4-b5a8-49c965064f8e",
  "batchId": "B-2026-05",
  "origin": "manual",
  "includedInPrecision": true
}
```

## 8. Validierungsdaten

### Felder

| Feld | Typ | Pflicht | Validierung |
| --- | --- | --- | --- |
| `id` | `uuid` | ja | Eindeutig |
| `projectId` | `uuid` | ja | Muss existieren |
| `validationType` | `enum` | ja | `linearity`, `recovery`, `precision`, `bias`, `range` |
| `description` | `string` | nein | Max. 1000 Zeichen |
| `level` | `decimal` | nein | Muss im Methodenbereich liegen |
| `value` | `decimal` | ja | Numerisch plausibel |
| `unitId` | `uuid` | ja | Muss existieren |
| `replicateGroup` | `string` | nein | Gruppierung |
| `origin` | `enum` | ja | Datenherkunft |

### Beziehungen

- Quelle fuer Praezisions- und Bias-Schaetzungen.
- Gehoert zu einem Projekt.

### JSON-Beispiel

```json
{
  "id": "335a72c4-6da0-45b6-ac1b-9c3e1cbe7b8a",
  "projectId": "3c3d5d5d-9e7a-4c92-a7f4-4f5a4c0e25fd",
  "validationType": "recovery",
  "description": "Wiederfindung bei niedrigem Niveau",
  "level": 1.0,
  "value": 0.98,
  "unitId": "293638bb-ae64-49a4-b5a8-49c965064f8e",
  "replicateGroup": "REC-low-01",
  "origin": "csv"
}
```

## 9. Ringversuchs-/Referenzdaten

### Felder

| Feld | Typ | Pflicht | Validierung |
| --- | --- | --- | --- |
| `id` | `uuid` | ja | Eindeutig |
| `projectId` | `uuid` | ja | Muss existieren |
| `dataType` | `enum` | ja | `referenceMaterial`, `proficiencyTest`, `controlSample` |
| `provider` | `string` | nein | Max. 200 Zeichen |
| `materialName` | `string` | ja | 1 bis 200 Zeichen |
| `assignedValue` | `decimal` | ja | Muss zur Einheit passen |
| `assignedStandardUncertainty` | `decimal` | ja | `>= 0` |
| `laboratoryMean` | `decimal` | nein | Aus Messwerten ableitbar |
| `unitId` | `uuid` | ja | Muss existieren |
| `coverageInfo` | `string` | nein | Z. B. Angabe zu k oder Konfidenz |
| `certificateReference` | `string` | nein | Keine Zertifikatstexte kopieren |

### Beziehungen

- Wird von Bias-Daten referenziert.
- Kann Validierungsdaten speisen.

### JSON-Beispiel

```json
{
  "id": "84cb8752-f3d6-4a76-9b69-8a72d996677c",
  "projectId": "3c3d5d5d-9e7a-4c92-a7f4-4f5a4c0e25fd",
  "dataType": "referenceMaterial",
  "provider": "CRM Provider",
  "materialName": "CRM-NO3-01",
  "assignedValue": 1.0,
  "assignedStandardUncertainty": 0.03,
  "laboratoryMean": 1.04,
  "unitId": "293638bb-ae64-49a4-b5a8-49c965064f8e",
  "coverageInfo": "u as standard uncertainty",
  "certificateReference": "CRM-NO3-01 certificate"
}
```

## 10. Bias-Daten

### Felder

| Feld | Typ | Pflicht | Validierung |
| --- | --- | --- | --- |
| `id` | `uuid` | ja | Eindeutig |
| `projectId` | `uuid` | ja | Muss existieren |
| `biasMode` | `enum` | ja | Bias-Schaetzmethode |
| `referenceDataIds` | `array<uuid>` | nein | Pflicht, wenn Bias nicht `none` |
| `observedMean` | `decimal` | ja | Aus Einzelwerten berechenbar oder eingegeben |
| `referenceValue` | `decimal` | nein | Pflicht bei Referenzdaten |
| `biasAbsolute` | `decimal` | ja | `observedMean - referenceValue` |
| `biasRelativePercent` | `decimal` | nein | Nur wenn Bezug ungleich 0 |
| `standardUncertaintyAbsolute` | `decimal` | ja | `>= 0` |
| `standardUncertaintyRelativePercent` | `decimal` | nein | `>= 0` |
| `correctionMode` | `enum` | ja | Bias-Behandlung |
| `isSignificant` | `boolean` | nein | Ergebnis einer Signifikanzbewertung |

### Beziehungen

- Verweist auf Ringversuchs-/Referenzdaten.
- Geht in Ergebnis und Restunsicherheit ein.

### JSON-Beispiel

```json
{
  "id": "5074976d-3341-498d-b2f0-421cf28aa58c",
  "projectId": "3c3d5d5d-9e7a-4c92-a7f4-4f5a4c0e25fd",
  "biasMode": "singleReference",
  "referenceDataIds": ["84cb8752-f3d6-4a76-9b69-8a72d996677c"],
  "observedMean": 1.04,
  "referenceValue": 1.0,
  "biasAbsolute": 0.04,
  "biasRelativePercent": 4.0,
  "standardUncertaintyAbsolute": 0.05,
  "standardUncertaintyRelativePercent": 5.0,
  "correctionMode": "resultCorrected",
  "isSignificant": false
}
```

## 11. Praezisionsdaten

### Felder

| Feld | Typ | Pflicht | Validierung |
| --- | --- | --- | --- |
| `id` | `uuid` | ja | Eindeutig |
| `projectId` | `uuid` | ja | Muss existieren |
| `precisionMode` | `enum` | ja | Datenmodell fuer Praezision |
| `sourceDataIds` | `array<uuid>` | ja | QC- oder Validierungsdaten |
| `numberOfValues` | `integer` | ja | `>= 2`, Profilwarnung bei zu wenig Daten |
| `meanValue` | `decimal` | nein | Pflicht fuer relative Praezision |
| `standardDeviationAbsolute` | `decimal` | ja | `>= 0` |
| `relativeStandardDeviationPercent` | `decimal` | nein | `>= 0`, wenn `meanValue != 0` |
| `pooledDegreesOfFreedom` | `integer` | nein | `>= 1` bei Pooling |
| `coversWholeAnalyticalProcess` | `boolean` | ja | Berichtspflichtig |
| `unitId` | `uuid` | ja | Muss existieren |

### Beziehungen

- Aggregiert Qualitaetskontrolldaten und/oder Validierungsdaten.
- Geht in Ergebnis ein.

### JSON-Beispiel

```json
{
  "id": "c6112bb7-71c2-4f73-9fd1-f156387e2412",
  "projectId": "3c3d5d5d-9e7a-4c92-a7f4-4f5a4c0e25fd",
  "precisionMode": "replicates",
  "sourceDataIds": ["5f1d4ad8-21e1-4b6c-b4fa-e0bf3d8a5f49"],
  "numberOfValues": 20,
  "meanValue": 1.02,
  "standardDeviationAbsolute": 0.06,
  "relativeStandardDeviationPercent": 5.88,
  "pooledDegreesOfFreedom": null,
  "coversWholeAnalyticalProcess": true,
  "unitId": "293638bb-ae64-49a4-b5a8-49c965064f8e"
}
```

## 12. Formel

### Felder

| Feld | Typ | Pflicht | Validierung |
| --- | --- | --- | --- |
| `id` | `string` | ja | Stabil, eindeutig |
| `version` | `string` | ja | Semantisch oder profilspezifisch |
| `name` | `string` | ja | 1 bis 200 Zeichen |
| `expression` | `string` | ja | Neutrale mathematische Notation |
| `description` | `string` | ja | Keine geschuetzten Normtexte |
| `sourceReference` | `string` | ja | Konfigurierbarer Kapitel-/Quellenhinweis |
| `inputParameters` | `array<object>` | ja | Mindestens ein Parameter |
| `outputParameters` | `array<object>` | ja | Mindestens ein Parameter |
| `validityConditions` | `array<string>` | nein | Gueltigkeitsbedingungen |
| `status` | `enum` | ja | `active`, `draft`, `deprecated` |

### Beziehungen

- Wird von Berechnungsschritten referenziert.
- Gehoert zu einem Norm-/Berechnungsprofil.

### JSON-Beispiel

```json
{
  "id": "combination.combined-standard-uncertainty",
  "version": "2025.1",
  "name": "Kombinierte Standardunsicherheit",
  "expression": "u_c = sqrt(u_precision^2 + u_bias^2 + sum(u_additional^2))",
  "description": "Fasst kompatible Standardunsicherheiten quadratisch zusammen.",
  "sourceReference": "ISO 11352:2025; exakter DIN-Abschnitt lokal konfigurierbar",
  "inputParameters": [
    { "name": "u_precision", "type": "decimal", "unitRole": "resultUnit" },
    { "name": "u_bias", "type": "decimal", "unitRole": "resultUnit" }
  ],
  "outputParameters": [
    { "name": "u_c", "type": "decimal", "unitRole": "resultUnit" }
  ],
  "validityConditions": ["Alle Eingaben sind Standardunsicherheiten."],
  "status": "active"
}
```

## 13. Berechnungsschritt

### Felder

| Feld | Typ | Pflicht | Validierung |
| --- | --- | --- | --- |
| `id` | `uuid` | ja | Eindeutig |
| `projectId` | `uuid` | ja | Muss existieren |
| `sequenceNumber` | `integer` | ja | `>= 1`, eindeutig je Berechnung |
| `formulaId` | `string` | ja | Muss existierende Formel referenzieren |
| `formulaVersion` | `string` | ja | Muss zur Formel passen |
| `inputs` | `object` | ja | Alle Pflichtparameter vorhanden |
| `intermediateResults` | `object` | nein | Numerisch nachvollziehbar |
| `output` | `object` | ja | Wert, Einheit, Art absolut/relativ |
| `roundingRule` | `string` | ja | Profilregel oder projektspezifisch |
| `warnings` | `array<object>` | nein | Strukturierte Warnungen |

### Beziehungen

- Gehoert zu Projekt und Ergebnis.
- Referenziert genau eine Formel.

### JSON-Beispiel

```json
{
  "id": "0f85c362-e05d-4a38-9e68-1cc6ccf4f86b",
  "projectId": "3c3d5d5d-9e7a-4c92-a7f4-4f5a4c0e25fd",
  "sequenceNumber": 5,
  "formulaId": "combination.combined-standard-uncertainty",
  "formulaVersion": "2025.1",
  "inputs": {
    "u_precision": { "value": 0.06, "unit": "mg/L", "kind": "absolute" },
    "u_bias": { "value": 0.05, "unit": "mg/L", "kind": "absolute" }
  },
  "intermediateResults": {
    "sumOfSquares": 0.0061
  },
  "output": {
    "name": "combinedStandardUncertainty",
    "value": 0.0781,
    "unit": "mg/L",
    "kind": "absolute"
  },
  "roundingRule": "standardUncertaintyDigits=4",
  "warnings": []
}
```

## 14. Ergebnis

### Felder

| Feld | Typ | Pflicht | Validierung |
| --- | --- | --- | --- |
| `id` | `uuid` | ja | Eindeutig |
| `projectId` | `uuid` | ja | Muss existieren |
| `resultValue` | `decimal` | ja | Muss zur Einheit passen |
| `correctedResultValue` | `decimal` | nein | Pflicht bei dokumentierter Korrektur, falls Ergebnis korrigiert |
| `unitId` | `uuid` | ja | Muss existieren |
| `precisionStandardUncertaintyAbsolute` | `decimal` | ja | `>= 0` |
| `precisionStandardUncertaintyRelativePercent` | `decimal` | nein | `>= 0` |
| `biasStandardUncertaintyAbsolute` | `decimal` | ja | `>= 0` |
| `biasStandardUncertaintyRelativePercent` | `decimal` | nein | `>= 0` |
| `combinedStandardUncertaintyAbsolute` | `decimal` | ja | `>= 0` |
| `combinedStandardUncertaintyRelativePercent` | `decimal` | nein | `>= 0` |
| `expandedUncertaintyAbsolute` | `decimal` | ja | `>= 0` |
| `expandedUncertaintyRelativePercent` | `decimal` | nein | `>= 0` |
| `residualStandardUncertaintyAbsolute` | `decimal` | nein | Pflicht bei Bias-Korrektur |
| `residualExpandedUncertaintyAbsolute` | `decimal` | nein | Pflicht bei Bias-Korrektur |
| `reportedUncertaintyKind` | `enum` | ja | `absolute`, `relative`, `both` |
| `coverageFactor` | `decimal` | ja | `> 0` |
| `isNearLimit` | `boolean` | ja | Aus Grenzwertlogik |
| `createdAt` | `date-time` | ja | - |

### Beziehungen

- Gehoert zu Projekt.
- Hat viele Berechnungsschritte.
- Wird in Bericht referenziert.

### JSON-Beispiel

```json
{
  "id": "f258055a-01ec-49c6-b655-87603e5578f5",
  "projectId": "3c3d5d5d-9e7a-4c92-a7f4-4f5a4c0e25fd",
  "resultValue": 1.04,
  "correctedResultValue": 1.0,
  "unitId": "293638bb-ae64-49a4-b5a8-49c965064f8e",
  "precisionStandardUncertaintyAbsolute": 0.06,
  "precisionStandardUncertaintyRelativePercent": 5.77,
  "biasStandardUncertaintyAbsolute": 0.05,
  "biasStandardUncertaintyRelativePercent": 4.81,
  "combinedStandardUncertaintyAbsolute": 0.0781,
  "combinedStandardUncertaintyRelativePercent": 7.51,
  "expandedUncertaintyAbsolute": 0.1562,
  "expandedUncertaintyRelativePercent": 15.02,
  "residualStandardUncertaintyAbsolute": 0.0710,
  "residualExpandedUncertaintyAbsolute": 0.1420,
  "reportedUncertaintyKind": "both",
  "coverageFactor": 2.0,
  "isNearLimit": false,
  "createdAt": "2026-06-10T09:15:00Z"
}
```

## 15. Bericht

### Felder

| Feld | Typ | Pflicht | Validierung |
| --- | --- | --- | --- |
| `id` | `uuid` | ja | Eindeutig |
| `projectId` | `uuid` | ja | Muss existieren |
| `resultId` | `uuid` | ja | Muss existieren |
| `reportNumber` | `string` | ja | Eindeutig je Labor oder Projekt |
| `generatedAt` | `date-time` | ja | Nicht vor Ergebniszeitpunkt |
| `generatedBy` | `string` | ja | 1 bis 200 Zeichen |
| `format` | `enum` | ja | `pdf`, `csv`, `json`, `xlsx` |
| `language` | `string` | ja | ISO-Sprachcode |
| `includesFormulaTrace` | `boolean` | ja | Fuer Auditberichte empfohlen |
| `includesInputData` | `boolean` | ja | Fuer Auditberichte empfohlen |
| `filePath` | `string` | nein | Lokaler Pfad |
| `checksumSha256` | `string` | nein | 64 Hex-Zeichen |

### Beziehungen

- Gehoert zu Projekt und Ergebnis.
- Enthaltene Berechnungsschritte werden ueber Ergebnis/Projekt referenziert.

### JSON-Beispiel

```json
{
  "id": "bf8ec090-fbd5-44dc-bfdd-160552c8ad72",
  "projectId": "3c3d5d5d-9e7a-4c92-a7f4-4f5a4c0e25fd",
  "resultId": "f258055a-01ec-49c6-b655-87603e5578f5",
  "reportNumber": "MU-2026-0001",
  "generatedAt": "2026-06-10T09:20:00Z",
  "generatedBy": "M. Muster",
  "format": "pdf",
  "language": "de",
  "includesFormulaTrace": true,
  "includesInputData": true,
  "filePath": "reports/MU-2026-0001.pdf",
  "checksumSha256": "8f1d2d8f9a6f2e7138a01e1db2c3a4f5d6e7a8b90123456789abcdef01234567"
}
```

## 16. Gemeinsames Unsicherheitswert-Objekt

Um absolute und relative Unsicherheiten konsistent abzubilden, sollte jede
Unsicherheitsgroesse optional dieses eingebettete Objekt verwenden.

### Felder

| Feld | Typ | Pflicht | Validierung |
| --- | --- | --- | --- |
| `absoluteValue` | `decimal` | nein | `>= 0`, Pflicht wenn `kind` absolute/both |
| `absoluteUnitId` | `uuid` | nein | Pflicht bei `absoluteValue` |
| `relativePercent` | `decimal` | nein | `>= 0`, Pflicht wenn `kind` relative/both |
| `referenceValue` | `decimal` | nein | Pflicht fuer relative Berechnung |
| `referenceUnitId` | `uuid` | nein | Pflicht bei `referenceValue` |
| `kind` | `enum` | ja | `absolute`, `relative`, `both` |

### JSON-Beispiel

```json
{
  "kind": "both",
  "absoluteValue": 0.1562,
  "absoluteUnitId": "293638bb-ae64-49a4-b5a8-49c965064f8e",
  "relativePercent": 15.02,
  "referenceValue": 1.04,
  "referenceUnitId": "293638bb-ae64-49a4-b5a8-49c965064f8e"
}
```

## Beziehungsskizze

```text
Projekt
  -> Analysenverfahren
       -> Parameter
       -> Matrix
       -> Einheit
       -> Konzentrationsbereich*
  -> Qualitaetskontrolldaten*
  -> Validierungsdaten*
  -> Ringversuchs-/Referenzdaten*
  -> Praezisionsdaten*
  -> Bias-Daten*
  -> Berechnungsschritt*
       -> Formel
  -> Ergebnis*
  -> Bericht*
```

## Uebergreifende Validierungsregeln

- Einheiten muessen innerhalb einer Berechnung kompatibel sein.
- Relative Unsicherheit darf nur berechnet werden, wenn der Bezugswert ungleich
  0 ist.
- Absolute Unsicherheit muss dieselbe Groessenart wie das Ergebnis haben.
- Bei `reportedUncertaintyKind = relative` muss `expandedUncertaintyRelativePercent`
  vorhanden sein.
- Bei `reportedUncertaintyKind = absolute` muss `expandedUncertaintyAbsolute`
  vorhanden sein.
- Bei `reportedUncertaintyKind = both` muessen beide Angaben vorhanden sein.
- Bei Bias-Korrektur muessen korrigierter Wert, Korrekturmodus und
  Restunsicherheit dokumentiert sein.
- Jede Ergebniszahl muss auf Formel- und Berechnungsschritte rueckfuehrbar sein.
- Warnungen bei unzureichender Datenlage sind Ergebnisbestandteil, nicht nur UI.

