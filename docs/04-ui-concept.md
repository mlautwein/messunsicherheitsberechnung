# UI-Konzept

## Leitidee

Die Oberflaeche ist ein ruhiges Laborwerkzeug: projektorientiert, tabellarisch,
pruefbar. Sie zeigt keine Marketing- oder Lernseite, sondern startet direkt in
der Arbeitsumgebung.

## Hauptnavigation

- `Projekte`: Oeffnen, Speichern, Kopieren, Exportieren.
- `Methode`: Parameter, Matrix, Einheit, Normprofil, Bereiche.
- `Daten`: Praezision, Bias/Richtigkeit, Zusatzkomponenten.
- `Ergebnis`: Uebersicht, absolute/relative Angabe, Warnungen.
- `Rechenweg`: Formeltrace mit Eingaben und Zwischenergebnissen.
- `Validierung`: Validierungssets ausfuehren, Bericht erzeugen.

## Hauptscreen

Links befindet sich eine kompakte Projekt-/Methodenspalte. Rechts befindet sich
ein Tabbereich mit Dateneingabe und Ergebnis. Am unteren Rand zeigt eine feste
Warnleiste Plausibilitaetsmeldungen.

## Ergebnisuebersicht

- Ergebniswert und optional korrigierter Wert.
- Praezisionskomponente.
- Bias-/Richtigkeitskomponente.
- Kombinierte Standardunsicherheit.
- Erweiterte Unsicherheit.
- Restunsicherheit bei Korrektur.
- Ausgewaehlte Darstellung: absolut oder relativ.
- Grenzwertstatus.

## Rechenweg

Jeder Schritt ist als aufklappbare Zeile sichtbar:

- Formelname und ID.
- Quellenreferenz.
- Eingaben.
- Rechnung/Zwischenergebnis.
- Ausgabe.
- Rundung und Einheit.
- Warnungen.

## Datenimport

CSV-Importe verwenden Mapping-Dialoge:

- Spalte fuer Wert.
- Spalte fuer Gruppe/Referenz.
- Spalte fuer Einheit.
- Spalte fuer Referenzwert und Referenzunsicherheit.

## Export

- PDF-Bericht.
- JSON-Projekt und JSON-Berechnungsbericht.
- Excel-kompatible CSV.

## Barrierearme Bedienung

- Tastaturbedienbare Tabs und Tabellen.
- Klare Fehlertexte neben betroffenen Feldern.
- Keine versteckten Berechnungsschritte.
- Invariante Berechnung, lokalisierte Anzeige.

