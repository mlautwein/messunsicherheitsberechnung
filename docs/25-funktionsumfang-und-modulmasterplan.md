# Funktionsumfang & Modul-Masterplan (10-Jahres-Zielplattform)

> Status: **Fachlicher Masterplan (Facharchitektur).** Keine Implementierung,
> keine Technologieentscheidungen, keine Datenbank. Beschreibt den vollständigen
> denkbaren Funktionsumfang einer modernen Plattform für akkreditierte Prüf- und
> Kalibrierlabore und gliedert ihn in austauschbare, versionierte Fachmodule.

Bezug: [`docs/23-zielarchitektur-laborplattform.md`](./23-zielarchitektur-laborplattform.md)
(Domänen D1–D8, Metrology Kernel §6, verbindliche Modularität §8),
[`docs/24-normen-und-verfahrenslandkarte.md`](./24-normen-und-verfahrenslandkarte.md)
(Normen je Modul). Modul-Kürzel sind, wo vorhanden, mit `docs/24` konsistent.

---

## 0. Überblick & Modul-Klassifikation

17 Module in drei Klassen. **Pflicht** = ohne sie kein konformer Betrieb ·
**Optional** = je Laborbedarf freischaltbar (einige akkreditierungs-nah) ·
**Zukünftig** = vorgesehene Erweiterungs-Slots.

| # | Modul | Kürzel | Klasse | Priorität | Komplexität | Kern-Abhängigkeiten |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | Core Platform | M-CORE | Pflicht | hoch | hoch | — (Wurzel) |
| 2 | Measurement & Uncertainty | M-UNC | Pflicht | hoch | hoch | M-CORE, M-METH |
| 3 | Method Validation | M-METH | Pflicht | hoch | hoch | M-CORE |
| 4 | Instrument Management | M-INST | Optional (akkr.-nah) | hoch | mittel | M-CORE |
| 5 | Calibration Management | M-CAL | Optional (akkr.-nah) | hoch | mittel–hoch | M-CORE, M-INST |
| 6 | Reference Material Management | M-CRM | Optional | mittel | mittel | M-CORE |
| 7 | SPC | M-SPC | Optional | mittel | mittel | M-CORE, M-UNC |
| 8 | MSA | M-MSA | Optional | mittel | mittel | M-CORE, M-INST |
| 9 | Proficiency Testing | M-PT | Optional | mittel | mittel–hoch | M-CORE, M-UNC |
| 10 | Conformity Assessment | M-CONF | Optional (akkr.-nah) | hoch | mittel | M-CORE, M-UNC |
| 11 | Reporting | M-REP | Pflicht | hoch | mittel–hoch | M-CORE, M-GOV |
| 12 | Governance | M-GOV | Pflicht (Querschnitt) | hoch | hoch | M-CORE |
| 13 | Risk Management | M-RISK | Optional | mittel | mittel | M-CORE |
| 14 | Customer & Sample Management | M-CSM | Optional | mittel | mittel | M-CORE |
| 15 | Laboratory Information Management | M-LIMS | Zukünftig | niedrig | hoch | M-CORE, M-CSM |
| 16 | Integration Hub | M-INT | Zukünftig | niedrig | hoch | M-CORE |
| 17 | Enterprise Services | M-ENT | Zukünftig | niedrig | hoch | M-CORE, M-GOV |

> Feingranularität: `docs/23` fasste „Prüfmittel + Kalibrierung" zu einem Modul
> (M-RES). Hier sind **Instrument** (4) und **Calibration** (5) getrennt; sie
> bilden gemeinsam die metrologische Ressourcendomäne D4.

---

## 1. Core Platform (M-CORE)

- **Fachlicher Zweck:** Stabiles, langlebiges Fundament: Metrology Kernel
  (Wert ± U, Einheit, Verteilung, Provenienz), Vokabular (VIM/ISO 3534),
  Identität/Mandant, Modul-Registry & Verträge, Workspace/Navigation,
  Reporting-Rahmen-Hooks. **Kennt keine Fachdomäne.**
- **Nutzen:** Eine gemeinsame fachliche Sprache; verhindert Insellösungen; macht
  alle Fachmodule überhaupt erst komponierbar und erweiterbar.
- **Kernobjekte:** MeasuredValue, Quantity/Unit, Distribution, Provenance,
  TenantRef, Identity/Role, ModuleContract, Workspace.
- **Beziehungen:** **Alle** Module hängen vom Core ab (Fachmodul → Core, nie
  umgekehrt).
- **Priorität:** hoch · **Komplexität:** hoch · **Abhängigkeiten:** keine (Wurzel).

## 2. Measurement & Uncertainty (M-UNC)

- **Zweck:** Messung & Unsicherheitsauswertung — Top-down (ISO 11352/Nordtest/
  ISO 21748), GUM/GUF (JCGM 100), Monte-Carlo (JCGM 101); Unsicherheitsbudget,
  erweiterte Unsicherheit, sichtbarer Methodendiskriminator.
- **Nutzen:** Belastbare, normkonforme, reproduzierbare Unsicherheit mit
  transparentem Budget — das fachliche Herzstück.
- **Kernobjekte:** UncertaintyEvaluation, MeasurementSeries, Measurand,
  UncertaintyBudget/Component, MeasurementModel (GUM), MonteCarloSettings.
- **Beziehungen:** nutzt Verfahrensversion + Präzision/Bias (M-METH), Kalibrier-
  unsicherheit (M-CAL), RM-Bias (M-CRM); speist Reporting (M-REP), Konformität
  (M-CONF), SPC/PT-Datenquellen.
- **Priorität:** hoch (**vorhanden**) · **Komplexität:** hoch · **Abh.:** M-CORE, M-METH.

## 3. Method Validation (M-METH)

- **Zweck:** Verfahren (versioniert) + Methodenvalidierung — Bias, Präzision
  (ISO 5725), Linearität/Kalibrierfunktion (ISO 8466), LOD/LOQ (ISO 11843),
  Robustheit, Messbereich (EURACHEM).
- **Nutzen:** Nachweislich geeignete, freigegebene Verfahren als Basis jeder
  Messung und jedes Berichts.
- **Kernobjekte:** Method (Verfahren), MethodVersion, ValidationStudy,
  ValidationCharacteristic (Bias, sr/sR, LOD/LOQ), CalibrationFunction.
- **Beziehungen:** liefert Verfahrensversion + Präzision/Bias an M-UNC; bindet
  Prüfmittel (M-INST); speist Reporting; Eingang für SPC/MSA/PT.
- **Priorität:** hoch · **Komplexität:** hoch · **Abh.:** M-CORE.

## 4. Instrument Management (M-INST)

- **Zweck:** Prüfmittel-/Geräteverwaltung — Identität, Status, Verwendungssperre,
  Wartung, Nutzungshistorie.
- **Nutzen:** Nur gültige Geräte gelangen in Messungen; Bestands- und
  Statusübersicht; Sperre bei abgelaufener Kalibrierung.
- **Kernobjekte:** Instrument, InstrumentStatus, MaintenanceRecord, UsageLog.
- **Beziehungen:** Geräte werden in Messreihen verwendet (M-UNC); Gültigkeit über
  Kalibrierung (M-CAL); Messsystem bewertet durch MSA (M-MSA).
- **Priorität:** hoch (akkr.-nah) · **Komplexität:** mittel · **Abh.:** M-CORE; eng mit M-CAL.

## 5. Calibration Management (M-CAL)

- **Zweck:** Kalibrierungen von Prüfmitteln; Rückführungskette (ILAC-P10),
  Gültigkeitsintervalle, Kalibrierunsicherheit, Scheinverwaltung.
- **Nutzen:** Rückführbarkeit lückenlos nachweisbar; Fristenüberwachung;
  Kalibrierunsicherheit speist Messunsicherheit.
- **Kernobjekte:** Calibration, CalibrationCertificate, TraceabilityLink,
  CalibrationInterval.
- **Beziehungen:** kalibriert Instrument (M-INST); Unsicherheitsbeitrag an M-UNC;
  rückführbar auf Normal/RM (M-CRM); untermauert Reporting/Rückführbarkeit (M-REP).
- **Priorität:** hoch (akkr.-nah) · **Komplexität:** mittel–hoch · **Abh.:** M-CORE, M-INST.

## 6. Reference Material Management (M-CRM)

- **Zweck:** (C)RM-Verwaltung — zertifizierter Wert + Unsicherheit, Charge,
  Homogenität, Stabilität, Verfall (ISO 17034).
- **Nutzen:** Rückführbare Referenzwerte für Bias-/Kalibrierzwecke; Bestands- und
  Verfallskontrolle.
- **Kernobjekte:** ReferenceMaterial, CertifiedValue (MeasuredValue), Batch/Lot,
  StabilityRecord.
- **Beziehungen:** RM als Referenz in Kalibrierung (M-CAL), Bias-Bestimmung
  (M-METH/M-UNC), ggf. PT-Zielwerte (M-PT).
- **Priorität:** mittel · **Komplexität:** mittel · **Abh.:** M-CORE.

## 7. SPC (M-SPC)

- **Zweck:** Statistische Prozesslenkung — Regelkarten (Shewhart/CUSUM/EWMA,
  ISO 7870/7873/7871), Prozess-/Verfahrensfähigkeit (Cp/Cpk/Pp/Ppk, ISO 22514),
  laufende QC-Überwachung.
- **Nutzen:** Verfahren/Geräte „unter Kontrolle", frühe Drift-/Ausreißererkennung.
- **Kernobjekte:** ControlChart, ChartRule, OutOfControlEvent, CapabilityStudy.
- **Beziehungen:** Datenquelle = Messreihen/QC (M-UNC); überwacht Verfahren
  (M-METH)/Geräte (M-INST); Alarme → Risiko (M-RISK).
- **Priorität:** mittel · **Komplexität:** mittel · **Abh.:** M-CORE, M-UNC.

## 8. MSA (M-MSA)

- **Zweck:** Measurement Systems Analysis — Gage R&R, Bias, Linearität,
  Stabilität (AIAG MSA).
- **Nutzen:** Eignung des **Messsystems** quantifiziert (Wiederhol-/Vergleichs-
  streuung, %GRR, ndc) — komplementär zur Methodenvalidierung.
- **Kernobjekte:** MsaStudy, VarianceComponent (EV/AV/PV), GaugeResult (%GRR, ndc).
- **Beziehungen:** bewertet Prüfmittel/Messsystem (M-INST); ergänzt Validierung
  (M-METH).
- **Priorität:** mittel · **Komplexität:** mittel · **Abh.:** M-CORE, M-INST.

## 9. Proficiency Testing (M-PT)

- **Zweck:** Ringversuch/Eignungsprüfung (ISO 13528) — zugewiesener Wert + σ_pt,
  robuste Statistik, z/z′/ζ/En-Scores.
- **Nutzen:** Externe Leistungsbewertung, harter Akkreditierungsnachweis.
- **Kernobjekte:** ProficiencyTest, AssignedValue, PerformanceScore, RoundResult.
- **Beziehungen:** nutzt Messergebnisse (M-UNC); Leistung je Verfahren (M-METH);
  Auffälligkeiten → Risiko (M-RISK).
- **Priorität:** mittel · **Komplexität:** mittel–hoch (robuste Statistik) ·
  **Abh.:** M-CORE, M-UNC.

## 10. Conformity Assessment (M-CONF)

- **Zweck:** Konformitätsaussagen + Entscheidungsregeln (ILAC-G8, ISO/IEC 17000)
  — Guard Bands, Fehlannahme-/-rückweisungsrisiko (PFA/PFR); optional
  Annahmestichproben (ISO 2859/3951).
- **Nutzen:** Rechtssichere „konform/nicht konform"-Aussagen **unter
  Berücksichtigung der Unsicherheit**.
- **Kernobjekte:** DecisionRule, GuardBand, ConformityStatement, AcceptanceCriterion.
- **Beziehungen:** konsumiert Wert + U (M-UNC); fließt in Reporting (M-REP);
  gekoppelt an Risiko (M-RISK).
- **Priorität:** hoch (akkr.-nah) · **Komplexität:** mittel · **Abh.:** M-CORE, M-UNC.

## 11. Reporting (M-REP)

- **Zweck:** Prüfberichte/Kalibrierscheine als **unveränderliche, signierte**
  Records; Trennung Inhalt/Vorlage/Renderer; Export (PDF/CSV/JSON, künftig Portal).
- **Nutzen:** Rechtssichere, reproduzierbare, austauschbar gerenderte
  Kundenausgabe ohne Bruch historischer Records.
- **Kernobjekte:** Report/Certificate, Template, RenderedDocument (Hash/Signatur),
  ReportVersion.
- **Beziehungen:** aggregiert Ergebnis (M-UNC), Validierung (M-METH),
  Rückführbarkeit (M-CAL), Konformität (M-CONF); versioniert über M-GOV.
- **Priorität:** hoch · **Komplexität:** mittel–hoch · **Abh.:** M-CORE, M-GOV.

## 12. Governance (M-GOV)

- **Zweck:** Querschnittsfundament — Audit-Trail (append-only), Versionierung,
  Records-Management, Review/Freigabe (Vier-Augen), E-Signatur (ISO/IEC 17025).
- **Nutzen:** Lückenlose Nachvollziehbarkeit und Akkreditierungsfähigkeit — ab
  Tag 1, nicht nachgerüstet.
- **Kernobjekte:** AuditTrailEntry, RecordVersion, ReviewDecision, Signature.
- **Beziehungen:** Querschnitt — jedes Aggregat erzeugt Trail/Version; Pflichttor
  für Freigaben in allen Modulen.
- **Priorität:** hoch · **Komplexität:** hoch · **Abh.:** M-CORE.

## 13. Risk Management (M-RISK)

- **Zweck:** Risikobasiertes Arbeiten (ISO/IEC 17025) — Risiken/Chancen,
  Unparteilichkeitsrisiko, Entscheidungsregel-Risiken, Abweichungen/
  Nichtkonformitäten, Korrektur-/Vorbeugemaßnahmen (CAPA).
- **Nutzen:** Systematische, auditierbare Risiko- und Maßnahmenlenkung.
- **Kernobjekte:** Risk, RiskAssessment, Deviation/NonConformity, Mitigation/CAPA.
- **Beziehungen:** nimmt Signale aus SPC (M-SPC), PT (M-PT), Konformität (M-CONF);
  speist Governance/Reporting.
- **Priorität:** mittel · **Komplexität:** mittel · **Abh.:** M-CORE.

## 14. Customer & Sample Management (M-CSM)

- **Zweck:** Kunden (CRM), Aufträge und Proben — Probeneingang, Status, Kette der
  Verwahrung (Chain of Custody).
- **Nutzen:** Durchgängiger Auftrags-/Probenfluss vom Eingang bis zum Bericht.
- **Kernobjekte:** Customer, Order/Request, Sample, ChainOfCustody.
- **Beziehungen:** Auftrag → Projekt/Messung (M-UNC); Probe → Messreihe; Kunde →
  Bericht (M-REP).
- **Priorität:** mittel · **Komplexität:** mittel · **Abh.:** M-CORE.

## 15. Laboratory Information Management (M-LIMS)

- **Zweck:** LIMS-Kernfunktionen — Probenlebenszyklus/Workflows, Auftragsdurchlauf,
  Worklists/Batches, Ressourcen-/Terminplanung, Barcode/Labels, Lager.
- **Nutzen:** Betrieb des Labors als Ganzes; Orchestrierung über Module hinweg.
- **Kernobjekte:** Workflow/Process, Worklist/Batch, ResourceSchedule, Inventory.
- **Beziehungen:** orchestriert M-CSM (Proben/Aufträge), M-UNC (Messung),
  M-INST (Geräte); erweitert M-CSM.
- **Priorität:** niedrig (zukünftig) · **Komplexität:** hoch · **Abh.:** M-CORE, M-CSM.

## 16. Integration Hub (M-INT)

- **Zweck:** Schnittstellen-/Adapter-Hub mit **Anti-Corruption-Layer** —
  Geräteanbindung, ELN/ERP, externe LIMS, Akkreditierungsstellen, Kundenportale.
- **Nutzen:** Anbindung externer Systeme, ohne fremde Modelle in den Fachkern zu
  lassen; Ausfälle blockieren den Kernbetrieb nicht.
- **Kernobjekte:** IntegrationEndpoint, MessageContract, AdapterMapping (ACL).
- **Beziehungen:** sitzt am Rand jedes Moduls; übersetzt extern ↔ Kernkonzepte
  über versionierte Verträge.
- **Priorität:** niedrig (zukünftig) · **Komplexität:** hoch · **Abh.:** M-CORE.

## 17. Enterprise Services (M-ENT)

- **Zweck:** Plattform-Querschnitt für Skalierung — Mandantenfähigkeit,
  SSO/Identity-Federation, RBAC-Verwaltung, Job-Orchestrierung, Mehrstandort,
  Backup/DR, Lizenz-/Editionsverwaltung.
- **Nutzen:** Betrieb als Enterprise-/Cloud-Plattform ohne fachlichen Bruch.
- **Kernobjekte:** Tenant, IdentityProvider, RolePolicy, JobOrchestration,
  License/Edition.
- **Beziehungen:** Querschnitt unter allen Modulen (Topologie, §18.9); nutzt
  Governance (M-GOV).
- **Priorität:** niedrig (zukünftig) · **Komplexität:** hoch · **Abh.:** M-CORE, M-GOV.

---

## 18. Modularitätsstrategie & Evolvierbarkeit

> **Verbindliche Architekturregel** (Quelle: `docs/23` §8). Hier auf den
> Modulkatalog dieses Dokuments angewandt.

**18.1 Pflichtmodule:** M-CORE, M-UNC, M-METH, M-REP, M-GOV. Ohne sie kein
konformer Betrieb; immer aktiv.

**18.2 Optionale Module (freischaltbar):** M-INST, M-CAL, M-CRM, M-SPC, M-MSA,
M-PT, M-CONF, M-RISK, M-CSM. (M-INST, M-CAL, M-CONF sind akkreditierungs-nah —
für die meisten Labore faktisch erforderlich, technisch aber optional.)

**18.3 Zukünftige Module (reservierte Slots):** M-LIMS, M-INT, M-ENT — einplanbar,
ohne Bestandsmodule umzubauen.

**18.4 Modul-Lebenszyklus:** einführen (gegen Vertrag v1, eigene Validierung,
hinter Freischaltung) → erweitern (nur additiv, vN→vN+1) → ersetzen (gleiches
Vertragsversprechen, Parallelbetrieb/Migration) → deaktivieren (Funktion aus,
Records/Audit bleiben lesbar; löscht nie).

**18.5 Regeln für neue Module:** genau ein Bounded Context · nutzt den Kern (§6),
definiert ihn nicht neu · versionierter Vertrag + eigenes Schema · Audit/
Versionierung ab Tag 1 · eigene Validierungssuite · keine direkte Modell-/
Datenkopplung zu anderen Modulen.

**18.6 Regeln gegen Kern-Erosion:** „Wert ± U", Einheit, Verteilung,
Rückführbarkeit, Audit kommen ausschließlich aus dem Kernel; neue gemeinsame
Konzepte nur per bewusster, review-pflichtiger Kernel-Erweiterung; Module dürfen
den Kernel nicht forken.

**18.7 Versionierte Modulverträge:** jedes Modul publiziert API + Schema +
Domänen-Ereignisse semantisch versioniert; innerhalb einer Major nur additiv/
rückwärtskompatibel; Breaking Change = neue Major mit Übergangszeit.

**18.8 Austauschbarkeit von Engines:** Rechen-/Statistik-Kerne (Top-down, GUF,
MC, SPC, MSA, PT, Decision-Rule) liegen hinter stabilen, versionierten
Berechnungs-Verträgen und sind austauschbar/koexistent, solange Vertrag +
Reproduzierbarkeit (Trace/Seed) erfüllt sind.

**18.9 Desktop → Server → Enterprise → Cloud:** dieselben Module, wachsende
Topologie; ein Modul läuft unverändert in allen Stufen — nur Adapter (Persistenz,
Auth, Jobausführung über M-ENT) unterscheiden sich; rechenintensive Module
(MC, PT) in-process auf dem Desktop, asynchron in Server/Cloud.

**18.10 Lose Kopplung & hohe Kohäsion:** Modulkommunikation nur über Verträge +
Kernkonzepte + Domänen-Ereignisse; ein Modul ist isoliert baubar, testbar,
validierbar und (optional) abschaltbar.

---

## 19. Roadmaps

### 19.1 3-Jahres-Roadmap (Fundament + Kern-Compliance)
- **J1:** M-GOV (Audit/Version/Records) + M-CORE-Härtung; Mandant/Identität als „1".
- **J1–2:** M-METH (Verfahren versioniert + Validierung); M-UNC bleibt aktiv & wird angebunden.
- **J2:** M-INST + M-CAL (Rückführbarkeit, ILAC-P10).
- **J2–3:** M-REP (unveränderliche Berichte/Scheine) + M-CONF (Entscheidungsregeln, ILAC-G8).
- **Ergebnis:** vollständig auditierbarer, rückführbarer Mess-→Bericht-Fluss mit Konformitätsaussage.

### 19.2 5-Jahres-Roadmap (Qualitätslenkung + Auftragsfluss)
- **J3–4:** M-CRM (Referenzmaterial), M-SPC (Regelkarten/Fähigkeit).
- **J4–5:** M-MSA (Gage R&R), M-RISK (Risiken/CAPA), M-CSM (Kunden/Proben/CoC).
- **Ergebnis:** laufende Prozess-/Messsystemüberwachung, Risikolenkung und
  durchgängiger Auftrags-/Probenfluss.

### 19.3 10-Jahres-Roadmap (Eignungsprüfung + Enterprise/Cloud)
- **J5–7:** M-PT (Ringversuch/ISO 13528).
- **J6–8:** M-CSM → M-LIMS-Ausbau (Workflows/Lager); Annahmestichproben (ISO 2859/3951) als Teil von M-CONF/M-SAMP.
- **J7–10:** M-INT (Integration Hub), M-ENT (Mandanten, SSO, Skalierung, Cloud);
  Sektorprofile (z. B. ISO 15189, ISO 19036).
- **Ergebnis:** mandantenfähige, integrierte Enterprise-/Cloud-Laborplattform —
  modular gewachsen, ohne Bestandsmodule grundlegend umzubauen.

---

## 20. Nicht-Ziele

- Keine Implementierung, keine Technologie-/Framework-/Datenbankentscheidungen.
- Keine konkreten Klassen/Schemata — nur fachlicher Funktions- und Modulplan.
- Reihenfolge/Horizonte sind fachliche Planung, kein Lieferversprechen; jede
  Welle wird je Modul gesondert spezifiziert (analog `docs/19`) — erst
  Spezifikation, dann Implementierung.
