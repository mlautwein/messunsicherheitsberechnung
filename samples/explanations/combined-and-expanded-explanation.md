# Explain Calculation

Profil: `iso-11352-2025`

## combinedStandardUncertainty

Formel-ID: `combination.combined-standard-uncertainty`

Formel: `u_c = sqrt(u_precision^2 + u_bias^2 + sum(u_additional^2))`

Variablen:

| Variable | Bedeutung | Rolle |
| --- | --- | --- |
| u_precision | Standardunsicherheit aus der Praezisionskomponente. | Ergebniseinheit |
| u_bias | Standardunsicherheit aus Bias- bzw. Richtigkeitsdaten. | Ergebniseinheit |
| u_additional | Weitere optionale Standardunsicherheitsanteile. | Ergebniseinheit |
| u_c | Kombinierte Standardunsicherheit. | Ergebniseinheit |

Eingesetzte Werte:

| Name | Wert |
| --- | --- |
| u_precision | 0.163299316186 mg/L |
| u_bias | 0.214087209644 mg/L |
| u_additional |  |

Zwischenergebnisse:

| Name | Wert |
| --- | --- |
| Keine | Keine |

Endergebnis: `0.269258240357 mg/L`

Einheit: `mg/L`

Rundung: Profil: standardUncertaintyDigits

Quelle/Referenz: GUM-kompatible Kombination; ISO 11352:2025 Top-down-Auswertung.

Plausibilitaetswarnungen:
- Keine

## expandedUncertainty

Formel-ID: `combination.expanded-uncertainty`

Formel: `U = k * u_c`

Variablen:

| Variable | Bedeutung | Rolle |
| --- | --- | --- |
| k | Erweiterungsfaktor aus dem Berechnungsprofil. | dimensionslos |
| u_c | Kombinierte Standardunsicherheit, die erweitert wird. | Ergebniseinheit |
| U | Erweiterte Unsicherheit. | Ergebniseinheit |

Eingesetzte Werte:

| Name | Wert |
| --- | --- |
| k | 2 |
| u_c | 0.269258240357 mg/L |

Zwischenergebnisse:

| Name | Wert |
| --- | --- |
| Keine | Keine |

Endergebnis: `0.538516480713 mg/L`

Einheit: `mg/L`

Rundung: Profil: standardUncertaintyDigits

Quelle/Referenz: GUM-kompatible Berichtsform; k im Profil konfiguriert.

Plausibilitaetswarnungen:
- Keine

