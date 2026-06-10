# Formelmodell

## Prinzip

Formeln werden nicht als verstreuter Code dokumentiert, sondern als versionierte
Metadaten plus deterministische Implementierung. Der Code fuehrt eine Formel-ID
aus; die Formelbibliothek liefert Name, Darstellung, Beschreibung, Quellenhinweis,
Parameter, Ausgabe, Gueltigkeitsbedingungen und Profilkonstanten.

## FormulaDefinition

- `id`: stabile ID, z. B. `precision.sample-standard-deviation`.
- `version`: Formelversionsstand.
- `name`: sprechender Name.
- `expression`: mathematische Darstellung in neutraler Schreibweise.
- `description`: frei formulierbarer, nicht urheberrechtlich geschuetzter Text.
- `inputs`: erwartete Parameter mit Einheitstyp.
- `outputs`: Ergebnisparameter.
- `source`: konfigurierbarer Quellen-/Kapitelhinweis.
- `conditions`: Gueltigkeitsbedingungen.
- `constants`: optionale Konstantenreferenzen.
- `rounding`: empfohlene Rundung.

## CalculationProfile

Ein Profil gruppiert Formeln und Regeln fuer eine Norm-/Methodenumsetzung.

- `id`: `iso-11352-2025`.
- `displayName`: Anzeige in UI/Bericht.
- `basis`: Norm-/Leitfadenbasis.
- `effectiveFrom`: Versionsdatum.
- `minimumPrecisionReplicates`: Default fuer Warnungen, im 2025-Profil `20`.
- `coverageFactor`: Default-Erweiterungsfaktor.
- `rangeWarningFraction`: Anteil des Bereichs fuer Bereichsrandwarnungen.
- `rounding`: globale Rundungsregeln.
- `rangeFactors`: d2-Faktoren fuer Spannweitenverfahren.
- `formulaReferences`: Formeldefinitionen.

## Implementierte Formelgruppen

### Praezision

- Stichprobenmittelwert.
- Stichprobenstandardabweichung.
- Relative Standardabweichung.
- Gepoolte Standardabweichung.
- Standardabweichung aus mittlerer Spannweite und d2-Faktor.

### Bias/Richtigkeit

- Einzelreferenz: beobachteter Bias, Standardfehler des Mittelwerts,
  Standardunsicherheit des Referenzwerts.
- Mehrere Referenzen: quadratischer Mittelwert der Biaswerte plus mittlere
  Referenzunsicherheit.
- Korrekturmodus: bei korrigiertem Ergebnis wird der Biasbetrag nicht erneut als
  systematische Abweichung addiert; die Unsicherheit der Bias-Schaetzung bleibt.

### Kombination

- Kombinierte Standardunsicherheit als Wurzel der Quadratsumme.
- Erweiterte Unsicherheit mit konfiguriertem `k`.
- Relative Unsicherheit aus absoluter Unsicherheit und Ergebniswert.
- Absolute Unsicherheit aus relativer Unsicherheit und Ergebniswert.

### Bereichs- und Grenzwertlogik

- Auswahl absolute/relative Darstellung nach Bereichsprofil.
- Warnung bei Konzentration ausserhalb Methoden-/Kennlinienbereich.
- Warnung bei Grenzwert innerhalb des erweiterten Unsicherheitsintervalls.

## Keine magischen Zahlen

Die folgenden Werte liegen im Profil, nicht hart im Algorithmus:

- Erweiterungsfaktor.
- Mindestanzahl fuer Praezisionsdaten.
- Rundungsstellen.
- d2-Faktoren.
- Bereichsrandwarnung.
- Toleranzen fuer Validierungssets.

