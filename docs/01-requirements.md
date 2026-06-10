# Requirements: Messunsicherheit nach ISO 11352:2025

## Zielbild

Die Anwendung berechnet Messunsicherheit und, bei angewandter Bias-Korrektur,
Restunsicherheit fuer chemische und physikalisch-chemische Messverfahren. Sie
arbeitet lokal, portabel und auditierbar: jede Berechnung ist mit Formel-ID,
Quelle, Eingabewerten, Zwischenergebnissen, Rundung, Einheit und Warnungen
nachvollziehbar.

## Normative Ausgangslage

Oeffentlich pruefbare Kataloginformationen zeigen:

- `ISO 11352:2025-09` ist als aktuelle Ausgabe veroeffentlicht und ersetzt
  `ISO 11352:2012-07`.
- `DIN ISO 11352:2024-09` war der deutsche Entwurf zur Revision.
- `DIN ISO 11352:2013-03` war die deutsche Ausgabe zur ISO-2012-Fassung.

Projektentscheidung: Das Standard-Regelprofil der App ist
`iso-11352-2025`. Da DIN-/ISO-Normen urheberrechtlich geschuetzt sind, werden
keine Normtexte kopiert. Exakte Kapitel-/Abschnittsverweise und kundeninterne
Formelbeschreibungen werden als konfigurierbare Daten gepflegt.

## Annahmen

- Die neueste anzuwendende fachliche Basis ist `ISO 11352:2025-09`.
- Die Software implementiert einen Top-down-Ansatz aus Validierungs- und
  Qualitaetskontrolldaten und bleibt kompatibel mit Nordtest TR 537.
- Die AQS-BW/Koch-Umsetzung wird als Bedien- und Datenmodellmuster beruecksichtigt:
  getrennte Praezisions- und Richtigkeits-/Bias-Anteile, Zusammenfassung, Bericht
  und Validierungsmodus.
- Lizenzierte DIN-/AQS-BW-/Koch-Beispieldatensaetze werden nicht mitgeliefert,
  sondern koennen als Validierungssets importiert werden.
- `k = 2`, Mindestanzahlen, Rundungsregeln, d2-Faktoren und Umschaltregeln fuer
  absolute/relative Unsicherheit sind konfigurierbare Profilwerte.

## Stakeholder

- Laborleitung: belastbare Freigabe und Auditfaehigkeit.
- AQS-/QM-Verantwortliche: Validierung gegen Referenzbeispiele und Nachweise.
- Fachanalytiker: einfache Dateneingabe, Warnungen, Rechenweg.
- Auditoren: transparente Berichte und reproduzierbare Versionierung.
- Entwickler: erweiterbare Formel- und Normprofile.

## Funktionale Anforderungen

### Projektverwaltung

- Projekte lokal anlegen, oeffnen, speichern und als JSON exportieren.
- Projektmetadaten erfassen: Labor, Bearbeiter, Methode, Parameter, Matrix,
  Einheit, Konzentrationsbereich, Normprofil, Versionsstand.
- Veraenderungen am Berechnungsprofil im Bericht ausweisen.

### Methoden- und Bereichsmodell

- Konzentrationsbereiche mit unterer/oberer Grenze pflegen.
- Bereiche fuer konstante absolute und konstante relative Unsicherheit abbilden.
- Optionalen Umschaltpunkt zwischen absoluter und relativer Angabe erfassen.
- Funktions-/Kennlinienbereiche erfassen und Ergebnisse ausserhalb warnen.
- Grenzwert erfassen und Naehe zum Grenzwert bewerten.

### Datenerfassung

- Manuelle Eingabe von QC-/Validierungsdaten.
- CSV-Import fuer Praezisionsdaten, Bias-/Referenzdaten und Validierungssets.
- Excel-kompatibler CSV-Export; spaetere native XLSX-Erweiterung ueber
  Infrastruktur-Port moeglich.
- Plausibilitaetspruefung auf fehlende Einheiten, negative Unsicherheiten,
  zu geringe Datenanzahl, Bereichsverletzungen und inkonsistente Einheiten.

### Berechnung

- Praezisionskomponente berechnen aus:
  - Standardabweichung wiederholter QC-/Routinewerte,
  - relativer Standardabweichung,
  - gepoolter Standardabweichung ueber Gruppen,
  - optional mittlerer Spannweite mit d2-Faktor.
- Bias-/Richtigkeitskomponente berechnen aus:
  - Einzelreferenz,
  - mehreren Referenzmaterialien,
  - Wiederfindungs-/Recovery-Daten,
  - externer Qualitaetskontrolle, sofern als Eingabedaten vorhanden.
- Kombinierte Standardunsicherheit als Wurzel der Quadratsumme kompatibler
  Standardunsicherheitsanteile berechnen.
- Erweiterte Unsicherheit mit konfigurierbarem Erweiterungsfaktor berechnen.
- Restunsicherheit berechnen, wenn eine Bias-Korrektur angewandt wird:
  Bias-Betrag wird aus dem Ergebnis korrigiert; Unsicherheit der Korrektur bleibt
  Bestandteil der Restunsicherheit.
- Absolute und relative Unsicherheit berechnen und die verwendete Darstellung
  anhand des Methodenbereichs begruenden.

### Erklaerbarkeit

Jeder Rechenschritt erzeugt einen Trace-Eintrag mit:

- Formel-ID und Formelname.
- Mathematische Darstellung aus der konfigurierten Formelbibliothek.
- Quelle/Normprofil/Abschnittsreferenz als konfigurierbarer Text.
- Eingabewerte mit Einheit.
- Zwischenergebnisse.
- Rundungsregel.
- Warnungen und Gueltigkeitsbedingungen.

### Bericht

- Auditierbarer Bericht mit Titelseite, Projektdaten, Normprofil, Datenbasis,
  Ergebnissen, Rechenweg, Warnungen, Validierungsstatus und Exportzeitpunkt.
- Export als JSON und CSV.
- PDF-Export als lokaler Bericht ohne Cloud-Abhaengigkeit.

### Validierungsmodus

- Import von Validierungssets aus JSON.
- Erwartete Ergebnisse und Toleranzen je Kennwert.
- Vergleich: bestanden/nicht bestanden/ungueltig.
- Testbericht mit Eingabedaten, Softwareversion, Profilversion und Abweichungen.

## Nicht-funktionale Anforderungen

- .NET 8, Windows x64, self-contained Single-File-Deployment.
- Keine Installation, keine Adminrechte.
- Berechnungskern ohne UI-Abhaengigkeiten.
- Lokale Speicherung als JSON-Datei und optional als SQLite-Dokument-Store.
- Deterministische Rundung und Culture-invariante Serialisierung.
- Keine Telemetrie, keine externen Dienste.
- Reproduzierbare Ergebnisse bei gleichem Projekt, Profil und Programmstand.

## Abgrenzung

- Keine Rechtsberatung zur Grenzwertbewertung.
- Keine automatische Beschaffung oder Wiedergabe lizenzpflichtiger Normtexte.
- Keine Probenahmeunsicherheit, sofern nicht als zusaetzlicher Unsicherheitsanteil
  eingegeben.
- Keine qualitative Analytik.
