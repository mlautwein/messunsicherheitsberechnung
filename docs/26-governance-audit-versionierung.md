# Governance, Audit-Trail & Versionierung — Compliance-Fundament

> Status: **Facharchitektur (Governance-Fundament).** Keine Implementierung,
> keine Technologie, keine Datenbank. Definiert das verbindliche Governance- und
> Compliance-Fundament der Zielplattform (Modul **M-GOV**, `docs/25` Kap. 12),
> das alle Fachmodule durchdringt.

Bezug: [`docs/23-zielarchitektur-laborplattform.md`](./23-zielarchitektur-laborplattform.md)
(§9 Multi-User, §10 Audit/Versionierung/Reproduzierbarkeit, Kernel §6),
[`docs/24-normen-und-verfahrenslandkarte.md`](./24-normen-und-verfahrenslandkarte.md),
[`docs/25-funktionsumfang-und-modulmasterplan.md`](./25-funktionsumfang-und-modulmasterplan.md).

> **Leitsatz:** Governance ist **Architektur, kein Feature** — von Tag 1
> verankert, nicht nachgerüstet.

---

## 1. Governance-Ziele

- **Lückenlose Nachvollziehbarkeit** jeder freigaberelevanten Aktion (wer, wann,
  was, warum, vorher/nachher).
- **Unveränderlichkeit freigegebener Records** — Korrektur nur über neue Version,
  nie durch Überschreiben.
- **Reproduzierbarkeit** jeder Berechnung aus Eingaben + Versionen + Seed.
- **Klare Verantwortlichkeiten** und durchgesetztes **Vier-Augen-Prinzip**.
- **Mandantenisolation** und rollen-/befugnisbasierter Zugriff.
- **Compliance by design** (ISO 17025, ILAC, EURACHEM; Part-11-Nähe; ALCOA+).
- **Auditierbarkeit auf Knopfdruck** — jederzeit rekonstruierbarer Nachweis.

Governance ist ein **Querschnittsmodul**: jedes Aggregat aller Domänen (D1–D8)
erzeugt Audit-Trail und Versionen über denselben Kern (`docs/23` §6/§10).

---

## 2. Audit-Trail-Modell

- **Append-only:** Einträge werden nur ergänzt, **nie geändert oder gelöscht**.
- **Manipulationssicher (tamper-evident):** Einträge sind verkettet/integritäts-
  gesichert (konzeptionell Hash-Kette), sodass nachträgliche Eingriffe erkennbar
  sind — ohne Technologiefestlegung.
- **Inhalt je Eintrag:** Akteur (authentifizierte Identität), vertrauenswürdiger
  Zeitstempel, Aktion, betroffenes Objekt **+ Version**, Vorher/Nachher, **Grund/
  Begründung**, Kontext (Mandant, Modul, Vertragsversion).
- **Erfasste Aktionen:** Anlegen, Ändern, Prüfen, Freigeben, Signieren, Export/
  Berichtsausgabe, Deaktivieren, Konfigurations-/Lizenzänderung.
- **Abgrenzung:** Der fachliche Audit-Trail (Governance) ist getrennt von
  technischen Betriebslogs; Zugriff auf sensible Daten kann zusätzlich
  protokolliert werden.

---

## 3. Versionierungsmodell

- Jede freigaberelevante Entität ist **versioniert**; freigegebene Versionen sind
  **unveränderlich**.
- **Zustände:** Entwurf (änderbar) → Geprüft → Freigegeben (immutabel) →
  ggf. Zurückgezogen/Ersetzt.
- **Versionsgraph:** Nachfolge-/Ersetzungsbeziehungen (supersedes), alte Versionen
  bleiben **zitierbar**.
- **Zeitliche Gültigkeit:** gültig-von/bis je Version (Verfahren, Kalibrierung,
  Befugnis, Norm-Stand).
- **Versionsbindende Querverweise:** ein Bericht verweist auf **exakt** die
  Daten-/Methodenversionen, die galten — spätere Änderungen brechen historische
  Records nie.
- Snapshot- vs. Delta-Sicht ist eine spätere Umsetzungsfrage, kein Fachmodell.

---

## 4. Review- & Freigabeworkflows

- **Zustandsmodell:** Erfassen → Prüfen → Freigeben (→ Zurückziehen/Ersetzen).
- **Vier-Augen-Prinzip / Funktionstrennung:** Ersteller ≠ Prüfer ≠ Freigeber
  (konfigurierbare Separation of Duties).
- **Befugnis-Tor:** Prüfen/Freigeben nur durch **kompetente, befugte** Personen
  (Kompetenz je Verfahren, D1).
- **Review-Entscheid als Record:** angenommen/abgelehnt + Begründung + Identität +
  Zeit; jede Ablehnung führt zur überarbeiteten Version.
- **Re-Review bei Änderung:** relevante Änderungen setzen Freigaben zurück.
- Mehrstufige Freigaben (z. B. fachlich + QM) optional konfigurierbar.

---

## 5. Elektronische Signaturen

- **Bedeutung gebunden:** jede Signatur trägt eine **Intention** (Autorschaft,
  Prüfung, Freigabe) und ist an **Identität + Record-Version + Zweck + Zeit**
  gebunden (Nichtabstreitbarkeit).
- **Signatur-Manifest:** wer hat was, warum, wann signiert — als Teil des Records.
- **Part-11-nahe Eigenschaften:** eindeutig einer Person zugeordnet, nicht
  wiederverwendbar/übertragbar, fest mit dem Record verknüpft, mit Name/Datum/
  Bedeutung.
- **Signatur ↔ Krypto:** die Architektur erlaubt kryptografische Bindung
  (Digitalsignatur), **schreibt aber keine Technologie vor**.
- Signierte Records sind unveränderlich; Neuausgabe = neue, neu signierte Version.

---

## 6. Reproduzierbarkeit von Berechnungen

- **Ergebnis = f(Eingaben, Verfahrensversion, Engine-/Vertragsversion,
  Rundungseinstellung, Seed).**
- **Deterministische Kerne:** Monte-Carlo nur mit **dokumentiertem Seed**
  (JCGM 101); gleiche Eingaben ⇒ identisches Ergebnis.
- **Vollständige Rechen-Provenienz:** Trace/Explain (bereits vorhanden) wird zum
  Plattformstandard für **alle** Kerne (GUF, MC, künftig SPC/MSA/PT/Decision-Rule).
- **Festgehalten/„gepinnt":** Eingangsdatenversion, Verfahren/Profil-Version,
  Engine-/Vertragsversion, Rundung, Seed.
- Reproduzierbarkeit ist eine **Invariante** (Aggregat-Regel), kein nachträgliches
  Log.

---

## 7. Änderungsmanagement

- **Kontrollierte Änderung** von Verfahren, Profilen, Stammdaten, Konfigurationen
  und Modulversionen: Änderungsantrag → Auswirkungsanalyse → Prüfung → Freigabe →
  Inkrafttreten (effective-from).
- **Norm-/Methodenrevisionen** werden als neue Versionen geführt; **bestehende
  Records bleiben** an die alte Version gebunden.
- **Konfigurations-/Lizenzänderungen** sind auditierbar (welches Modul war wann
  aktiv — relevant für Berichtsherkunft).
- **Re-Validierung** wird bei relevanten Änderungen ausgelöst (Verknüpfung zu
  M-METH).

---

## 8. Rollen & Befugnisse

- **RBAC + fachliche Befugnis (Kompetenz, D1):** Rolle erlaubt *technisch*,
  Befugnis erlaubt *fachlich* (z. B. Freigabe nur mit gültiger Verfahrensbefugnis).
- **Beispielrollen (abstrakt):** Erfasser · Prüfer · Freigeber · QM/Beauftragte ·
  Auditor (read-only) · Administrator · Kunde (eingeschränkt).
- **Funktionstrennung & Least Privilege**; keine Aktion ohne **authentifizierte
  Identität**.
- Rollen-/Befugniszuweisungen sind **zeitlich befristet und auditierbar**.

| Rolle | Darf typischerweise | Funktionstrennung |
| --- | --- | --- |
| Erfasser | Entwürfe anlegen/ändern | ≠ Prüfer/Freigeber |
| Prüfer | prüfen, Mängel zurückweisen | ≠ Ersteller |
| Freigeber | freigeben/signieren | ≠ Prüfer (konfigurierbar) |
| QM | Workflows/Regeln/Risiken verwalten | Aufsicht |
| Auditor | alles lesen, nichts ändern | strikt read-only |
| Administrator | Identität/Mandant/Lizenz | nicht fachlich freigabeberechtigt |

---

## 9. Mandantenmodell

- **Mandant (= Laboratory) ist die oberste Isolationsgrenze**; jeder Record trägt
  eine **TenantRef** (Kern §6).
- **Einzelplatz/Desktop = Mandant „1"** — gleiche Architektur, keine Sonderlogik.
- **Isolation** von Daten, Identität, Audit-Trail und Lizenzierung **je Mandant**;
  Cross-Tenant-Zugriff verboten (Ausnahme Plattform-Admin, voll auditiert).
- **Mehrstandort** innerhalb eines Mandanten möglich.
- Mandantenfähigkeit ist **Architektur von Beginn an** und skaliert zu
  Enterprise/Cloud (`docs/23` §9, M-ENT).

---

## 10. Compliance-Anforderungen

| Rahmen | Governance-Bezug |
| --- | --- |
| **ISO/IEC 17025** | Lenkung von Aufzeichnungen, technische Records, Reviews, Rückführbarkeit, Unparteilichkeit, Berichtsausgabe |
| **ILAC** (P10, G8) | Rückführbarkeitsnachweis; Entscheidungsregel- und Konformitäts-Records |
| **EURACHEM/CITAC** | Dokumentations-/Validierungsnachweise, Qualität analytischer Messungen |
| **21 CFR Part 11 (nah)** | elektronische Records + Signaturen, Audit-Trails, Zugriffskontrolle, Systemvalidierung — Architektur ist **„Part-11-ready"**, ohne es zu erzwingen |
| **ALCOA+** | siehe Mapping unten |

**ALCOA+-Mapping (Datenintegritätsprinzipien):**

| Prinzip | Bedeutung | Mechanismus in der Plattform |
| --- | --- | --- |
| **A**ttributable | zuordenbar | Identität + Audit-Trail (§2) |
| **L**egible | lesbar/dauerhaft | versionierte, lesbare Records (§3, §11) |
| **C**ontemporaneous | zeitnah | vertrauenswürdiger Zeitstempel (§2) |
| **O**riginal | Original | unveränderliche Records, Provenienz (§3, §13) |
| **A**ccurate | korrekt | Reproduzierbarkeit, Validierung (§6) |
| **+ C**omplete | vollständig | lückenloser Trail, keine stillen Lücken (§2) |
| **+ C**onsistent | konsistent | versionsbindende Querverweise (§3) |
| **+ E**nduring | beständig | Langzeitarchivierung (§11) |
| **+ A**vailable | verfügbar | Auditzugriff, DR (§12, §14) |

---

## 11. Langzeitarchivierung

- **Aufbewahrungsfristen** je Recordtyp gemäß Akkreditierungs-/regulatorischen
  Vorgaben (oft Jahre bis Jahrzehnte).
- Records bleiben über die Frist **lesbar und auffindbar**; Format-Langlebigkeit
  (selbstbeschreibend/archivtauglich) als Prinzip, ohne Technologiewahl.
- **Integritätsgesicherte Archive** (Hash-Verifikation); Audit-Trail und
  Signaturen werden **mit** dem Record archiviert.
- **Aussonderung** nur nach Fristablauf, kontrolliert und protokolliert.

---

## 12. Disaster Recovery

- **Kein einzelner Punkt unwiederbringlichen Verlusts** als Architekturprinzip.
- **Fachliche Ziele** (RPO/RTO) je Mandant/Recordtyp definiert — keine
  Technologievorgabe.
- **Integritätsprüfung bei Wiederherstellung**; Restore darf Unveränderlichkeit/
  Audit nicht kompromittieren.
- **Geo-Redundanz** für Enterprise/Cloud (M-ENT); Geschäftskontinuität für den
  akkreditierten Betrieb.

---

## 13. Datenintegrität

- **Durchgängige Integrität:** keine stillen Änderungen; Manipulationsnachweis
  (Verkettung/Hash, konzeptionell).
- **Referentielle Integrität** über versionierte Querverweise (kein „dangling"
  auf geänderte Stände).
- **Rechen-Integrität** über Reproduzierbarkeit (§6).
- **Import-Integrität:** externe Daten werden an der Grenze (Anti-Corruption-Layer,
  M-INT) validiert und mit Provenienz versehen.
- **Erkennung & Alarmierung** bei Integritätsverletzung; ALCOA+ wird damit erfüllt.

---

## 14. Nachweisführung gegenüber Auditoren

- **Auditor-Rolle:** voller Lesezugriff inkl. Trail/Versionen, **keine** Änderung.
- **Rekonstruktion auf Anfrage:** „Wie ist dieser Bericht entstanden?" →
  Verfahrensversion, Eingaben, Rechen-Trace + Seed, Reviews, Signaturen,
  **Kalibriergültigkeit am Messtag**, verwendetes RM, Entscheidungsregel.
- **Zeitreise-Sichten:** Zustand „wie am Datum X".
- **Evidenz-Pakete:** audit-fertige Zusammenstellung (Record + Trail + Signaturen +
  Provenienz) exportierbar.
- **Nachweisbar:** Funktionstrennung, Kompetenz/Befugnis, Rückführbarkeit,
  Unveränderlichkeit.

---

## 15. Governance-Reifegradmodell (Stufe 1–5)

| Stufe | Bezeichnung | Kennzeichen | Plattformbezug |
| --- | --- | --- | --- |
| **1** | Initial / Ad-hoc | Records vorhanden, manuell; kein systematischer Trail | — |
| **2** | Verwaltet | Audit-Trail + Versionierung vorhanden; Reviews manuell; Rechen-Trace/Seed (Bausteine vorhanden) | **heutiger Stand (Richtung 3)** |
| **3** | Definiert | erzwungene Review-/Freigabe-Workflows, Rollen/Befugnisse, unveränderliche freigegebene Records, Reproduzierbarkeit | **Akkreditierungs-Baseline** (`docs/23` W1) |
| **4** | Quantitativ gesteuert | elektronische Signaturen, Manipulationsnachweis, Engine-/Seed-Pinning, Aufbewahrung/Archiv, Mandantenfähigkeit, Governance-Kennzahlen | Ziel J3–5 |
| **5** | Optimierend | Part-11-ready, kontinuierliche Integritätsprüfung, automatisierte Evidenz-Pakete, geo-redundante DR, vollständige ALCOA+-Zusicherung, Audit-on-demand-Rekonstruktion | Ziel J5–10 |

**Zielkorridor:** **Stufe 3** ist die verbindliche Akkreditierungs-Baseline (zuerst
umzusetzen, `docs/23` Welle 1); **Stufe 4/5** folgen mit Enterprise/Cloud (M-ENT).

---

## 16. Nicht-Ziele

- Keine Implementierung, keine Technologie-/Produktwahl, keine Datenbankschemata.
- Keine konkreten Klassen — nur fachliches Governance-Modell.
- Konkrete Aufbewahrungsfristen, RPO/RTO und Signaturverfahren werden je
  Mandant/Sektor als **Konfiguration/Policy** festgelegt, nicht hier verdrahtet.
