# Vollstaendige Teststrategie

## Ziel

Die Teststrategie stellt sicher, dass Messunsicherheit und Restunsicherheit
deterministisch, auditierbar und ohne stille fachliche Annahmen berechnet
werden. Lizenzierte DIN-/AQS-BW-/Koch-Beispiele werden nicht im Repository
abgelegt, sondern als private Validierungs-Testfall-Dateien importiert.

## Testarten

### Unit Tests fuer jede Formel

Jede Formelstrategie wird isoliert getestet:

- Stichprobenstandardabweichung.
- Gepoolte Standardabweichung.
- Spannweitenformel mit d2-Faktor.
- Bias aus Einzelreferenz.
- Bias aus mehreren Referenzen.
- Kombinierte Standardunsicherheit.
- Restunsicherheit nach Bias-Korrektur.
- Erweiterte Unsicherheit mit k.
- Relative Unsicherheit.

Akzeptanz:

- Jede Formel liefert einen Audit-Trail.
- Jede Formel setzt eine stabile Formel-ID.
- Jeder Audit-Trail enthaelt Quellenhinweis, Ausgabe und Einheit.

### Grenzwerttests

Geprueft werden:

- Ergebnis ausserhalb Kennlinien-/Funktionsbereich.
- Ergebnis nahe am Rand eines Konzentrationsbereichs.
- Grenzwert innerhalb des erweiterten Unsicherheitsintervalls.
- Automatische Umschaltung absolute/relative Darstellung.

Akzeptanz:

- Bereichsverletzungen erzeugen Warnungen oder Fehler.
- Grenzwertnahe Ergebnisse werden nicht still als eindeutig bewertet.

### Fehlende Eingaben

Geprueft werden:

- Keine Praezisionswerte.
- Keine Bias-/Referenzdaten.
- Ergebniswert 0 bei relativer Unsicherheit.
- Fehlende d2-Faktoren fuer Spannweiten.

Akzeptanz:

- Keine unbegruendete Berechnung ohne Warnung.
- Fehlerhafte Teilkomponenten werden im Ergebnis als Warnung dokumentiert.

### Einheitenfehler

Geprueft werden:

- Praezisionsdaten in abweichender Einheit.
- Biasdaten oder Referenzdaten in abweichender Einheit.
- Zusatzkomponenten in abweichender Einheit.

Akzeptanz:

- Es findet keine stille Einheitenumrechnung statt.
- Abweichende Einheiten erzeugen Warnungen.
- Der Bericht enthaelt diese Warnungen.

### Rundungstests

Geprueft werden:

- Profilkonfigurierte Stellen fuer Standardunsicherheiten.
- Profilkonfigurierte Stellen fuer relative Prozentwerte.
- Projektspezifische Ergebnisstellen.
- Midpoint-Rounding-Regel.

Akzeptanz:

- Rohwerte im Audit-Trail bleiben nachvollziehbar.
- Berichtete Ergebniswerte folgen der Profilregel.

### Importtests

Geprueft werden:

- JSON-Projektimport.
- JSON-Validierungssuite.
- CSV-Praezisionsimport.
- CSV-Referenz-/Biasimport.

Akzeptanz:

- Importierte Daten fuehren zur gleichen Berechnung wie manuelle Eingabe.
- Fehlerhafte oder leere Dateien werden nicht still akzeptiert.

### Exporttests

Geprueft werden:

- JSON-Bericht.
- CSV-Bericht.
- PDF-Bericht-Smoke-Test.
- Validierungsbericht als JSON und Markdown.

Akzeptanz:

- Jede Warnung aus der Berechnung erscheint im Bericht.
- Rechenweg und Formel-IDs erscheinen in auditierbaren Exporten.

### Regressionstests

Geprueft werden:

- Frei erfundene Dummy-Referenzdatensaetze im Repository.
- Private lizenzierte Referenzbeispiele ueber JSON-Testfall-Dateien.

Akzeptanz:

- Soll-Ist-Abweichungen muessen innerhalb der Toleranz liegen.
- Zwischen- und Endergebnisse werden getrennt verglichen.
- Quellenhinweise der Referenzdatensaetze bleiben im Validierungsbericht erhalten.

## Globale Akzeptanzkriterien

1. Keine Berechnung ohne dokumentierten Rechenweg.
2. Keine Formel ohne Formel-ID und Quellenhinweis.
3. Keine stillschweigende Einheitenumrechnung.
4. Jede Warnung muss im Bericht erscheinen.

## CI-Empfehlung

Auf einer Maschine mit .NET 8 SDK:

```powershell
dotnet restore .\Messunsicherheit.sln
dotnet test .\Messunsicherheit.sln
dotnet publish .\src\Messunsicherheit.Desktop\Messunsicherheit.Desktop.csproj /p:PublishProfile=win-x64-portable
```

