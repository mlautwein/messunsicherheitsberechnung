# Private Referenzfälle (lizenzpflichtig/intern) — Vorlage

Reale Referenzbeispiele aus **AQS-BW, Koch, DIN oder Nordtest** gehören
**ausschließlich** in den Ordner:

```
samples/validation/private/
```

Dieser Ordner ist in `.gitignore` (Zeile `samples/validation/private/`) und darf
**niemals committet, gepusht oder in öffentliche Artefakte übernommen werden**.
Ins Repository gehören nur Dummy-/Template-Fälle ohne geschützte Inhalte (siehe
`samples/reference-validation/`).

> Diese Datei ist eine **Vorlage ohne echte Werte**. Trage hier keine
> lizenzpflichtigen Zahlen, Tabellen oder Normtexte ein.

## Was in `samples/validation/private/` abgelegt wird

Pro Quelle eine JSON-Datei im Format `schemas/reference-validation.schema.json`
mit `source.dataStatus: "reference"`. Jede Datei enthält:

- **Quelle**: `name`, `version`, `documentReference` (Tabelle/Abschnitt/Seite).
- **Eingabedaten** (`project`): Parameter, Matrix, Einheit, Bereich/Umschalt-
  konzentration; Präzisionsdaten (Modus + Werte); Bias-/Referenzdaten (Modus,
  beobachtete Werte, Referenzwert(e) inkl. deren Standardunsicherheit,
  Korrekturmodus); Messwert; ggf. Zusatzkomponenten; abweichende Profilkonstanten.
- **Erwartete Zwischenwerte** (`expectedIntermediateResults`): z. B. `mean`,
  `meanObserved`, `rmsBias`, `bias` — wie in der Quelle gedruckt.
- **Erwartete Endwerte** (`expectedFinalResults`): u_c, U, relative U, ggf.
  Restunsicherheit.
- **Toleranzen**: je Wert (gemäß Rundung/Darstellung der Quelle).
- **Erwartete Warnungen** (`expectedWarningCodes`), falls die Quelle Randlagen
  oder Datenmengen abbildet.

Struktur identisch zu den eingecheckten Templates unter
`samples/reference-validation/` — dort liegen die ausgefüllten Dummy-Beispiele
als Muster.

## Batch-Validierung auf privaten Fällen ausführen

Den vorhandenen Batch-Runner einfach auf diesen Ordner zeigen lassen
(`ReferenceValidationRepository.LoadAllAsync("samples/validation/private", schema)`
→ `ReferenceValidationRunner.RunAsync(...)` → JSON/PDF-Bericht). Die erzeugten
Soll/Ist-Berichte ebenfalls lokal/außerhalb des Repos ablegen, falls sie
geschützte Werte enthalten.

## Leak-Check (Pflicht vor jedem Commit)

Sicherstellen, dass nichts aus dem privaten Ordner im Git-Index landet:

```sh
sh build/check-private-leak.sh        # POSIX / git-bash / CI
```

Oder direkt (jede Shell, inkl. PowerShell):

```sh
git ls-files samples/validation/private/      # muss LEER sein
```

Liefert eines davon Treffer, ist ein Leak vorhanden — Datei aus dem Index nehmen
(`git rm --cached <pfad>`), bevor committet wird.
