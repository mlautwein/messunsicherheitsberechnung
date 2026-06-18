# Statistische Gesamtstrategie

> Status: **Fach- & Produktstrategie.** Keine Implementierung, keine Algorithmen,
> keine Technologie. Beschreibt, wie die Plattform schrittweise zu einem
> **vollständigen Statistiksystem für akkreditierte Prüf- und Kalibrierlabore**
> wird, und ordnet jedes Verfahren in Module, Normen und Entwicklungsphasen ein.

Bezug: [`docs/24-normen-und-verfahrenslandkarte.md`](./24-normen-und-verfahrenslandkarte.md)
(Normen, Modul-Kürzel), [`docs/25-funktionsumfang-und-modulmasterplan.md`](./25-funktionsumfang-und-modulmasterplan.md)
(Module), [`docs/23-zielarchitektur-laborplattform.md`](./23-zielarchitektur-laborplattform.md)
(§8.10 austauschbare Rechenkerne).

---

## 0. Strategische Leitlinien

1. **Jeder Statistik-Kern hinter einem versionierten, reproduzierbaren
   Berechnungs-Vertrag** (Trace + ggf. Seed) — austauschbar und koexistent
   (`docs/23` §8.10).
2. **Gemeinsame Bausteine im Kern** (deskriptiv, robust, Verteilungs­analyse,
   Regression) — einmal als wiederverwendbare Statistik-Grundlage, von allen
   Fachmodulen genutzt, **keine Duplikate**.
3. **Validierung gegen öffentliche Referenzfälle** (JCGM-/ISO-Rechenbeispiele) je
   Verfahren — der Korrektheitsnachweis (`docs/24`).
4. **Determinismus & kultur-invariante Serialisierung** (Bestandsprinzip).
5. **Keine stille Methodenwahl** — das angewandte Verfahren ist immer explizit
   und im Ergebnis/Trace dokumentiert.

**Spalten in den Verfahrenstabellen:** *Zweck · Normbezug · Benötigte Daten ·
Module · Priorität · Phase* (Phase = Stufe der Statistik-Engine-Roadmap, §10).

---

## 1. Bereits vorhanden (aktiv)

| Verfahren | Zweck | Normbezug | Benötigte Daten | Module | Prio | Phase |
| --- | --- | --- | --- | --- | --- | --- |
| **Top-down** | Unsicherheit aus Validierungs-/QC-Daten | ISO 11352, Nordtest, ISO 21748 | Präzision, Bias, Zusatzkomponenten | M-UNC | hoch | 1 (✔) |
| **GUM** | Bottom-up-Unsicherheitsrahmen | JCGM 100 | Messmodell, Eingangsgrößen | M-UNC | hoch | 1 (✔) |
| **GUF** | lineare Unsicherheitsfortpflanzung (Sensitivitäten, Welch-Satterthwaite) | JCGM 100 | Eingangs-u, ci, νi, Korrelationen | M-UNC | hoch | 1 (✔) |
| **Monte Carlo** | Verteilungsfortpflanzung | JCGM 101 | Verteilungen, Seed, Laufparameter | M-UNC | hoch | 1 (✔) |
| **Hybrid** | Top-down-Anteile als Eingangsgrößen im GUM-Budget | JCGM 100 + ISO 21748 | gemischte (empirische + modellierte) Beiträge | M-UNC | hoch | 1 (✔) |

---

## 2. Grundlagen (wiederverwendbare Statistik-Bausteine)

| Verfahren | Zweck | Normbezug | Benötigte Daten | Module | Prio | Phase |
| --- | --- | --- | --- | --- | --- | --- |
| **Deskriptive Statistik** | Lage/Streuung/Quantile als Basis | ISO 3534 | Rohwerte/Stichprobe | M-KERNEL (shared) | hoch | 1 |
| **Robuste Statistik** | ausreißerresistente Schätzer (z. B. Median/MAD/Algorithmus A) | ISO 13528, ISO 5725-5 | Stichprobe | M-KERNEL (shared) | hoch | 1–2 |
| **Ausreißerverfahren** | Erkennung auffälliger Werte (Grubbs/Dixon/Cochran/Hampel) | ISO 5725-2, ISO 16269-4 | Wiederholungen/Gruppen | M-METH, M-PT | mittel | 2 |
| **Verteilungsanalysen** | Normalitäts-/Anpassungsprüfung, Verteilungswahl | ISO 5479, ISO 3534 | Stichprobe | M-KERNEL (shared) | mittel | 2 |
| **Regression** | Kalibrierfunktion (linear/gewichtet/nichtlinear) | ISO 8466, ISO 11843 | Kalibrierpunkte (x, y, Wichtung) | M-METH | hoch | 2 |

---

## 3. Messunsicherheit (Konsolidierung & Ausbau)

| Verfahren | Zweck | Normbezug | Benötigte Daten | Module | Prio | Phase |
| --- | --- | --- | --- | --- | --- | --- |
| **ISO 21748** | sr/sR + Bias als Unsicherheitsbeiträge nutzen | ISO 21748, ISO 5725 | Wiederhol-/Vergleichpräzision, Bias | M-UNC, M-METH | hoch | 1–2 |
| **ISO 5725** | Wiederhol-/Vergleichpräzision, Richtigkeit (Ringstudien) | ISO 5725 | Wiederholungen, kollaborative Daten | M-METH | hoch | 2 |
| **Nordtest** | Top-down für Umweltlabore | Nordtest TR 537/569 | QC-/Validierungsdaten | M-UNC | hoch | 1 (✔) |
| **GUM** | Bottom-up-Rahmen | JCGM 100 | Messmodell | M-UNC | hoch | 1 (✔) |
| **Monte Carlo** | Verteilungsfortpflanzung | JCGM 101 | Verteilungen, Seed | M-UNC | hoch | 1 (✔) |

---

## 4. Methodenvalidierung

| Verfahren | Zweck | Normbezug | Benötigte Daten | Module | Prio | Phase |
| --- | --- | --- | --- | --- | --- | --- |
| **Präzision** | Wiederhol-/Zwischen-/Vergleichpräzision | ISO 5725, EURACHEM | Replikate/Serien unter Bedingungen | M-METH | hoch | 2 |
| **Richtigkeit (Trueness)** | systematische Nähe zum Referenzwert | ISO 5725, EURACHEM | Referenz-/CRM-Vergleich | M-METH | hoch | 2 |
| **Bias** | systematische Abweichung | ISO 5725, ISO 21748 | Referenzwert + Messwert | M-METH | hoch | 2 |
| **Recovery (Wiederfindung)** | Wiederfindungsrate (z. B. Aufstockung) | EURACHEM | gespikte/aufgestockte Proben | M-METH | mittel | 2 |
| **Linearität** | linearer Zusammenhang im Bereich | ISO 8466, ISO 11843 | Kalibrier-/Bereichsserie | M-METH | mittel | 2 |
| **Robustheit** | Einfluss kleiner Verfahrensvariationen | EURACHEM (Youden) | geplantes Experiment | M-METH | mittel | 2 |
| **LOD** | Nachweisgrenze | ISO 11843, EURACHEM | Blind-/Niedrigwert-Replikate, Kalibrierung | M-METH | mittel | 2 |
| **LOQ** | Bestimmungsgrenze | ISO 11843, EURACHEM | wie LOD + Präzisionskriterium | M-METH | mittel | 2 |
| **Arbeitsbereich** | validierter Mess-/Kalibrierbereich | EURACHEM, ISO 8466 | Kalibrierung + Präzision über Bereich | M-METH | mittel | 2 |

---

## 5. SPC (Statistische Prozesslenkung)

| Verfahren | Zweck | Normbezug | Benötigte Daten | Module | Prio | Phase |
| --- | --- | --- | --- | --- | --- | --- |
| **Shewhart-Karten** | Überwachung Lage/Streuung über Zeit | ISO 7870-2, ISO 7873 | QC-Werte über Zeit, Grenzen | M-SPC | mittel | 3 |
| **EWMA** | sensibel für kleine Drifts | ISO 7870-6 | QC-Serie, Gewichtung λ | M-SPC | mittel | 3 |
| **CUSUM** | Erkennung kleiner Shifts (kumulativ) | ISO 7871, ISO 7870-4 | QC-Serie, h/k | M-SPC | niedrig–mittel | 3 |
| **Westgard-Multiregeln** | QC-Multiregel-Bewertung (v. a. klinisch) | Westgard/CLSI (med.) | QC-Serie + Regelsatz | M-SPC | mittel (klinisch hoch) | 3 |
| **Prozessfähigkeit** | Cp/Cpk/Pp/Ppk gegen Spezifikation | ISO 22514 | Prozessdaten, Spezifikationsgrenzen | M-SPC | mittel | 3 |

---

## 6. MSA (Measurement Systems Analysis)

| Verfahren | Zweck | Normbezug | Benötigte Daten | Module | Prio | Phase |
| --- | --- | --- | --- | --- | --- | --- |
| **Gage R&R** | Wiederhol-/Reproduzierbarkeitsstreuung des Messsystems | AIAG MSA, ISO 22514-7 | Studie Prüfer × Teil × Wiederholung | M-MSA | mittel | 4 |
| **Bias (MSA)** | systematischer Geräte-/Systembias | AIAG MSA | Referenz + Wiederholmessungen | M-MSA | mittel | 4 |
| **Linearität (MSA)** | Bias über den Messbereich | AIAG MSA | Referenzen über Bereich | M-MSA | niedrig–mittel | 4 |
| **Stabilität (MSA)** | Drift des Messsystems über Zeit | AIAG MSA | wiederholte Messungen über Zeit | M-MSA, M-SPC | niedrig–mittel | 4 |

---

## 7. Ringversuche / Eignungsprüfung

| Verfahren | Zweck | Normbezug | Benötigte Daten | Module | Prio | Phase |
| --- | --- | --- | --- | --- | --- | --- |
| **z-Score** | standardisierte Leistungsbewertung | ISO 13528 | zugewiesener Wert, σ_pt, Laborergebnis | M-PT | mittel | 5 |
| **ζ-Score (zeta)** | Leistung inkl. Labor- & PT-Unsicherheit | ISO 13528 | Ergebnis + u, zugewiesener Wert + u | M-PT | mittel | 5 |
| **En-Value** | Eignungsbewertung in der Kalibrier-PT | ISO 13528, ISO 17043 | Ergebnis + U, Referenz + U | M-PT | mittel | 5 |
| **Robuste Mittelwerte** | robuster zugewiesener Wert (Algorithmus A / Q-Methode) | ISO 13528 | Teilnehmerergebnisse | M-PT | mittel | 5 |

---

## 8. Konformitätsbewertung

| Verfahren | Zweck | Normbezug | Benötigte Daten | Module | Prio | Phase |
| --- | --- | --- | --- | --- | --- | --- |
| **Guard Bands** | Schutzzonen um Spezifikationsgrenzen | ILAC-G8, EURACHEM, JCGM 106 | Ergebnis + U, Spezifikation, Akzeptanzrisiko | M-CONF | hoch | 6 |
| **Decision Rules** | Entscheidungsregel konform/nicht konform | ILAC-G8, ISO/IEC 17000 | Ergebnis + U, Regel, Spezifikation | M-CONF | hoch | 6 |
| **Risikoabschätzung** | Fehlannahme-/-rückweisungsrisiko (PFA/PFR) | JCGM 106, ILAC-G8 | Ergebnisverteilung, Spezifikation, Vorinformation | M-CONF, M-RISK | hoch | 6 |

---

## 9. Advanced Analytics (Ausblick)

| Verfahren | Zweck | Normbezug | Benötigte Daten | Module | Prio | Phase |
| --- | --- | --- | --- | --- | --- | --- |
| **Trend-/Zeitreihenanalyse** | langfristige QC-/Verfahrenstrends, Prognose | (intern, an SPC angelehnt) | historische QC-/Ergebnisreihen | M-SPC+/Analytics | niedrig | 7 |
| **Methodenvergleich** | Vergleich zweier Verfahren (Bland-Altman, Passing-Bablok) | EURACHEM/CLSI | gepaarte Ergebnisse | M-METH+/Analytics | niedrig | 7 |
| **Multivariate/ML-gestützte Anomalieerkennung** | übergreifende Auffälligkeiten | (forschungsnah) | modulübergreifende Daten | Analytics | niedrig | 7 |

> Advanced Analytics ist **optional/zukünftig**; jede Methode bleibt erklärbar,
> reproduzierbar und an Referenzfälle gebunden — keine „Black-Box"-Konformität.

---

## 10. Statistik-Engine-Roadmap (Entwicklungsstufen)

| Stufe | Schwerpunkt | Liefert (statistische Fähigkeit) | Leitende Normen | Module |
| --- | --- | --- | --- | --- |
| **1 — Unsicherheit** | Top-down, GUM/GUF, Monte-Carlo, Hybrid **+ Grundlagen** (deskriptiv, robust) | belastbare Unsicherheit + Budget; wiederverwendbare Statistik-Basis | JCGM 100/101, ISO 11352, Nordtest, ISO 21748, ISO 3534 | M-UNC, M-KERNEL |
| **2 — Validierung** | Methodenvalidierung, Regression/Kalibrierfunktion, Ausreißer-/Verteilungsanalyse | „Verfahren ist geeignet" inkl. LOD/LOQ, Linearität, Präzision/Bias | ISO 5725, EURACHEM, ISO 11843, ISO 8466 | M-METH |
| **3 — SPC** | Regelkarten (Shewhart/EWMA/CUSUM/Westgard), Prozessfähigkeit | laufende QC-/Prozessüberwachung | ISO 7870/7871/7873, ISO 22514 | M-SPC |
| **4 — MSA** | Gage R&R, Bias/Linearität/Stabilität | Messsystem-Eignung | AIAG MSA, ISO 22514-7 | M-MSA |
| **5 — Ringversuche** | z/ζ/En-Scores, robuste zugewiesene Werte | externe Leistungsbewertung | ISO 13528, ISO 17043 | M-PT |
| **6 — Konformitätsbewertung** | Guard Bands, Decision Rules, Risikoabschätzung | rechtssichere Konformitätsaussagen unter Unsicherheit | ILAC-G8, ISO/IEC 17000, JCGM 106 | M-CONF, M-RISK |
| **7 — Advanced Analytics** | Trend/Prognose, Methodenvergleich, multivariate/ML-Anomalien | übergreifende, optionale Mehrwert-Analytik | (forschungs-/leitfadennah) | Analytics |

**Querschnitt:** Die **Grundlagen** (Stufe 1) sind die gemeinsame Bibliothek für
alle höheren Stufen (robuste Statistik in PT/SPC, Regression in Validierung/SPC,
Verteilungen in MC/Fähigkeit/Annahmeprüfung) — einmal gebaut, vielfach genutzt.

---

## 11. Nicht-Ziele

- Keine Implementierung, **keine Algorithmen/Formeln**, keine Technologie-/
  Datenbankwahl — nur Fach- & Produktstrategie.
- Priorität/Phase sind fachliche Planung, kein Lieferversprechen; jede Stufe wird
  je Verfahren gesondert spezifiziert (analog `docs/19`) — erst Spezifikation
  (inkl. Referenzfälle), dann Implementierung.
- Norm-Stände/Jahre werden modul-lokal als versionierte Daten geführt
  (`docs/23` §2).
