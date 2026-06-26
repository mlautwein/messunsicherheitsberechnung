# Referenzvalidierungs-Paket

Dieses Verzeichnis enthaelt Referenzvalidierungs-Suites fuer zwei Zwecke:

- synthetische Dummy-Suites, die den Rechenkern und die Validierungsinfrastruktur
  technisch ausueben (`dataStatus: "dummy"`),
- oeffentliche Referenzfaelle mit dokumentierter Quelle und Sollwerten
  (`dataStatus: "reference"`).

Dummy-Suites sind **keine fachliche Produktvalidierung**. Sie verwenden frei
erfundene, selbstkonsistente Werte und duerfen nicht als Nachweis fuer eine
akkreditierte oder produktive Freigabe gelesen werden. Reale Referenzfaelle
muessen mit Quelle, Version, Dokumentstelle, Eingangsdaten, Sollwerten und
Toleranzen nachvollziehbar dokumentiert sein.

Keine Aenderung an der Berechnungslogik – ausschliesslich Validierungs-Infrastruktur.

## Dateiformat

Jede Datei ist eine `ReferenceValidationSuite` (Schema:
`schemas/reference-validation.schema.json`):

| Feld | Bedeutung |
| --- | --- |
| `schemaVersion` | Formatversion (`"1.0"`) |
| `id`, `name` | technische ID und Anzeigename der Suite |
| `source.name` | Quellenname (z. B. „AQS-BW", „Koch 2019", „Nordtest TR 537") |
| `source.version` | Version/Auflage der Quelle |
| `source.documentReference` | Literatur-/Dokumentreferenz (Tabelle, Abschnitt, Seite) |
| `source.dataStatus` | `dummy` (Platzhalter) oder `reference` (reale Daten) |
| `cases[].project` | vollstaendige Eingabedaten (Methode, Praezision, Bias, Ergebniskontext) |
| `cases[].expectedIntermediateResults` | erwartete Zwischenergebnisse (stepId/valueKind/name/expected/tolerance) |
| `cases[].expectedFinalResults` | erwartete Endergebnisse (name/expected/tolerance) |
| `cases[].expectedWarningCodes` | erwartete Warnungen |

Toleranzen werden je Erwartungswert gefuehrt. Endergebnisse sind nach dem Profil
gerundet (`iso-11352-2025`: 4 Nachkommastellen Standardunsicherheit, 2 fuer
Prozent); Zwischenergebnisse werden als unrundeter Trace-Wert verglichen.

## Ausfuehren (Batch-Runner)

Programmgesteuert (siehe `ReferenceValidationTests`):

```text
ReferenceValidationRepository.LoadAllAsync(dir, schema)  // laedt + schema-prueft alle *.json
ReferenceValidationRunner.RunAsync(loads)                // Soll-Ist-Vergleich je Fall
ReferenceValidationReportExporter.ExportJsonAsync(...)   // JSON-Bericht
ReferenceValidationReportExporter.ExportPdfAsync(...)    // PDF-Bericht
```

Schema-ungueltige Dateien werden **nicht gerechnet**, sondern mit Status
`Invalid` und Begruendung berichtet.

## Status der Beispiele (Dummy vs. real)

| Datei | Szenario | dataStatus | geprueft gegen |
| --- | --- | --- | --- |
| `01-single-reference-no-correction.json` | Einzelreferenz ohne Korrektur | **dummy** | Rechenkern (synthetisch) |
| `02-single-reference-with-correction.json` | Einzelreferenz mit Korrektur | **dummy** | Rechenkern (synthetisch) |
| `03-multiple-references.json` | Mehrfachreferenz (3 Niveaus) | **dummy** | Rechenkern (synthetisch) |
| `04-range-relative-uncertainty.json` | Bereich, relative Unsicherheit | **dummy** | Rechenkern (synthetisch) |
| `05-range-absolute-uncertainty.json` | Bereich, absolute Unsicherheit | **dummy** | Rechenkern (synthetisch) |
| `public/nordtest-tr537-bod-crm.json` | Nordtest TR 537, BOD CRM | **reference** | oeffentlicher Nordtest-Fall |

→ Die fuenf Top-Level-Beispiele sind weiterhin synthetische Dummy-Suites. Der
Ordner `public/` enthaelt den ersten realen oeffentlichen Referenzfall
(`Nordtest TR 537 - BOD CRM`). Weitere oeffentliche Faelle und nicht umsetzbare
Quellenentscheidungen sind in `docs/reference-validation-priority-a.md`
dokumentiert.

## Welche fachlichen Daten aus AQS-BW/Koch noch benoetigt werden

Pro Template zu ergaenzen (lizenzpflichtige Inhalte nicht im Repo ablegen):

1. **Quellenangaben** je Suite: `source.name`, `source.version`,
   `source.documentReference` (konkrete Tabelle/Seite), `dataStatus: "reference"`.
2. **Reale Eingabedaten**: Praezisionsreihen (idealerweise >= 20 Werte, sonst
   bleibt `precision.too-few-values`), Bias-/Referenzmessungen (>= 6 Werte gegen
   `bias.too-few-values`), zertifizierte Referenzwerte inkl. deren
   Standardunsicherheit, Konzentrations-/Umschaltgrenzen.
3. **Publizierte Soll-Werte** der Quelle: erwartete Standard-/erweiterte/relative
   Unsicherheit sowie ggf. Zwischengroessen (s, Bias, u_bias) als
   `expectedFinalResults`/`expectedIntermediateResults`.
4. **Quellenspezifische Toleranzen** (Rundung/Darstellung der Vorlage).
5. **Erwartete Warnungen**, sofern die Quelle Randlagen/Datenmengen abbildet.
6. Pruefen, ob die Profilkonstanten der Quelle entsprechen (k, d2-Faktoren,
   Mindestmengen, Rundung) – ggf. ein quellenspezifisches Profil hinterlegen.

## Formel-Abdeckung gegen Referenzwerte

| Formel | durch Template ausgeuebt | gegen reale Referenz geprueft |
| --- | --- | --- |
| `precision.sample-standard-deviation` | ja (01–05, public/Nordtest BOD CRM) | **teilweise – Nordtest BOD CRM** |
| `precision.pooled-standard-deviation` | **nein – kein Template** | **nein** |
| `precision.range-standard-deviation` | **nein – kein Template** | **nein** |
| `bias.single-reference` | ja (01, 02, 04, 05, public/Nordtest BOD CRM) | **teilweise – Nordtest BOD CRM** |
| `bias.multiple-references` | ja (03) | **nein – nur Dummy** |
| `bias.residual-standard-uncertainty` | ja (02) | **nein – nur Dummy** |
| `combination.additional-components` | **nein – kein Template** | **nein** |
| `combination.combined-standard-uncertainty` | ja (01–05, public/Nordtest BOD CRM) | **teilweise – Nordtest BOD CRM** |
| `combination.expanded-uncertainty` | ja (01–05, public/Nordtest BOD CRM) | **teilweise – Nordtest BOD CRM** |
| `presentation.relative-uncertainty` | ja (01–05, public/Nordtest BOD CRM) | **teilweise – Nordtest BOD CRM** |

**Offene Luecken (noch nicht durch ein Referenz-Template abgedeckt):**

- gepoolte Standardabweichung (`precision.pooled-standard-deviation`)
- Standardabweichung aus Spannweiten (`precision.range-standard-deviation`)
- zusaetzliche Standardunsicherheitsanteile (`combination.additional-components`)

Sobald reale Quelldaten vorliegen, sollten zusaetzlich Templates fuer diese drei
Formeln ergaenzt und `dataStatus` der jeweiligen Suite auf `reference` gesetzt
werden.
