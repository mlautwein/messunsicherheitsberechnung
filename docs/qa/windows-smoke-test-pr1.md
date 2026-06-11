# Windows Smoke-Test — PR #1 (RC-Build)

> Manuelle Validierung des CI-Artefakts auf einem **echten Windows-x64-System**.
> Kein Code Signing → Windows SmartScreen/Defender kann warnen (erwartet).
> Dieses Dokument ist eine QA-Checkliste (keine Codeänderung, nicht committet).

| Feld | Wert |
|---|---|
| PR | https://github.com/mlautwein/Messunsicherheit/pull/1 |
| CI-Run | https://github.com/mlautwein/Messunsicherheit/actions/runs/27368746593 |
| Artefakt | `messunsicherheit-windows-x64` (~81 MB, Retention 14 Tage → verfügbar bis ~2026-06-25) |
| Version | Messunsicherheit 0.1.0 (x64) |
| Tester | __________________ |
| Datum | __________________ |
| Windows-Version | __________________ (z. B. Win 11 23H2, x64) |
| Benutzerkonto | __________________ (☐ Standardbenutzer / ☐ Administrator) |
| Installer-Wahl | ☐ NSIS-Setup (`...-setup.exe`, per-user)  ☐ MSI (`..._en-US.msi`, per-machine) |

---

## 1. Artefakt herunterladen

**Quelle:** Run `27368746593` → Reiter **Artifacts** → `messunsicherheit-windows-x64`.

**Variante A — Browser (GitHub UI):**
1. https://github.com/mlautwein/Messunsicherheit/actions/runs/27368746593 öffnen.
2. Unten unter **Artifacts** `messunsicherheit-windows-x64` anklicken → ZIP wird geladen.
3. ZIP entpacken. Inhalt:
   - `Messunsicherheit_0.1.0_x64_en-US.msi` (MSI / WiX)
   - `Messunsicherheit_0.1.0_x64-setup.exe` (NSIS-Setup)

**Variante B — GitHub CLI (auf dem Windows-Rechner):**
```powershell
gh run download 27368746593 -n messunsicherheit-windows-x64 -D .\smoke
dir .\smoke
```

**Vorbereitung Beispielprojekt (für Schritt „Projekt laden"):**
Das Beispielprojekt ist **nicht** im Installer enthalten. Separat aus dem PR-Branch holen:
```powershell
gh api repos/mlautwein/Messunsicherheit/contents/samples/projects/example-project.json?ref=feature/engine-api-contract `
  --jq .content | % { [Text.Encoding]::UTF8.GetString([Convert]::FromBase64String($_)) } > .\example-project.json
```
*(Alternativ: Datei `samples/projects/example-project.json` im Branch über die GitHub-UI als Raw speichern. Oder den Schritt durch „Neues Projekt" via Wizard ersetzen.)*

**Empfehlung:** Für den Adminrechte-Check (Schritt 14) das **NSIS-Setup** als **Standardbenutzer** verwenden — es installiert per-user nach `%LOCALAPPDATA%\Messunsicherheit\` ohne UAC. Die **MSI** installiert per-machine nach `C:\Program Files\Messunsicherheit\` und löst i. d. R. eine **UAC-Abfrage** aus.

---

## 2. Smoke-Test-Checkliste

Pro Schritt: **erwartetes Ergebnis** lesen, **Beobachtung** eintragen, **Status** ankreuzen.

| # | Schritt | Erwartetes Ergebnis | Beobachtung (ausfüllen) | Status |
|---|---|---|---|---|
| 1 | **Installieren** (MSI installieren **oder** NSIS-Setup ausführen) | Installer läuft durch, legt App + Startmenü-Eintrag „Messunsicherheit" an. SmartScreen-Warnung wg. fehlender Signatur ist zulässig → „Trotzdem ausführen". | | ☐ bestanden ☐ fehlgeschlagen |
| 2 | **App starten** | Fenster „Messunsicherheit" öffnet (≈1280×840), Shell mit Navigation/Bereichen sichtbar, kein Absturz, keine leere/weiße Seite. | | ☐ bestanden ☐ fehlgeschlagen |
| 3 | **Engine-Status prüfen** | Status-Badge zeigt **„Engine verbunden"** (grün) innerhalb weniger Sekunden. Nicht dauerhaft „Verbindung wird hergestellt …" oder „Engine getrennt". (Sidecar lauscht auf 127.0.0.1:5217.) | | ☐ bestanden ☐ fehlgeschlagen |
| 4 | **Projekt laden** | Im Bereich Projekt „Durchsuchen …" → `example-project.json` wählen (oder Pfad ins Feld „Projektpfad" eintragen) → „Laden". Karte „Geladenes Projekt" zeigt die Projekt-Metadaten, **keine** Fehlermeldung. | | ☐ bestanden ☐ fehlgeschlagen |
| 5 | **Berechnung ausführen** | Berechnung starten → Messergebnis inkl. erweiterter Unsicherheit wird angezeigt, kein Transportfehler. Etwaige Domain-Warnungen erscheinen als Hinweis (kein Crash). | | ☐ bestanden ☐ fehlgeschlagen |
| 6 | **Rechenweg anzeigen** | Rechenweg-/Explain-Ansicht öffnen → schrittweiser Rechenweg (verbatim aus der Engine) wird gerendert, Inhalt nicht leer. | | ☐ bestanden ☐ fehlgeschlagen |
| 7 | **PDF exportieren** | Report-Export, Format **PDF**, Zielpfad wählen → Export erfolgreich, Datei am Zielpfad vorhanden und als gültiges PDF zu öffnen. | | ☐ bestanden ☐ fehlgeschlagen |
| 8 | **JSON exportieren** | Format **JSON** → Export erfolgreich, Datei vorhanden, valides JSON (öffnet im Editor ohne Parsefehler). | | ☐ bestanden ☐ fehlgeschlagen |
| 9 | **CSV exportieren** | Format **CSV** → Export erfolgreich, Datei vorhanden, in Tabellenkalkulation/Editor lesbar. | | ☐ bestanden ☐ fehlgeschlagen |
| 10 | **Referenzvalidierung ausführen** | Validierungsbereich → Validierung starten → läuft ohne Transportfehler durch, **Gesamtstatus**-Badge erscheint (z. B. Passed/Failed/Invalid), Referenz-Detailergebnisse werden gelistet. Beobachteten Gesamtstatus notieren. | | ☐ bestanden ☐ fehlgeschlagen |
| 11 | **Projekt speichern** | Zielpfad bestätigen/wählen → Speichern → Datei auf Datenträger vorhanden, „ungespeichert"-Indikator verschwindet (gespeichert-Bestätigung). | | ☐ bestanden ☐ fehlgeschlagen |
| 12 | **App schließen** | Fenster schließt sauber, kein Hänger, kein Fehlerdialog. | | ☐ bestanden ☐ fehlgeschlagen |
| 13 | **Kein engine-host-Prozess übrig** | Nach dem Schließen in PowerShell: `Get-Process \| ? { $_.ProcessName -like 'engine-host*' }` → **keine** Ausgabe (leer). Auch `Get-Process \| ? { $_.ProcessName -like '*Messunsicherheit*' }` sollte leer sein. | | ☐ bestanden ☐ fehlgeschlagen |
| 14 | **Keine Adminrechte nötig** | Gesamter Ablauf (Installation + Nutzung) als **Standardbenutzer ohne UAC-Elevation** möglich — gilt für das **NSIS-Setup (per-user)**. Falls MSI/per-machine gewählt: UAC-Abfrage hier dokumentieren. | | ☐ bestanden ☐ fehlgeschlagen |

---

## 3. Ergebnis

| | |
|---|---|
| Schritte gesamt | 14 |
| bestanden | ____ |
| fehlgeschlagen | ____ |
| Gesamturteil | ☐ RC tauglich  ☐ nicht tauglich |

**Beobachteter Validierungs-Gesamtstatus (Schritt 10):** __________________

**Notizen / Auffälligkeiten (z. B. SmartScreen-Text, Fehlermeldungen, Pfade):**

```
__________________________________________________________________
__________________________________________________________________
__________________________________________________________________
```

**Rückmeldung an das Team:** Ergebnis (ausgefülltes Dokument oder Tabelle) als Kommentar an PR #1 bzw. an den Entwickler zurückmelden.
