# Zielarchitektur: Plattform für akkreditierte Prüf- und Kalibrierlabore (5–10 Jahre)

> Status: **Fachlicher Architektur-Entwurf (Domänenarchitektur).** Keine
> Implementierung, keine konkreten Klassen, keine Technologiefestlegung. Dieses
> Dokument ist die fachliche Leitplanke für die nächsten Entwicklungsjahre und
> ordnet die bereits vorhandenen Bausteine (Top-down, GUM/GUF, Monte-Carlo,
> Projekt, Budget, Historie, Export, Workspace) in ein wachsendes Zielbild ein.
>
> Anschluss an Bestehendes: Die heutige Schichtung `Domain → Application →
> Engine.Host → Infrastructure → Desktop/UI` (vgl. `docs/15`) bleibt das
> tragende Muster und wird zu einer **modularen, mandantenfähigen Plattform**
> ausgebaut.

---

## 1. Zielbild & Leitprinzipien

**Vision:** Aus dem Messunsicherheits-Werkzeug wird die fachliche Datendrehscheibe
eines akkreditierten Labors — von der Methode über die Messung, die Ressourcen
(Prüfmittel, Referenzmaterial), die Qualitätslenkung (SPC, MSA, Ringversuch) bis
zum signierten Prüfbericht/Kalibrierschein — durchgängig **rückverfolgbar,
auditierbar und reproduzierbar**.

**Leitprinzipien (verbindlich, von Anfang an):**

1. **Metrologische Korrektheit zuerst.** Jede Zahl trägt Einheit, Unsicherheit
   und Herkunft. Es gibt keine „nackten" Messwerte.
2. **Rückverfolgbarkeit ist Architektur, kein Feature.** Audit-Trail,
   Versionierung und Provenienz sind Querschnitts­fundamente (§10), nicht ein
   späteres Modul.
3. **Reproduzierbarkeit.** Berechnungen sind deterministisch (z. B. MC mit
   dokumentiertem Seed); ein Ergebnis ist aus Eingaben + Methodenversion exakt
   rekonstruierbar.
4. **Methodengetriebene Trennung, keine stille Umschaltung.** Welche Methode
   (Top-down / GUM-GUF / GUM-MC / Hybrid) ein Ergebnis erzeugt hat, ist immer
   explizit und sichtbar (Bestandsprinzip, beibehalten).
5. **Records sind unveränderlich.** Freigegebene Berichte/Scheine sind
   append-only; Korrekturen erzeugen neue Versionen, keine Überschreibungen.
6. **Normkonformität by design** (ISO 17025, ILAC, EURACHEM, JCGM — §2).
7. **Bounded Contexts vor Datenbanktabellen.** Fachliche Domänen kapseln ihre
   Modelle; Wiederverwendung läuft über einen schmalen **gemeinsamen Kern**
   (§6), nicht über ein globales Schema.
8. **Vom Einzelplatz zur Enterprise-Plattform** ohne fachlichen Bruch (§9/§11).

---

## 2. Normativer Rahmen

| Norm / Leitfaden | Rolle in der Architektur |
| --- | --- |
| **ISO/IEC 17025** | Leitnorm: technische + Management-Anforderungen; prägt Records, Reviews, Zuständigkeiten, Berichte, Rückführbarkeit. |
| **ILAC-P/G-Reihe** (z. B. ILAC-P10 Rückführbarkeit, ILAC-G8 Konformitätsaussagen) | Rückführbarkeitskette, Entscheidungsregeln/Decision Rules, Konformitätsbewertung. |
| **EURACHEM/CITAC** (Quantifying Uncertainty; Method Validation; Terminology) | Fachliche Leitfäden für Unsicherheit, Methodenvalidierung, Begriffe. |
| **JCGM 100 (GUM)** / **JCGM 101 (Supplement 1, Monte-Carlo)** / **JCGM 200 (VIM)** | Unsicherheitsrechnung (vorhanden), Begriffsmodell (VIM) als Vokabular der Domäne. |
| **ISO 11352 / Nordtest** | Bestehender Top-down-Kern. |
| **ISO 21748 / ISO 5725** | Nutzung von Präzision/Richtigkeit (Wiederhol-/Vergleichbedingungen). |
| **ISO 13528 / IUPAC** | Statistik für **Ringversuche/Eignungsprüfungen (PT)**. |
| **ISO 17034** | Anforderungen an **Referenzmaterialhersteller** (RM-Domäne). |
| **AIAG MSA / ISO 22514** | **MSA** (Gage R&R, Bias/Linearität) und **SPC** (Prozessfähigkeit, Regelkarten). |
| **ISO/IEC 17000** | Begriffe der Konformitätsbewertung. |

Architekturkonsequenz: Normbezüge werden **als Daten** geführt (referenzierbare
Norm-/Verfahrens-Identität mit Ausgabejahr), nicht im Code „verdrahtet" — damit
Methoden­versionen und Norm­revisionen nachvollziehbar bleiben.

---

## 3. Fachliche Domänen (Bounded Contexts)

Acht Domänen; jede besitzt eigene Sprache (Ubiquitous Language), eigene
Aggregate und eine klare Verantwortung. Pfeile in §5.

| # | Domäne | Verantwortung | Kernfrage |
| --- | --- | --- | --- |
| D1 | **Organisation & Stammdaten** | Labor, Standorte, Personal, Rollen, Kompetenzen/Befugnisse, Lieferanten | „Wer darf was, wo?" |
| D2 | **Methoden & Verfahren** | Verfahren, Verfahrensversionen, Akzeptanzkriterien, **Methodenvalidierung** | „Welches validierte Verfahren, in welcher Version?" |
| D3 | **Messung & Auswertung** | Projekt, Messreihe, Messgröße, **Unsicherheit** (Top-down/GUM-GUF/GUM-MC/Hybrid), Budget, Ergebnis | „Welches Ergebnis mit welcher Unsicherheit?" |
| D4 | **Metrologische Ressourcen** | Prüfmittel/Geräte, **Kalibrierung**, **Referenzmaterial**, Rückführungskette | „Womit wurde gemessen, ist es rückführbar & gültig?" |
| D5 | **Qualitätslenkung** | **SPC** (Regelkarten/QC), **MSA** (Gage R&R), **Ringversuch/PT** | „Ist das Verfahren/Gerät unter Kontrolle und leistungsfähig?" |
| D6 | **Berichte & Konformität** | Prüfbericht, Kalibrierschein, Konformitätsaussage/Decision Rule, Export | „Was wird dem Kunden rechtssicher mitgeteilt?" |
| D7 | **Governance & Compliance** | Audit-Trail, Versionierung, Records-Management, Review/Freigabe, E-Signatur | „Ist alles nachvollziehbar und freigegeben?" |
| D8 | **Plattform & Integration** | Mandanten, Identität/Zugriff, Schnittstellen (LIMS/ELN/Geräte), Workspace | „Wie skaliert und integriert es sich?" |

**Heute abgedeckt:** D3 (Top-down/GUM/GUF/MC, Budget, Historie), Teile von D6
(Export), D8 (Workspace, Engine-API). **Auszubauen:** D1, D2, D4, D5, D6
(Konformität), D7 (durchgängig), D8 (Enterprise).

---

## 4. Kernaggregate (je Domäne)

Aggregate = Konsistenzgrenze + Invarianten; **keine Klassen, keine Felder** —
nur fachliche Identität und die wichtigste Invariante.

**D1 Organisation**
- `Laboratory` (Mandantenwurzel; Standorte, Akkreditierungsumfang). Inv.: jeder Datensatz gehört genau einem Laboratory.
- `Person` / `Competence` (Befugnis je Verfahren, zeitlich gültig). Inv.: Freigaben nur durch befugte, gültige Kompetenz.

**D2 Methoden & Verfahren**
- `Method` (= Verfahren; **versioniert**, Geltungsbereich, Norm-/Leitfaden-Referenz, Akzeptanzkriterien). Inv.: Messungen referenzieren immer eine *konkrete Verfahrensversion*.
- `MethodValidation` (Validierungsstudie: Kenngrößen wie Bias, Präzision, LOD/LOQ, Linearität, Robustheit, Messbereich). Inv.: ein Verfahren ist erst „freigegeben", wenn eine bestandene Validierung referenziert ist.

**D3 Messung & Auswertung**
- `Project` (Auftrag/Untersuchung; bestehend). Inv.: bündelt Messreihen unter einem Verfahren + Kontext.
- `MeasurementSeries` (Messreihe: Bedingungen, Wiederholungen, Rohwerte/QC). Inv.: gehört zu genau einem Verfahren+Messgröße.
- `Measurand` (Messgröße: Definition, Einheit, Matrix). Inv.: definiert die physikalische Bedeutung des Ergebnisses.
- `UncertaintyEvaluation` (Auswertung: `methodKind` ∈ {TopDown, GumGuf, GumMonteCarlo, Hybrid}, Budget, erweiterte Unsicherheit, Trace/Seed). Inv.: reproduzierbar aus Eingaben + Verfahrensversion; Methode explizit.

**D4 Metrologische Ressourcen**
- `Instrument` (Prüfmittel: Identität, Status, Verwendungssperre). Inv.: nur gültig kalibrierte Prüfmittel dürfen einer Messung zugeordnet werden (sonst Warnung/Sperre).
- `Calibration` (Kalibrierung eines Prüfmittels: Schein, Unsicherheit, Gültigkeit, rückführende Stelle). Inv.: trägt die Rückführungskette.
- `ReferenceMaterial` (RM/CRM: zertifizierter Wert + Unsicherheit, Charge, Verfall, ISO 17034-Herkunft). Inv.: zertifizierter Wert ist ein Messwert-mit-Unsicherheit (gemeinsamer Kern, §6).

**D5 Qualitätslenkung**
- `ControlChart` (SPC: Regelkarte je Verfahren/Prüfmittel; Regeln, OOC-Ereignisse). Inv.: bewertet Stabilität über Zeit, ändert keine Messergebnisse.
- `MsaStudy` (MSA: Gage R&R, Bias, Linearität). Inv.: bewertet das *Messsystem*, nicht das Produkt.
- `ProficiencyTest` (Ringversuch/PT: zugewiesener Wert, z-/zeta-Score nach ISO 13528). Inv.: externe Leistungsbewertung des Labors je Verfahren.

**D6 Berichte & Konformität**
- `Report` / `CalibrationCertificate` (Ausgabe-Aggregat). Inv.: **unveränderlich nach Freigabe**; Bezug auf exakte Daten-/Methodenversionen; Konformitätsaussage nur mit hinterlegter Decision Rule.

**D7 Governance**
- `AuditTrailEntry` (append-only). `RecordVersion` (Versionsknoten). `ReviewDecision` (Vier-Augen/Freigabe). Inv.: jede freigaberelevante Änderung erzeugt Trail + Version.

**D8 Plattform**
- `Tenant`/`Workspace`, `Identity`/`Role`, `IntegrationEndpoint`. Inv.: Mandanten­isolation; Zugriff nur über Rollen/Befugnisse (D1).

---

## 5. Beziehungsmodell der Kernobjekte

```mermaid
graph TD
  LAB[Labor] -->|betreibt| METH[Verfahren]
  LAB -->|besitzt| INST[Prüfmittel]
  LAB -->|führt| PT[Ringversuch/PT]

  METH -->|freigegeben durch| VAL[Methodenvalidierung]
  METH -->|definiert| MEAS[Messgröße]
  METH -->|überwacht via| SPC[SPC]
  METH -->|Messsystem geprüft via| MSA[MSA]

  PROJ[Projekt] -->|nutzt Version von| METH
  PROJ -->|enthält| SER[Messreihe]
  SER -->|bestimmt| MEAS
  SER -->|verwendet| INST
  SER -->|verwendet| RM[Referenzmaterial]
  SER -->|erzeugt| UE[Unsicherheits-Auswertung]

  INST -->|gültig durch| CAL[Kalibrierung]
  CAL -->|rückführbar auf| RM
  RM -->|zertifiziert durch RM-Hersteller| RMP[(ISO 17034)]

  MSA -->|bewertet| INST
  SPC -->|Datenquelle| SER
  PT -->|bewertet Leistung von| METH

  UE -->|fließt in| REP[Bericht/Kalibrierschein]
  VAL -->|untermauert| REP
  CAL -->|untermauert Rückführbarkeit| REP
```

**Beziehungs-Narrativ (die geforderten 12 Objekte):**

- **Labor** ist die Mandantenwurzel; es *betreibt* **Verfahren**, *besitzt*
  **Prüfmittel**, nimmt an **Ringversuchen** teil.
- **Verfahren** wird durch **Methodenvalidierung** freigegeben, *definiert* die
  zulässige(n) **Messgröße(n)**, wird durch **SPC** laufend überwacht und durch
  **MSA** auf Messsystemtauglichkeit geprüft.
- **Projekt** *nutzt eine konkrete Verfahrensversion* und bündelt
  **Messreihen**.
- **Messreihe** *bestimmt* eine **Messgröße**, *verwendet* **Prüfmittel** und
  **Referenzmaterial** und *erzeugt* eine **Unsicherheits-Auswertung**.
- **Prüfmittel** ist nur gültig über eine aktuelle **Kalibrierung**;
  **Kalibrierung** ist *rückführbar* (auf Normale/**Referenzmaterial**), das RM
  stammt von einem ISO-17034-Hersteller → geschlossene **Rückführungskette**.
- **SPC** zieht Daten aus Messreihen/QC; **MSA** bewertet das Prüfmittel/
  Messsystem; **Ringversuch** bewertet die Laborleistung je Verfahren.
- Alle untermauern letztlich den **Bericht/Kalibrierschein** (Ergebnis +
  Validierungsnachweis + Rückführbarkeit + Konformitätsaussage).

Wichtig: Beziehungen sind **versionsbewusst** — ein Projekt verweist auf
*Verfahren v3*, eine Messung auf *Kalibrierung gültig am Messtag*, ein Bericht
auf *exakt jene Datenversionen*. Spätere Änderungen brechen historische Berichte
nicht (§10).

---

## 6. Universell wiederverwendbarer Kern („Metrology Kernel")

Genau dieser schmale Kern muss **domänenübergreifend identisch** sein, sonst
zerfällt die Plattform in inkompatible Inseln. Er ist die wichtigste
Architektur­entscheidung.

| Kernkonzept | Zweck | Wiederverwendet in |
| --- | --- | --- |
| **Quantity / Unit** (Größe + Einheit, dimensionsbewusst) | Keine nackten Zahlen | überall |
| **MeasuredValue ⟨Wert, Unsicherheit, Einheit, Verteilung, Überdeckung⟩** | Einheitliche Darstellung „Wert ± U" | Messung, Kalibrierung, RM-Zertifikat, PT-Zielwert, MSA |
| **UncertaintyComponent / Budget** | Beitrag, Varianzanteil, Typ A/B, Verteilung, Freiheitsgrade | D3, D4 (Kalibrierunsicherheit), D5 |
| **Distribution + Sampling-/Seed-Metadaten** | GUM-S1/MC einheitlich | D3, perspektivisch D5 |
| **Provenance ⟨Quelle, synthetic/real, Methode, Zeit⟩** | Herkunft jeder Zahl | überall |
| **TraceabilityLink** (rückführende Referenz auf Normal/RM/Stelle) | Rückführungskette | D4, D6 |
| **MethodReference ⟨VerfahrensID, Version, Norm/Jahr⟩** | Welche Methode/Version galt | D2, D3, D6 |
| **AcceptanceCriterion / DecisionRule** | Bewertung „bestanden/konform" + Risiko | D2, D5, D6 |
| **AuditEnvelope ⟨wer, wann, was, vorher/nachher, Grund⟩** | Append-only Trail | alle Aggregate (§10) |
| **RecordVersion / Validity ⟨gültig-von/bis, Status⟩** | Versionierung & zeitliche Gültigkeit | alle |
| **Identity / TenantRef** | Mandant + Zugriff | alle (§9) |
| **Document ⟨Inhalt, Format, Signatur, Hash⟩** | Berichte/Scheine/Anhänge | D6, D7 |

Designregel: Aggregate der Fachdomänen *referenzieren* den Kern und *komponieren*
ihn — sie definieren ihn nicht neu. So bleibt z. B. die „erweiterte Unsicherheit"
einer Kalibrierung dasselbe Konzept wie in der Messauswertung.

---

## 7. Skalierbare Modularchitektur

**7.1 Schichten (beibehalten & härten)**
- **Domain Core** je Bounded Context: reine Fachlogik + Kern (§6), keine Infra.
- **Application**: Use Cases/Workflows je Context (z. B. „Auswertung
  durchführen", „Kalibrierung erfassen", „Bericht freigeben").
- **Engine/Calculation**: deterministische Rechenkerne (Top-down, GUF, MC, künftig
  SPC-/MSA-/PT-Statistik) hinter stabilen Verträgen — wie heute die Engine-API.
- **Adapters/Infrastructure**: Persistenz, Dateien, Geräte, externe Systeme.
- **Apps**: Desktop (Einzelplatz, vorhanden) und perspektivisch Web/Server-Client
  über **dieselben** Application-Verträge.

**7.2 Modulgrenzen = Bounded Contexts.** Jede Domäne ist ein deploybares Modul
mit **explizitem Kontrakt** (versioniertes API/Schema, vgl. `docs/13`). Kopplung
nur über Verträge + den gemeinsamen Kern; **keine** geteilte Datenbank-„Wahrheit"
zwischen Contexts.

**7.3 Evolutionsstufen (gleiche Facharchitektur, wachsende Topologie):**
1. **Modular-Monolith / Desktop** (heute): ein Prozess, klare Modulgrenzen.
2. **Server-Modular-Monolith**: gleiche Module, zentral, Multi-User.
3. **Selektive Service-Extraktion**: rechenintensive/asynchrone Teile
   (MC-Simulation, PT-Auswertung, Reporting) als eigene Dienste — erst wenn
   Last/Org es verlangt, nicht spekulativ.

**7.4 Verträge & Kompatibilität:** additive, versionierte Schemas (Bestandsregel);
Codegen-getriebene Typen UI↔Engine (vorhanden) als Vorbild für alle Module.

---

## 8. Modularitätsstrategie & Evolvierbarkeit (verbindlich)

> **Verbindliche Architekturregel — kein optionales Ziel.** Die Plattform *ist*
> ein langfristig erweiterbares Modulsystem. Neue Fachgebiete (SPC, MSA,
> Ringversuche, Kalibrierung, CRM-/Referenzmaterial-Verwaltung,
> Risikomanagement, Kundenmanagement, LIMS-Funktionen …) werden als **Module**
> ergänzt, **ohne dass bestehende Module grundlegend umgebaut** werden müssen.

### 8.1 Warum Modularität für akkreditierte Laborsoftware essenziell ist
- Fachgebiete wachsen über Jahre **unterschiedlich schnell und unabhängig**;
  ein Monolith würde jede Erweiterung zum Plattform-Risiko machen.
- Akkreditierung verlangt **einzeln validierbare, versionierbare, unverändert
  nachweisbare** Bausteine — ein Modul muss isoliert validiert und auditiert
  werden können.
- **Norm-/Verfahrensrevisionen** treffen einzelne Fachgebiete; Änderungen müssen
  lokal bleiben, ohne Re-Validierung der gesamten Plattform.
- Labore brauchen **unterschiedliche Funktionsumfänge** → Module müssen
  freischaltbar sein, ohne Code-Forks oder Sonderversionen.

### 8.2 Core-Plattform vs. Fachmodule (strikte Trennung)
- **Core-Plattform** (klein, stabil, langlebig): Metrology Kernel (§6),
  Identität/Mandant, Audit/Versionierung (§10), Modul-Registry & Verträge,
  Workspace/Navigation, Reporting-**Rahmen**. Der Core kennt **keine** Fachdomäne.
- **Fachmodule** (austauschbar, versioniert): kapseln je einen Bounded Context
  (§3) und komponieren den Kern.
- **Abhängigkeitsrichtung:** Fachmodul → Core. **Verboten:** Core → Fachmodul,
  direkte Modul-zu-Modul-Modellabhängigkeit, Zyklen.

### 8.3 Pflicht-, optionale und zukünftige Module
| Klasse | Bedeutung | Beispiele |
| --- | --- | --- |
| **Pflicht** (Core-nah) | ohne sie kein konformer Betrieb | Organisation/Stammdaten, Methoden/Verfahren + Validierung, Messung & Auswertung (Unsicherheit, vorhanden), Governance, Reporting-Rahmen |
| **Optional** (freischaltbar) | je Laborbedarf | SPC, MSA, Ringversuch/PT, Kalibrierverwaltung, Referenzmaterial/CRM-Verwaltung, Risikomanagement, Kundenmanagement |
| **Zukünftig** (vorgesehene Slots) | noch nicht spezifiziert, aber einplanbar | LIMS-Funktionen (Probenlogistik/Aufträge), Geräteanbindung/IoT, Akkreditierungs-/QM-Dokumentenmanagement, KI-Assistenz |

### 8.4 Modul-Lebenszyklus: einführen → erweitern → ersetzen → deaktivieren
- **Einführen:** gegen Modulvertrag v1, mit eigener Validierungssuite, hinter
  Freischaltung; kein Eingriff in Bestandsmodule.
- **Erweitern:** nur **additive**, rückwärtskompatible Vertragsänderungen
  (vN → vN+1).
- **Ersetzen:** ein neues Modul erfüllt **denselben Vertrag**; Parallelbetrieb/
  Migration möglich; Altdaten bleiben über Versionierung lesbar.
- **Deaktivieren:** Funktion ausblendbar — aber historische Records/Audit
  bleiben **lesbar**. Deaktivierung löscht nie.

### 8.5 Regeln für neue Module (Aufnahmekriterien)
1. Genau **ein** Bounded Context mit klarer Ubiquitous Language.
2. Nutzt den Kern (§6) — **definiert ihn nicht neu**.
3. Publiziert einen **versionierten Vertrag** (API + Schema + Ereignisse) und ein
   eigenes Schema.
4. Audit/Versionierung/Provenienz **ab Tag 1** (§10).
5. Eigene Validierungs-/Teststrategie (normbezogen, §2).
6. **Keine** direkte DB-/Modellkopplung zu anderen Modulen.

### 8.6 Regeln gegen fachliche Kern-Erosion
- Der Core nimmt **keine** Fachlogik auf („no domain creep into core").
- „Wert ± U", Einheit, Verteilung, Rückführbarkeit, Audit kommen **ausschließlich**
  aus dem Kernel (§6) — Module dürfen ihn nicht „forken".
- Neue gemeinsame Konzepte entstehen nur durch **bewusste, review-pflichtige
  Kernel-Erweiterung**, nie als Modul-Sonderweg.
- Review-Gate bei jedem neuen Modul prüft Kernel-Treue und Abhängigkeitsrichtung.

### 8.7 Lizenzierungs- & Freischaltungskonzept
- Module sind **einzeln freischaltbar** (Edition/Lizenz/Mandant) — **Konfiguration,
  nicht Build**; kein Code-Fork.
- Pflichtmodule immer aktiv; optionale per Lizenz; zukünftige als reservierte
  Slots.
- Lizenz-/Aktivierungsstatus ist **auditierbar** (welches Modul war wann aktiv —
  relevant für Berichtsherkunft und Akkreditierungsnachweis).
- Deaktivierte/abgelaufene Module: Daten bleiben lesbar, nur Schreib-/Rechen-
  funktionen ruhen.

### 8.8 Desktop-, Server-, Enterprise- und Cloud-Perspektive
- **Gleiche Module, wachsende Topologie** (§7.3): Desktop-Einzelplatz (alle
  Module in-process) → Server/Multi-User → Enterprise (SSO, Freigabe-Workflow)
  → Cloud (mandantenfähig, elastisch skalierend).
- Ein Modul läuft **unverändert** in allen Topologien; nur **Adapter**
  (Persistenz, Auth, Job-Ausführung) unterscheiden sich.
- Rechenintensive Module (Monte-Carlo, PT) laufen in-process auf dem Desktop und
  als **asynchrone Dienste** in Server/Cloud — derselbe Vertrag (§8.10).

### 8.9 Strategien für spätere Integrationen
- Integrationen sind **Adapter/Module am Rand**, nie im Kern: LIMS/ELN, Geräte,
  Kundenportale, Akkreditierungsstellen, ERP.
- **Anti-Corruption-Layer:** externe Modelle werden an der Grenze in
  Kernkonzepte übersetzt — kein fremdes Schema dringt in Fachmodule ein.
- Aussenverträge sind versioniert und abwärtskompatibel; Ausfälle externer
  Systeme dürfen den Kernbetrieb nicht blockieren.

### 8.10 Austauschbarkeit von Statistik-/Rechenkernen
- Rechenkerne (Top-down, GUF, Monte-Carlo, künftig SPC-/MSA-/PT-Statistik) liegen
  hinter **stabilen, versionierten Berechnungs-Verträgen** (Vorbild: heutige
  Engine-API, §7).
- Ein Kern ist **austauschbar/ersetzbar**, solange er Vertrag **und**
  Reproduzierbarkeit (Trace/Seed) erfüllt → erlaubt validierte
  Alternativ-Implementierungen, Performance-Varianten, Drittanbieter-Engines.
- Mehrere Kerne dürfen **koexistieren** (z. B. Referenz- vs. schnelle
  Implementierung) zur Kreuzvalidierung.

### 8.11 Austauschbarkeit von Reporting-Komponenten
- Der Reporting-**Rahmen** (Core) trennt **Inhalt** (Daten/Ergebnis) von
  **Vorlage** und **Renderer**.
- Renderer (PDF/CSV/JSON, künftig Kundenportal/HTML) sind **austauschbare Module**
  hinter einem Report-Vertrag; Vorlagen/Layouts sind **Daten, nicht Code**.
- Freigegebene Berichte bleiben unveränderlich (§10) — ein neuer Renderer darf
  historische Records nicht brechen (Neuausgabe = neue Version).

### 8.12 Versionierte Modulverträge
- Jedes Modul publiziert einen **expliziten, semantisch versionierten** Vertrag
  (API + Schema + Domänen-Ereignisse).
- Innerhalb einer Major-Version nur **additive, rückwärtskompatible** Änderungen;
  Breaking Changes = neue Major mit Übergangszeit/Parallellauf.
- **Codegen-getriebene** Typen je Modulgrenze (Bestandsvorbild Engine-API,
  `docs/13`).

### 8.13 Bounded-Context-basierte Modulgrenzen
- Modulgrenze = **Bounded-Context-Grenze** (§3) — keine technischen Schnitte quer
  durch die Fachlichkeit.
- Jede Domäne D1–D8 wird ein Modul (oder eine kleine, kohäsive Modulfamilie);
  gemeinsame Sprache endet an der Modulgrenze (Übersetzung über Verträge/Kern).

### 8.14 Lose Kopplung & hohe Kohäsion (Pflicht, messbar)
- **Lose Kopplung:** Modulkommunikation nur über Verträge + Kernkonzepte + (später)
  Domänen-Ereignisse — **nie** über geteilte Tabellen oder direkte Modell-Importe.
- **Hohe Kohäsion:** alles zu einem Fachgebiet liegt in **einem** Modul; ein Modul
  tut **eine** Sache.
- **Messbar:** ein Modul muss isoliert **baubar, testbar, validierbar** und (bei
  optionalen) **abschaltbar** sein — sonst ist der Schnitt falsch.

### 8.15 Modul-Landkarte (10-Jahres-Horizont)

```mermaid
graph TB
  subgraph CORE["Core-Plattform (stabil)"]
    K[Metrology Kernel]
    G[Governance: Audit/Version/Records]
    I[Identität & Mandant]
    R[Reporting-Rahmen]
    REG[Modul-Registry & Verträge]
  end
  subgraph MUST["Pflichtmodule"]
    ORG[Organisation/Stammdaten]
    METH[Methoden & Verfahren + Validierung]
    MEAS[Messung & Auswertung / Unsicherheit]
  end
  subgraph OPT["Optionale Module"]
    RES[Metrolog. Ressourcen: Prüfmittel/Kalibrierung]
    CRM[Referenzmaterial/CRM-Verwaltung]
    SPC[SPC]
    MSA[MSA]
    PT[Ringversuch/PT]
    RISK[Risikomanagement]
    CUST[Kundenmanagement]
  end
  subgraph FUT["Zukünftige Slots"]
    LIMS[LIMS-Funktionen]
    DEV[Geräteanbindung/IoT]
    QMD[Akkreditierungs-/QM-Doku]
    AI[KI-Assistenz]
  end
  MUST --> CORE
  OPT --> CORE
  FUT --> CORE
```

| Modul | Klasse | Horizont | Vertrags-/Kernbezug |
| --- | --- | --- | --- |
| Organisation & Stammdaten | Pflicht | J1–2 | Identität, Core |
| Governance (Audit/Version/Records) | Pflicht (Querschnitt) | J1–2 | Core |
| Methoden & Verfahren + Validierung | Pflicht | J1–3 | MethodReference, Kernel |
| Messung & Auswertung (Unsicherheit) | Pflicht (**vorhanden**) | heute | Kernel |
| Reporting-Rahmen + Renderer | Pflicht | J2–3 | Document, DecisionRule |
| Metrolog. Ressourcen (Prüfmittel/Kalibrierung) | Optional (akkr.-nah) | J3–5 | TraceabilityLink |
| Referenzmaterial/CRM-Verwaltung | Optional | J3–5 | MeasuredValue |
| SPC | Optional | J4–6 | Statistik-Vertrag |
| MSA | Optional | J5–7 | Statistik-Vertrag |
| Ringversuch/PT | Optional | J5–7 | Statistik-Vertrag |
| Risikomanagement / Entscheidungsregeln | Optional | J5–8 | DecisionRule |
| Kundenmanagement (CRM) | Optional | J5–8 | Core |
| LIMS-Funktionen (Proben/Aufträge/Logistik) | Zukünftig | J6–10 | Core + Integration |
| Geräteanbindung/IoT · QM-Doku · KI-Assistenz | Zukünftig (Slots) | J7–10 | Adapter/ACL |

**Erweiterungsgarantie:** Neue Fachgebiete docken an den Core und reservierte
Slots an, ohne Bestandsmodule grundlegend umzubauen — die Aufnahmekriterien
(§8.5), Anti-Erosions-Regeln (§8.6) und versionierten Verträge (§8.12) sichern
das verbindlich ab.

## 9. Multi-User- & Enterprise-Fähigkeit (von Beginn an vorgesehen)

- **Mandantenfähigkeit:** `Tenant`/`Laboratory` als oberste Isolationsgrenze;
  jeder Datensatz trägt eine TenantRef (Kern). Einzelplatz = Mandant „1".
- **Identität & Zugriff:** rollenbasiert (RBAC), gekoppelt an **Kompetenzen/
  Befugnisse** (D1) — z. B. „freigeben" nur mit gültiger Verfahrensbefugnis;
  später SSO/OIDC, SCIM-Provisionierung.
- **Workflow & Vier-Augen-Prinzip:** Erfassen → Prüfen → Freigeben als
  Zustandsmodell (D7); Records werden mit Freigabe unveränderlich.
- **Nebenläufigkeit:** optimistische Sperren über `RecordVersion`; klare
  Konfliktauflösung; Entwürfe vs. freigegebene Stände getrennt.
- **Skalierung:** zustandsarme Application-Schicht; rechenintensive Engines
  horizontal skalierbar; MC/PT als asynchrone Jobs (Status/Cancel-Vertrag, vgl.
  `docs/19`).
- **Integration (Enterprise):** Kontrakte für LIMS/ELN, Geräteanbindung,
  e-Records — als Adapter, ohne den Domänenkern zu verbiegen.

---

## 10. Audit-Trail, Versionierung, Nachvollziehbarkeit (Querschnitt, ab Tag 1)

- **Append-only Audit-Trail** (`AuditEnvelope`): wer/wann/was/vorher-nachher/
  Grund — für jede freigaberelevante Aktion; nie löschend, nur ergänzend.
- **Record-Versionierung:** jede freigegebene Entität ist versioniert; Korrekturen
  erzeugen neue Versionen mit Begründung; alte Versionen bleiben zitierbar.
- **Berechnungs-Provenienz/Reproduzierbarkeit:** Ergebnis = f(Eingaben,
  Verfahrensversion, Methode, Seed). Der bestehende Trace/Explain + Seed-Prinzip
  wird zum Plattformstandard für *alle* Rechenkerne (GUF, MC, SPC, MSA, PT).
- **Unveränderliche Ausgaben:** freigegebene Berichte/Scheine als signierte,
  gehashte `Document`-Records; Neuausgabe = neue Version mit Verweis.
- **Zeitliche Gültigkeit:** Kalibrierungen, Befugnisse, Verfahrensversionen tragen
  Gültigkeitsfenster; Auswertungen binden den am Messtag gültigen Stand.
- **Elektronische Records/Signaturen:** Architektur sieht Signatur/Verantwortungs-
  zuordnung vor (17025-Records; perspektivisch 21 CFR Part 11-nahe Anforderungen).

Konsequenz: Nachvollziehbarkeit ist **kein nachträgliches Logging**, sondern in
Kern (§6) und Aggregat-Invarianten (§4) verankert.

---

## 11. Umsetzungs-Wellen (fachliche Reihenfolge, 5–10 Jahre)

| Welle | Fachlicher Schwerpunkt | Baut auf |
| --- | --- | --- |
| **W1 — Governance-Fundament** | Audit-Trail, Versionierung, Identität/Mandant, Records-Status — als Querschnitt nachrüsten, *bevor* die Domänen wachsen | Workspace, bestehende Stores |
| **W2 — Methode & Verfahren** | `Method` versioniert + `MethodValidation`; Messung bindet Verfahrensversion | D3 (vorhanden) |
| **W3 — Ressourcen & Rückführbarkeit** | `Instrument`, `Calibration`, `ReferenceMaterial`, TraceabilityLink | Kern §6 |
| **W4 — Berichte & Konformität** | Prüfbericht/Kalibrierschein als unveränderliche Records + Decision Rule | Export (vorhanden) |
| **W5 — Qualitätslenkung** | SPC (Regelkarten), MSA (Gage R&R) | Statistik-Engines |
| **W6 — Ringversuch/PT** | ISO-13528-Auswertung, Leistungsbewertung | Engines, Berichte |
| **W7 — Enterprise** | Server/Web-Client, SSO, Workflow-Freigabe, Integrationen | §7.3 Stufe 2/3 |

Jede Welle ist additiv, vertragsversioniert und liefert eigenständigen Nutzen;
der gemeinsame Kern (§6) wird *zuerst* stabilisiert, dann wiederverwendet.

---

## 12. Risiken, Leitplanken & Nicht-Ziele

**Risiken/Leitplanken**
- **Kern-Erosion:** Wenn Domänen eigene „Wert±U"-Modelle bauen, zerfällt die
  Plattform → §6 ist verbindlich und review-pflichtig.
- **Audit als Nachgedanke:** teuer nachrüstbar → W1 zuerst.
- **Verfrühte Microservices:** Topologie folgt Last/Org, nicht Mode (§7.3).
- **Norm-Drift:** Norm-/Verfahrensbezüge als versionierte Daten, nicht im Code.
- **Reproduzierbarkeit:** kein Rechenkern ohne Trace + (bei Stochastik) Seed.

**Nicht-Ziele dieses Entwurfs**
- Keine Implementierung, keine Klassen, keine DB-Schemata, keine Technologie-/
  Framework-Wahl.
- Kein Ersatz vorhandener, korrekter Rechenkerne (Top-down/GUM/MC bleiben).
- Keine UI-/Bedienkonzepte (separat, vgl. `docs/14`/`docs/17`).

---

*Dieser Entwurf ist die fachliche Grundlage; konkrete Spezifikationen je Welle
(Aggregat-Details, Verträge, Tests) entstehen als eigene Folgedokumente analog
`docs/19` (GUM/MC) — jeweils erst Spezifikation, dann Implementierung.*
