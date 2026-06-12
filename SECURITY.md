# Sicherheitsrichtlinien

Messunsicherheit ist eine sicherheitskritische Laboranwendung. Diese Richtlinien regeln, wie wir Sicherheit und Vertrauenswürdigkeit handhaben.

---

## Sicherheitsprinzipien

### Datenschutz und Lokale Speicherung

- **Keine Telemetrie**: Die Anwendung sendet keine Nutzungsdaten, Berechnungen oder Projekninformationen nach außen
- **Keine Cloud-Abhängigkeit**: Alle Daten werden lokal in AppData oder neben der EXE gespeichert
- **Keine Internet-Verbindung erforderlich**: Die Anwendung läuft vollständig offline
- **Lokale Konfiguration**: Profile, Formeln und Konstanten sind externe Dateien, nicht hart codiert

### Auditierbarkeit und Nachvollziehbarkeit

- **Strukturierte Audit-Trails**: Jede Berechnung erzeugt einen vollständigen Rechenweg mit Quellenverweisen
- **Profil-Snapshots**: Jeder Bericht enthält eine Kopie des verwendeten Berechnungsprofils
- **Deterministische Serialisierung**: Mehrfache Berechnungen mit identischen Eingaben erzeugen identische Ausgaben
- **UTC-Zeitstempel**: Alle Zeitangaben sind in UTC, nicht lokalisiert
- **Keine stille Einheitenumrechnung**: Fehlerhafte Einheiten führen zu Warnungen, nicht zu automatischen Konversionen

### Validierung und Fehlerbehandlung

- **Keine geschützten Normtexte**: Die Anwendung kopiert keine lizenzierten DIN-/ISO-Texte
- **Explizite Fehlerbehandlung**: Validierungsfehler sind strukturiert und dokumentiert, nicht stillschweigend
- **Warnungen sind sichtbar**: Alle Plausibilitätsprüfungen werden im Audit-Trail und Bericht angezeigt
- **Schema-Validierung**: Eingabedaten werden gegen JSON-Schemas validiert

---

## Sicherheit bei der Entwicklung

### Code-Anforderungen

1. **Keine hardcodierten Secrets**
   - Keine API-Schlüssel, Passwörter oder persönlichen Daten im Code
   - Nutzung von `secrets.json` für lokale Entwicklung (nicht ins Repo)

2. **Abhängigkeitsverwaltung**
   - Regelmäßige Updates von .NET, NuGet-Paketen und Avalonia
   - Überwachung auf Sicherheitsvulnerabilities
   - Justificationierte Pinning nur bei kritischen Versionsabhängigkeiten

3. **Keine Daten-Exfiltration**
   - Keine unautorisierte Netzwerk-Kommunikation
   - Keine Zweitdatei-Speicherung (außer konfiguriert)
   - Keine Puffer-Überläufe oder Memory-Exploits in C#-Code (Laufzeit-Check)

### Code Review Checkliste

- [ ] Keine new() Instanziierung von Netzwerkkomponenten ohne Genehmigung
- [ ] Keine HttpClient-Aufrufe ohne explizite Konfiguration
- [ ] Keine File I/O außerhalb konfigurierter Verzeichnisse
- [ ] Keine SQL-Injection (Verwendung von ORM oder parametrisierte Queries)
- [ ] Keine Log-Injection mit Benutzerdaten
- [ ] Keine ungesicherten Deserialisierung (NewtonSoft/System.Text.Json mit Type-Validierung)

---

## Bekannte offene Alerts

### `glib < 0.20.0` (GHSA-wrw7-89jp-8q8g, medium) — Tauri/Linux-Toolkit

Dependabot meldet eine `Iterator`/`DoubleEndedIterator`-Unsoundness in `glib::VariantStrIter`.
**Aktueller Status**: offen, akzeptiert.

**Begründung**:
- Der Fix ist erst in `glib 0.20.0` verfügbar.
- `glib 0.20` ist im aktuellen Tauri-2.x-Ökosystem nicht erreichbar — `tauri 2.11.x`
  linkt weiterhin gegen `gtk 0.18`, das `glib ^0.18` fordert. Ein Fix würde
  einen Tauri-2 → Tauri-3 Major-Bump inklusive `wry`/`tao`-API-Breaking-Changes
  erfordern.
- **Linux ist aktuell kein Build-Target** der Anwendung (Targets: macOS, Windows).
  Damit ist die Exposition theoretisch, nicht praktisch.
- Sobald Linux als offizielles Ziel dazukommt, wird der Tauri-3-Sprung mit
  dem glib-Fix im selben Release nachgeholt.

**Dependabot-Handling**: `.github/dependabot.yml` ignoriert den glib-Alert, damit
keine monatlichen No-Op-PRs entstehen. Der Alert bleibt im Dependabot-Dashboard
sichtbar und wird beim Tauri-3-Migration re-evaluiert.

### Private Disclosure Policy

Wenn Sie eine Sicherheitslücke entdecken:

1. **Melden Sie sie NICHT öffentlich** (kein GitHub Issue, kein Discord, kein Tweet)
2. **Senden Sie eine E-Mail** an den Projektmaintainer mit:
   - Detaillierte Beschreibung der Lücke
   - Schritte zur Reproduktion
   - Potenzielle Auswirkungen
   - Vorgeschlagene Patch (falls vorhanden)

3. **Erwartete Antwort**: Innerhalb von 48 Stunden

4. **Zeitrahmen**:
   - **Kritische Lücken**: Patch innerhalb von 7 Tagen
   - **Hohe Lücken**: Patch innerhalb von 14 Tagen
   - **Mittlere Lücken**: Patch in nächstem Release
   - **Niedrige Lücken**: Backlog

5. **Veröffentlichung**: Nach dem Patch wird CVE angefordert und veröffentlicht

### Security Advisory

Nach dem Patch wird ein GitHub Security Advisory erstellt mit:
- CVE-Nummer
- Betroffene Versionen
- Ausweichmaßnahmen (sofern verfügbar)
- Fix-Version
- Link zum Patch

---

## Vertrauenskette

### Vertrauen in Abhängigkeiten

- Wir verwenden nur vertrauenswürdige, weit verbreitete Pakete
- Verdächtige oder stillgelegte Pakete werden regelmäßig überprüft und aktualisiert
- Pinning wird dokumentiert und begründet

### Vertrauen in Binaries

- Portable Windows-Releases werden mit GitHub Actions auf `windows-latest` gebaut
- SHA-256-Hashes sind in den Release-Notes dokumentiert
- Zukünftig: Code Signing mit Zertifikat (Roadmap)

---

## Compliance und Standards

### Normen und Referenzen

- **ISO 11352:2025**: Messunsicherheit in der analytischen Laboratorien
- **Nordtest TR 537**: Praxisorientiertes Handbu for für Umweltlaboratorien
- **NIST SP 800-171 (Auszüge)**: Richtlinien für Labordaten-Integrität (wo anwendbar)

### Daten-Integrität

Die Anwendung erfüllt typische Anforderungen für regulierte Laboratorien:

- **Audit Trail**: Jede Berechnung ist auditierbar und nachvollziehbar
- **Reproduzierbarkeit**: Identische Eingaben → Identische Outputs
- **Profil-Snapshots**: Verwendete Formeln und Konstanten sind dokumentiert
- **Lokale Speicherung**: Keine externe Abhängigkeit für Daten-Verfügbarkeit

---

## Sicherheits-Roadmap

### Geplant

- [ ] Code Signing für Windows-Releases
- [ ] SBOM (Software Bill of Materials) in Releases
- [ ] Regelmäßige SAST (Static Application Security Testing)
- [ ] Dependency Scanning mit Dependabot
- [ ] Security Policy im README

### Auf der Roadmap

- [ ] Optionales Passwording für Projects
- [ ] Verschlüsselung lokaler Daten (AES-256)
- [ ] Zwei-Faktor-Authentifizierung (für zukünftige Cloud-Features)

---

## Best Practices für Benutzer

### Sicherer Umgang mit Daten

1. **Backup**: Speichern Sie kritische Projekte an mehreren Orten
2. **Zugriff**: Beschränken Sie den Dateisystem-Zugriff auf vertrauenswürdige Benutzer
3. **Profil-Validierung**: Überprüfen Sie das `iso-11352-2025.json`-Profil vor der Verwendung
4. **Audit-Trails**: Exportieren Sie Berichte regelmäßig für Archivierung

### Sicheres Deployment

1. **Download-Verifizierung**: SHA-256-Hash der EXE gegen Release-Notes vergleichen
2. **Quarantäne**: Testen Sie neue Versionen in einer isolierten Umgebung
3. **Konfiguration**: Profile und Konstanten sollten dokumentiert und reviewed sein
4. **Logging**: Systemadministratoren sollten Zugriffslogs überwachen

---

## Kontakt

Für Sicherheitsfragen oder Meldungen von Lücken kontaktieren Sie:

**Projektmaintainer**: Siehe [README](README.md) oder GitHub-Profil

Alle Sicherheitsmitteilungen werden vertraulich behandelt und dienen der Verbesserung der Anwendung.

---

**Letzte Aktualisierung**: Juni 2026  
**Status**: In aktiver Entwicklung
