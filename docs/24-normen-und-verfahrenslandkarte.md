# Normen- & Verfahrenslandkarte

> Status: **Fachliche Referenz-Landkarte (Facharchitektur).** Keine
> Implementierung, keine Klassen, keine Datenbank. Dieses Dokument inventarisiert
> die Normen, Leitfäden, statistischen Verfahren und metrologischen Konzepte, auf
> denen die Zielplattform (`docs/23`) aufsetzt, und leitet daraus Module,
> Datenobjekte und Architektur-/Datenmodell-Anforderungen ab.

Bezug: [`docs/23-zielarchitektur-laborplattform.md`](./23-zielarchitektur-laborplattform.md)
(Domänen D1–D8, Metrology Kernel §6, Modul-Landkarte §8.15),
[`docs/19-gum-monte-carlo-technical-spec.md`](./19-gum-monte-carlo-technical-spec.md),
[`docs/11-roadmap-gum-modul.md`](./11-roadmap-gum-modul.md).

---

## 0. Lesehilfe

**Domänen** (aus `docs/23` §3): D1 Organisation · D2 Methoden/Verfahren ·
D3 Messung & Auswertung · D4 Metrolog. Ressourcen · D5 Qualitätslenkung ·
D6 Berichte & Konformität · D7 Governance · D8 Plattform/Integration.

**Modul-Kürzel** (aus `docs/23` §8.15, ergänzt um abgeleitete Module):

| Kürzel | Modul | Status (heute) |
| --- | --- | --- |
| M-KERNEL | Metrology Kernel & Vokabular | Teil vorhanden |
| M-UNC | Messung & Auswertung / Unsicherheit | **vorhanden** (Top-down, GUM/GUF, MC) |
| M-METH | Methoden & Verfahren + Methodenvalidierung | Pflicht, geplant |
| M-RES | Metrolog. Ressourcen (Prüfmittel, Kalibrierung) | Optional, geplant |
| M-CRM | Referenzmaterial-/CRM-Verwaltung | Optional, geplant |
| M-REP | Reporting-Rahmen + Renderer | Pflicht, geplant |
| M-CONF | Konformität & Entscheidungsregeln (Decision Rules) | Optional, geplant |
| M-RISK | Risikomanagement | Optional, geplant |
| M-SPC | Statistische Prozesslenkung (Regelkarten, Fähigkeit) | Optional, geplant |
| M-MSA | Measurement Systems Analysis | Optional, geplant |
| M-PT | Ringversuch / Eignungsprüfung | Optional, geplant |
| M-SAMP | Stichproben-/Annahmeprüfung | **abgeleitet/zukünftig** |
| M-GOV | Governance (Audit/Version/Records) | Pflicht (Querschnitt), geplant |
| M-ORG | Organisation & Stammdaten | Pflicht, geplant |

**Priorität:** **hoch** = Fundament/akkreditierungskritisch oder bereits aktiv ·
**mittel** = Kern eines optionalen Fachmoduls · **niedrig** = sektor-/fallspezifisch
oder spät.

> *Hinweis zu Norm-Ständen:* Versionen/Jahre werden in der Plattform als **Daten**
> geführt (versionierte Norm-/Verfahrensreferenz, `docs/23` §2). Diese Landkarte
> nennt bewusst keine Ausgabejahre, da Revisionen modul-lokal nachgeführt werden.

---

## 1. Normen-Katalog

### 1.1 Akkreditierung & Konformitätsbewertung

| Norm/Leitfaden | Zweck | Relevanz (akkr. Labore) | Domänen | Module | Datenobjekte (fachlich) | Prio |
| --- | --- | --- | --- | --- | --- | --- |
| **ISO/IEC 17025** | Allgemeine Anforderungen an Kompetenz von Prüf-/Kalibrierlaboren | **Leitnorm** der Akkreditierung; prägt Records, Reviews, Berichte, Rückführbarkeit, Unparteilichkeit | D1,D2,D6,D7 | M-GOV, M-ORG, M-METH, M-REP | Record/Version, AuditEnvelope, Befugnis/Kompetenz, Verfahren, Bericht, Entscheidungsregel | hoch |
| **ISO/IEC 17000** | Vokabular & Grundprinzipien der Konformitätsbewertung | Begriffsbasis für Konformitätsaussagen | D6,D7 | M-CONF, M-KERNEL | Konformitätsbegriffe, Aussage-Status | mittel |
| **ISO 15189** | Anforderungen an med. Laboratorien (Qualität & Kompetenz) | Pendant zu 17025 für klinische/med. Labore (Sektor) | D1,D2,D6 | M-ORG, M-METH (Sektorvariante) | Patienten-/Probenbezug, med. Records | niedrig |
| **ILAC-P10** | Politik zur metrologischen Rückführbarkeit von Messergebnissen | Pflicht-Rückführungskette für Akkreditierung | D4,D6 | M-RES, M-REP | TraceabilityLink, Kalibrierhierarchie, Normal/Referenz | hoch |
| **ILAC-G8** | Leitlinie zu Entscheidungsregeln & Konformitätsaussagen | Wie „bestanden/konform" unter Unsicherheit ausgesprochen wird (Guard Bands, Risiko) | D6 | M-CONF, M-RISK, M-REP | DecisionRule, Guard Band, Risiko (PFA/PFR), Konformitätsaussage | hoch |

### 1.2 Messunsicherheit (Vokabular, Bottom-up, Top-down)

| Norm/Leitfaden | Zweck | Relevanz (akkr. Labore) | Domänen | Module | Datenobjekte (fachlich) | Prio |
| --- | --- | --- | --- | --- | --- | --- |
| **JCGM 200 (VIM)** | Internationales Vokabular der Metrologie | Verbindliches Begriffsgerüst (Messgröße, Rückführbarkeit, Unsicherheit …) | alle | M-KERNEL | Begriffe/Definitionen, Messgröße, Einheit | hoch |
| **JCGM 100 (GUM)** | Ausdruck der Messunsicherheit (bottom-up, GUF) | Standardmethode der Unsicherheit | D3 | M-UNC | Messmodell, Eingangsgröße, Budget, ν_eff, k, U | hoch (**vorhanden**) |
| **JCGM 101 (Suppl. 1)** | Verteilungsfortpflanzung per Monte-Carlo | Exakt bei Nichtlinearität/Nicht-Normalität; GUF-Validierung | D3 | M-UNC | Verteilung, Seed, Lauf-/Konvergenzparameter, Überdeckungsintervall | hoch (**vorhanden**) |
| **ISO 11352** | Wasser: Unsicherheit aus Validierungs-/QC-Daten (top-down) | Praktischer Top-down-Ansatz | D3 | M-UNC | Präzision, Bias, Zusatzkomponenten, kombinierte u | hoch (**vorhanden**) |
| **Nordtest (NT TR 537/569)** | Handbuch Unsicherheit in Umweltlaboren (top-down) | Weit genutzter Top-down-Leitfaden | D3 | M-UNC | wie ISO 11352 | hoch (**vorhanden**) |
| **ISO 21748** | Nutzung von Wiederhol-/Vergleichpräzision & Richtigkeit für Unsicherheit | Brücke ISO 5725 → Unsicherheit | D2,D3 | M-UNC, M-METH | sr, sR, Bias als Unsicherheitsbeiträge | hoch |
| **EURACHEM/CITAC „Quantifying Uncertainty"** | Leitfaden Unsicherheit in der analytischen Chemie | De-facto-Standard für Analytiklabore | D3 | M-UNC | Unsicherheitsbudget, Beitragsquellen | hoch |
| **ISO 19036** | Mikrobiologie (Lebensmittel): Unsicherheit quantitativer Bestimmungen | Sektor-spezifische Unsicherheit (Zähl-/Log-Daten) | D3 | M-UNC (Sektorvariante) | Verteilungsmodell für Counts, Reproduzierbarkeits-SD | niedrig |

### 1.3 Genauigkeit, Präzision, Methodenvalidierung & Kalibrierfunktion

| Norm/Leitfaden | Zweck | Relevanz (akkr. Labore) | Domänen | Module | Datenobjekte (fachlich) | Prio |
| --- | --- | --- | --- | --- | --- | --- |
| **ISO 5725** (Teile 1–6) | Richtigkeit (Trueness) & Präzision von Messverfahren/-ergebnissen | Definiert Wiederhol-/Vergleichbedingungen, Ringstudien | D2,D3 | M-METH, M-UNC | Wiederholpräzision sr, Vergleichpräzision sR, Bias/Recovery | hoch |
| **EURACHEM „Method Validation"** | Eignung analytischer Methoden (Fitness for Purpose) | Validierungs-Kenngrößen für Akkreditierung | D2 | M-METH | Validierungsstudie: Bias, Präzision, Linearität, Robustheit, Messbereich | hoch |
| **ISO 11843** (Teile 1–…) | Nachweisvermögen (Capability of detection) | LOD/LOQ, kritischer/minimal nachweisbarer Wert | D2,D3 | M-METH | Critical value, LOD, LOQ, Nachweisfunktion | mittel |
| **ISO 8466** (Teil 1 linear, Teil 2 nichtlinear) | Wasser: Kalibrierung & Bewertung analytischer Verfahren | Kalibrierfunktion, Linearitäts-/Reststreuungsprüfung | D2 | M-METH | Kalibrierfunktion, Regression, Verfahrensstandardabw., Linearitätstest | mittel |
| **ISO 3534** (Teile 1–4) | Statistik — Vokabular & Symbole | Einheitliche Begriffe/Symbole quer über Statistik-Module | alle (stat.) | M-KERNEL | Statistik-Vokabular, Symbolik | mittel |

### 1.4 Prozesslenkung (SPC), Fähigkeit & Messsystemanalyse (MSA)

| Norm/Leitfaden | Zweck | Relevanz (akkr. Labore) | Domänen | Module | Datenobjekte (fachlich) | Prio |
| --- | --- | --- | --- | --- | --- | --- |
| **ISO 7870** (Teil 1 …) | Regelkarten — allgemeine Leitlinien & Typen | Fundament der internen QC/Regelkarten | D5 | M-SPC | Regelkarten-Definition, Grenzen, Regeln, OOC-Ereignis | mittel |
| **ISO 7873** | Regelkarten für Mittelwerte mit Warngrenzen | Shewhart-Mittelwertkarte mit Warn-/Eingriffsgrenzen | D5 | M-SPC | Mittelwertkarte, Warn-/Eingriffsgrenze | niedrig |
| **ISO 7871** | CUSUM-Karten (kumulative Summen) | Erkennung kleiner Drifts | D5 | M-SPC | CUSUM-Parameter, h/k, Resets | niedrig |
| **ISO 22514** (Teile …) | Statistik im Prozessmanagement — Fähigkeit & Leistung | Prozess-/Verfahrensfähigkeit (Cp, Cpk, Pp, Ppk) | D5 | M-SPC | Fähigkeitsindizes, Verteilungsmodell, Spezifikationsgrenzen | mittel |
| **AIAG MSA** | Measurement Systems Analysis (Gage R&R, Bias, Linearität, Stabilität) | Eignung des Messsystems (nicht des Produkts) | D5 | M-MSA | Gage-R&R-Studie, Varianzkomponenten (EV/AV/PV), %GRR, ndc | mittel |

### 1.5 Ringversuch / Eignungsprüfung (PT)

| Norm/Leitfaden | Zweck | Relevanz (akkr. Labore) | Domänen | Module | Datenobjekte (fachlich) | Prio |
| --- | --- | --- | --- | --- | --- | --- |
| **ISO 13528** | Statistische Verfahren für Eignungsprüfungen (Interlabor) | Externe Leistungsbewertung; Akkreditierungsnachweis | D5 | M-PT | Zugewiesener Wert + Unsicherheit, σ_pt, z/z′/ζ/En-Score, robuste Statistik | mittel |

### 1.6 Stichproben-/Annahmeprüfung

| Norm/Leitfaden | Zweck | Relevanz (akkr. Labore) | Domänen | Module | Datenobjekte (fachlich) | Prio |
| --- | --- | --- | --- | --- | --- | --- |
| **ISO 2859** (Attribute) | Annahmestichprobenprüfung nach qualitativen Merkmalen | Annahmeentscheidungen (AQL) bei attributiver Prüfung | D5,D6 | M-SAMP, M-CONF | Stichprobenplan (Attribut), AQL, OC-Kurve, Annahmezahl | niedrig |
| **ISO 3951** (Variable) | Annahmestichprobenprüfung nach quantitativen Merkmalen | Annahmeentscheidungen bei variabler Prüfung | D5,D6 | M-SAMP, M-CONF | Stichprobenplan (Variable), AQL, k-Faktor | niedrig |

### 1.7 Referenzmaterial

| Norm/Leitfaden | Zweck | Relevanz (akkr. Labore) | Domänen | Module | Datenobjekte (fachlich) | Prio |
| --- | --- | --- | --- | --- | --- | --- |
| **ISO 17034** | Anforderungen an Hersteller von Referenzmaterialien | Herkunft/Qualität (C)RM; untermauert Rückführbarkeit & Bias-Schätzung | D4 | M-CRM, M-RES | (C)RM: zertifizierter Wert + Unsicherheit, Charge, Homogenität, Stabilität, Verfall | mittel |

---

## 2. Benötigte Statistik-/Rechenverfahren (konsolidiert)

| Verfahren | Norm-/Leitfaden-Bezug | Modul | Status |
| --- | --- | --- | --- |
| RSS-Kombination (Top-down) | ISO 11352, Nordtest, ISO 21748 | M-UNC | **vorhanden** |
| Lineare Unsicherheitsfortpflanzung (GUF), Sensitivitäten, Welch-Satterthwaite, k(ν,p) | JCGM 100, EURACHEM | M-UNC | **vorhanden** |
| Monte-Carlo-Verteilungsfortpflanzung (RNG/Seed, adaptive Konvergenz, Überdeckungsintervall) | JCGM 101 | M-UNC | **vorhanden** |
| Regression/Kalibrierfunktion (linear, gewichtet, nichtlinear), Linearitäts-/Reststreuungstests | ISO 8466, ISO 11843 | M-METH | geplant |
| Nachweisgrenzen LOD/LOQ, kritischer Wert | ISO 11843, EURACHEM | M-METH | geplant |
| Präzision/Richtigkeit (sr, sR, Bias, Recovery), Varianzanalyse für Ringstudien | ISO 5725, ISO 21748 | M-METH, M-UNC | teilweise |
| Robuste Statistik (Algorithmus A, MAD, Qn/Sn), zugewiesener Wert | ISO 13528 | M-PT | geplant |
| Leistungs-Scores z / z′ / ζ / En | ISO 13528 | M-PT | geplant |
| Regelkarten (Shewhart, CUSUM, EWMA), Lauf-/Alarmregeln (Nelson/Western Electric) | ISO 7870/7873/7871 | M-SPC | geplant |
| Prozess-/Verfahrensfähigkeit (Cp, Cpk, Pp, Ppk), Normalitäts-/Verteilungsprüfung | ISO 22514 | M-SPC | geplant |
| Gage R&R (Mittelwert-Spannweite & ANOVA), Bias/Linearität/Stabilität, %GRR, ndc | AIAG MSA | M-MSA | geplant |
| Annahmestichproben (OC-Kurven, AQL, Annahmezahlen, k-Faktor) | ISO 2859, ISO 3951 | M-SAMP | zukünftig |
| Entscheidungsregeln / Konformität (Guard Bands, Fehlannahme/-rückweisung PFA/PFR) | ILAC-G8, ISO/IEC 17000 | M-CONF, M-RISK | geplant |

**Querschnitt (Engine-Vertrag):** Alle Verfahren laufen hinter **versionierten,
reproduzierbaren Berechnungs-Verträgen** (Trace + ggf. Seed) und sind als
Rechenkerne austauschbar (`docs/23` §8.10).

---

## 3. Anforderungen an Architektur & Datenmodell (abgeleitet)

1. **Metrology Kernel als Pflichtfundament** (`docs/23` §6): „Wert ± U" mit
   Einheit, Verteilung, Freiheitsgraden und Provenienz ist das gemeinsame Atom —
   genutzt von Messung, Kalibrierung, (C)RM-Zertifikat, PT-Zielwert, MSA. Folgt
   aus JCGM 100/101/200, ISO 17034, ISO 13528.
2. **Versionierte Norm-/Verfahrensreferenz**: jedes Ergebnis bindet Verfahren +
   Version + Norm(stand). Folgt aus ISO 17025, ISO 5725, EURACHEM.
3. **Rückführbarkeit als first-class** (`TraceabilityLink`): geschlossene Kette
   Messung → Prüfmittel/Kalibrierung → Normal/(C)RM. Folgt aus ILAC-P10, ISO 17034.
4. **Entscheidungsregel-Objekt** mit Guard Band & Risiko, getrennt vom Messwert.
   Folgt aus ILAC-G8, ISO/IEC 17000.
5. **Austauschbare, vertraglich gekapselte Statistik-Kerne** (Regression, robuste
   Statistik, Regelkarten, Fähigkeit, Gage R&R, PT-Scores). Folgt aus dem breiten
   Methodenspektrum (§2) → `docs/23` §8.10.
6. **Unveränderliche, versionierte Records & Audit-Trail** für Berichte,
   Validierungen, Kalibrierungen, PT-Ergebnisse. Folgt aus ISO 17025 (§7) →
   `docs/23` §10.
7. **Statistik-Vokabular vereinheitlicht** (Begriffe/Symbole) als Kernel-Bestandteil.
   Folgt aus ISO 3534, JCGM 200.
8. **Sektor-Varianten als Module/Profile**, nicht als Kern-Sonderfälle (z. B.
   ISO 19036 Mikrobiologie, ISO 15189 Medizin). Folgt aus `docs/23` §8 (Module).
9. **Verteilungs-/Stichprobenmodelle** wiederverwendbar zwischen MC (JCGM 101),
   SPC-Fähigkeit (ISO 22514) und Annahmeprüfung (ISO 2859/3951).

---

## 4. Traceability-Matrizen

### 4.1 Modul → Normen

| Modul | Normen/Leitfäden |
| --- | --- |
| **M-KERNEL** | JCGM 200 (VIM), ISO 3534 |
| **M-UNC** | JCGM 100, JCGM 101, ISO 11352, Nordtest, ISO 21748, EURACHEM (Uncertainty), ISO 19036 |
| **M-METH** | ISO 5725, EURACHEM (Method Validation), ISO 11843, ISO 8466, ISO 21748 |
| **M-RES** | ILAC-P10, ISO 17034 |
| **M-CRM** | ISO 17034 |
| **M-REP** | ISO/IEC 17025, ILAC-P10, ILAC-G8 |
| **M-CONF** | ILAC-G8, ISO/IEC 17000, ISO 2859, ISO 3951 |
| **M-RISK** | ILAC-G8 |
| **M-SPC** | ISO 7870, ISO 7873, ISO 7871, ISO 22514 |
| **M-MSA** | AIAG MSA |
| **M-PT** | ISO 13528 |
| **M-SAMP** | ISO 2859, ISO 3951 |
| **M-GOV** | ISO/IEC 17025 |
| **M-ORG** | ISO/IEC 17025, ISO 15189 |

### 4.2 Norm → Modul(e)

| Norm/Leitfaden | Modul(e) | Prio |
| --- | --- | --- |
| ISO/IEC 17025 | M-GOV, M-ORG, M-METH, M-REP | hoch |
| JCGM 200 (VIM) | M-KERNEL | hoch |
| JCGM 100 | M-UNC | hoch |
| JCGM 101 | M-UNC | hoch |
| ISO 11352 / Nordtest | M-UNC | hoch |
| ISO 21748 | M-UNC, M-METH | hoch |
| EURACHEM/CITAC | M-UNC, M-METH | hoch |
| ILAC-P10 | M-RES, M-REP | hoch |
| ILAC-G8 | M-CONF, M-RISK, M-REP | hoch |
| ISO 5725 | M-METH, M-UNC | hoch |
| ISO 11843 | M-METH | mittel |
| ISO 8466 | M-METH | mittel |
| ISO 3534 | M-KERNEL | mittel |
| ISO/IEC 17000 | M-CONF | mittel |
| ISO 17034 | M-CRM, M-RES | mittel |
| ISO 13528 | M-PT | mittel |
| ISO 22514 | M-SPC | mittel |
| ISO 7870 | M-SPC | mittel |
| AIAG MSA | M-MSA | mittel |
| ISO 7873 | M-SPC | niedrig |
| ISO 7871 | M-SPC | niedrig |
| ISO 2859 | M-SAMP, M-CONF | niedrig |
| ISO 3951 | M-SAMP, M-CONF | niedrig |
| ISO 15189 | M-ORG, M-METH | niedrig |
| ISO 19036 | M-UNC | niedrig |

### 4.3 Entwicklungsreihenfolge (Norm-getrieben, an `docs/23` §11-Wellen angelehnt)

| Stufe | Schwerpunkt | Leitende Normen | Module |
| --- | --- | --- | --- |
| **0 (vorhanden)** | Unsicherheit Top-down + GUM/GUF + MC | JCGM 100/101, ISO 11352, Nordtest, ISO 21748 | M-UNC |
| **1** | Governance-/Vokabular-Fundament | ISO/IEC 17025, JCGM 200, ISO 3534 | M-GOV, M-KERNEL, M-ORG |
| **2** | Methoden & Validierung, Kalibrierfunktion, LOD/LOQ | ISO 5725, EURACHEM, ISO 11843, ISO 8466 | M-METH |
| **3** | Rückführbarkeit: Prüfmittel/Kalibrierung, (C)RM | ILAC-P10, ISO 17034 | M-RES, M-CRM |
| **4** | Berichte & Konformität, Entscheidungsregeln | ISO/IEC 17025, ILAC-G8, ISO/IEC 17000 | M-REP, M-CONF, M-RISK |
| **5** | Prozesslenkung & Messsystemanalyse | ISO 7870/7873/7871, ISO 22514, AIAG MSA | M-SPC, M-MSA |
| **6** | Eignungsprüfung / Ringversuch | ISO 13528 | M-PT |
| **7** | Annahmestichproben & Sektorvarianten | ISO 2859/3951, ISO 15189, ISO 19036 | M-SAMP, Sektorprofile |

---

## 5. Hinweise & Nicht-Ziele

- **Keine** Implementierung, Klassen oder Datenbankschemata — nur fachliche
  Landkarte.
- Norm**stände/Jahre** sind bewusst nicht fixiert; sie werden modul-lokal als
  versionierte Daten geführt (`docs/23` §2/§8.12).
- Diese Landkarte ist die fachliche Grundlage; **je Modul** entsteht später eine
  eigene Spezifikation (Aggregat-Detail, Verträge, Validierungssets) analog
  `docs/19` — jeweils erst Spezifikation, dann Implementierung.
- Sektor-/Spezialnormen (z. B. ISO 15189, ISO 19036) werden als **Profile/Module**
  ergänzt, ohne den Kern zu verändern (Anti-Kern-Erosion, `docs/23` §8.6).
