# Product Scope — Messunsicherheitsberechnung

Dieses Repository ist das oeffentliche Open-Source-Projekt fuer
Messunsicherheitsberechnung.

## Zweck

`messunsicherheitsberechnung` ist ein fokussiertes Werkzeug fuer die fachliche
Bestimmung, Darstellung und Dokumentation von Messunsicherheit. Der Scope bleibt
bewusst eng: Das Projekt soll den Messunsicherheitskern stark, nachvollziehbar
und referenzvalidierbar machen, ohne zu einer allgemeinen Laborplattform zu
werden.

## Dauerhaft im Scope

- Top-down-Messunsicherheit nach ISO 11352 / Nordtest
- GUM/GUF fuer Messunsicherheitsfortpflanzung
- Monte Carlo fuer Messunsicherheitsfortpflanzung
- Unsicherheitsbudgets
- u(c)-Kurven
- Praezision und Bias, soweit unmittelbar fuer Messunsicherheit erforderlich
- Referenzvalidierung fuer Messunsicherheitsberechnung
- Bericht und Export fuer Messunsicherheit
- Decision Rules und Guard Bands, soweit unmittelbar auf Messunsicherheit bezogen
- kleiner Metrology Kernel fuer Messgroesse, Einheit, Messwert, Unsicherheit,
  Budget, Verteilung, Referenzwert und Provenienz

## Nicht im Scope

Dieses Repository ist kein vollstaendiges Laborstatistikprogramm und keine
Laborplattform. Nicht als Vollmodule vorgesehen sind:

- vollstaendige Methodenvalidierung
- vollstaendige SPC-/Regelkarten-Suite
- vollstaendige MSA
- vollstaendige Ringversuchsauswertung
- vollstaendige Laborstatistik
- LIMS
- Benutzerverwaltung
- Rollen- und Rechteverwaltung
- Auftrags- und Probenverwaltung
- Geraeteverwaltung als Asset-Management
- Methodenverwaltung als Laborplattformfunktion
- QMS- und Auditmanagement
- Dokumentenmanagement
- Freigabe- und Laborworkflows
- Laborabrechnung, Terminplanung oder Inventarverwaltung

## Abgrenzung zur privaten Laborplattform

Breitere Plattformmodule gehoeren in das private Repository
`mlautwein/laborplattform`. Dazu zaehlen insbesondere Methodenvalidierung als
vollstaendige Plattformfunktion, QC/SPC, MSA, Ringversuche, Geraete- und
Pruefmittelverwaltung, QMS, Workflows, Benutzer/Rollen/Rechte und spaetere
LIMS-nahe Funktionen.

Proprietaere Plattformfunktionen werden nicht in dieses oeffentliche
Messunsicherheits-Repository zurueckgefuehrt. Umgekehrt kann der reine
Messunsicherheitskern als fachlicher Ursprung oder Referenzkern fuer die private
Plattform dienen, wenn Aenderungen bewusst geprueft und sauber getrennt werden.

## Leitregel

Wenn eine Funktion unmittelbar notwendig ist, um Messunsicherheit zu berechnen,
zu validieren, zu erklaeren oder fuer eine direkte Konformitaetsentscheidung zu
verwenden, kann sie in dieses Repository gehoeren. Wenn sie Laborbetrieb,
Organisation, Workflows, QMS, Personal, Geraete-Assets oder breitere
Laborstatistik betrifft, gehoert sie in die private Laborplattform.
