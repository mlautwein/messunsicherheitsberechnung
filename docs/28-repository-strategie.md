# Repository-Strategie: Trennung Modul ↔ Plattform

> Status: **Strategie & Vorbereitung — nichts ausgeführt.** Keine
> Repo-Erstellung, kein Push, kein Tag, kein Release, keine destruktiven
> Änderungen. Alle Befehle sind **Vorschläge** und erst **nach ausdrücklicher
> Freigabe** auszuführen.

Ziel: das aktuelle Repository sauber in **zwei langfristig getrennte Linien**
aufteilen — ein fokussiertes Modul-Repo und ein Plattform-Repo.

---

## 1. Ist-Zustand (geprüft)

| Aspekt | Wert |
| --- | --- |
| Aktuelles Repo (lokal) | `/Users/Marius_1/messunsicherheit` |
| Remote (origin) | `https://github.com/mlautwein/Tool-zur-Messunsicherheitsbestimmung.git` |
| Aktueller Branch | `docs/labor-platform-target-architecture` |
| Letzter `main`-Commit | `3af91e5` (Merge PR #24, Monte-Carlo-Welle) |
| `main` lokal ↔ origin | identisch (0/0) |
| `git status` | **nicht clean**: 4 untracked Docs (`docs/24–27`, bewusst nicht committet) |
| Tags | `module-messunsicherheit-v0.1.0` |
| Releases | „Messunsicherheitsberechnung v0.1.0" (Pre-Release) |
| Remote-Branches | `main`, `docs/labor-platform-target-architecture`, `feature/engine-api-contract`, `feature/mvp-initial`, `mlautwein-patch-1`, `release/test`, 3× `dependabot/*` |
| Workflows | `ci.yml`, `deploy.yml` (Home-Server-SSH-Deploy), `release-windows.yml` |
| Secrets | **nur als GitHub-Actions-Secrets** referenziert (`DEPLOY_HOST/USER/PORT/PATH/SSH_KEY`) — **nicht in Repo-Dateien** ⇒ werden von `git clone` **nicht** kopiert |
| Tracked Env-Dateien | `.env.example`, `ui/.env.development`, `ui/.env.production` — **non-secret** (Ports, `127.0.0.1`-Loopback-URL); echtes `.env` ist git-ignoriert |
| Deployment-Artefakte | `deploy/` (Dockerfiles, nginx-Template), `scripts/deploy.sh`, `docker-compose.yml`, `deploy.yml` |
| Plattform-Docs (langfristig) | `docs/23–28` — Plattform-Planung; werden im **Plattform-Repo** versioniert (Docs-PRs #25/#26) und gehören **nicht** ins Modul-Repo |
| Modul-Docs | `docs/01–22`, `gum-vorphase-…`, `rc-validation-…`, `reference-validation-…` — auf `main` |

**Schlüsselbefund:** Die Plattform-Doku (`docs/23–28`) gehört in das **Plattform-
Repo**; beim Modul-Zuschnitt aus `main` wird sie **explizit entfernt** (§7.1). Der
übrige Bereinigungsaufwand ist gering (nur Deploy-Artefakte).

---

## 2. Zielrepositories

**Repo A — `messunsicherheitsberechnung`** (Modul)
- *Zweck:* eigenständiges, fokussiertes Messunsicherheits-Modul.
- *Enthält:* TopDown · GUM/GUF · Monte-Carlo · Unsicherheitsbudget · u(c)-Kurve ·
  Verlauf/Historie · Exportvorschau · Projekt-/Workspace-Grundmodell ·
  Engine/API-Doku (`docs/13`) · Messunsicherheits-/UI-Doku (`docs/01–22`).
- *Nicht enthalten:* Plattform-Zielarchitektur, Modulmasterplan, Normenlandkarte,
  Governance/Enterprise, SPC/MSA/PT-Roadmaps, LIMS-/Enterprise-Konzepte
  (= `docs/23–27`).

**Repo B — `iso17025-laborplattform`** (Plattform)
- *Zweck:* langfristige modulare ISO/IEC-17025-Plattform.
- *Enthält:* alles Aktuelle **+** Plattformarchitektur (`docs/23`) · Normenlandkarte
  (`docs/24`) · Modulmasterplan (`docs/25`) · Governance (`docs/26`) ·
  Statistikstrategie (`docs/27`) · diese Repo-Strategie (`docs/28`) · das
  Messunsicherheitsmodul **als erstes Fachmodul** · spätere Module
  (Methodenvalidierung, SPC, MSA, PT, Kalibrierung, Prüfmittel, RM, Konformität,
  Reporting, Rollen/Rechte, Integrationen).

---

## 3. Trennstrategie — Bewertung

### Option A — aktuelles Repo = **Plattform**, neues Repo = **Modul** *(empfohlen)*
- **Vorteile:** Plattform-Docs (23–28) entstehen ohnehin hier; History/Issues/
  Releases/Tags des Gesamtprojekts bleiben am Plattform-Strang; das fokussierte
  Modul-Repo startet sauber aus `main` ohne Plattform-Ballast.
- **Nachteile:** Plattform-Repo trägt viel Modul-Historie mit (akzeptabel — das
  Modul ist sein erstes Fachmodul); der bestehende Modul-Tag/Release liegt
  zunächst noch im Plattform-Repo (offene Entscheidung §10).
- **Risiken:** gering; rein additiv. Modul-Repo ist Kopie, kein Eingriff ins
  Original.
- **Bereinigungsaufwand:** **minimal** — `main` enthält keine Plattform-Docs
  (23–27); ggf. nur Deploy-Artefakte/wenige plattformlastige Altdocs entfernen.

### Option B — aktuelles Repo = **Modul**, neues Repo = **Plattform**
- **Vorteile:** Modul-Repo behält die volle bisherige History/Releases/Tags
  (inkl. v0.1.0); semantisch „erst Modul, dann Plattform".
- **Nachteile:** Die bereits hier entstandene Plattform-Doku (23–28) müsste **aus
  dem aktuellen Repo entfernt** und ins neue Plattform-Repo verschoben werden →
  **destruktiver** und fehleranfälliger; widerspricht „keine destruktiven
  Änderungen".
- **Risiken:** höher (Entfernen von Plattform-Inhalten, Verschieben offener Doku-
  PRs/Branches).
- **Bereinigungsaufwand:** **hoch** im aktuellen Repo.

**Empfehlung: Option A.** Begründung: niedrigster Aufwand, **keine destruktiven
Eingriffe** ins bestehende Repo, und es passt zum Ist-Zustand (Plattform-Docs
liegen schon hier; Modul-`main` ist bereits sauber).

---

## 4. Modulbauweise — strategische Einordnung

Wie das Messunsicherheitsmodul später in der Plattform genutzt wird (mehrere
Rollen gleichzeitig möglich):

- **Eigenständige Anwendung** (Desktop/Tauri) — heute der Auslieferungsmodus,
  bleibt im Modul-Repo lauffähig.
- **Wiederverwendbarer Rechenkern / Engine-API-Komponente** — die `Engine.Host`-
  HTTP-Verträge (`docs/13`) sind die stabile Grenze, über die die Plattform das
  Modul einbindet (vgl. `docs/23` §8.10 austauschbare Kerne).
- **Eingebettetes Plattform-Modul** — perspektivisch über denselben versionierten
  Modulvertrag.

| Festlegung | Inhalt |
| --- | --- |
| **Modul-Kern** | Domain (UncertaintyCalculator, Formeln/Strategien), Application-UseCases, Engine.Host-API, das UI-Modul (Messung/Budget/Curve/History/Export/Workspace) |
| **Plattform-Schicht** | Governance/Audit, Identität/Mandant, Modul-Registry, Reporting-Rahmen, Orchestrierung anderer Module — **nicht** Teil des Moduls |
| **Stabile Schnittstellen** | Engine-API (`/v1/...`, versioniert, additiv), Schemas/Codegen-Verträge, `MeasuredValue`-Konzept |
| **Teilbare Datenmodelle** | nur der „Metrology Kernel" (`docs/23` §6): Wert±U, Einheit, Verteilung, Provenienz — als Vertrag, nicht als geteilte DB |
| **Nicht direkt koppeln** | Plattform-Governance/Enterprise-Logik nie in den Modul-Kern; Modul kennt keine Plattform-internen Modelle (Kopplung nur über Verträge) |

---

## 5. Technische Vorgehensoptionen

**Variante 1 — vollständige Kopie aus `main` *(empfohlen)***
- Sauberer Single-Branch-Klon von `main`, neuer Remote, minimaler Modul-Zuschnitt,
  Push **nach Freigabe**. Behält die `main`-Historie des Moduls.
- Bewusst **kein** `--mirror`: dadurch werden Dependabot-/Alt-Feature-/`release/
  test`-Branches und fremde Tags **nicht** mitgenommen.

**Variante 2 — `git filter-repo` / History-Reduktion**
- Nur sinnvoll, wenn die Historie bereinigt werden **muss** (z. B. große
  Artefakte/sensible Altstände entfernen). Hier **nicht nötig**.
- *Risiken:* History-Rewrite → alle SHAs ändern sich, irreversibel, leicht
  fehleranfällig; nur mit klarer Begründung.

**Variante 3 — Monorepo mit späterer Extraktion**
- Alles in einem Repo, Modul später extrahieren. *Bewertung:* vorerst **nicht
  empfohlen** — verschiebt die saubere Trennung nur nach hinten; widerspricht dem
  Ziel zweier Linien.

**Variante 4 — Submodule/Subtree**
- Plattform bindet Modul als `git subtree`/`submodule` ein. *Bewertung:*
  **langfristig** interessant (Modul-Repo bleibt Single Source, Plattform zieht
  Versionen), aber **nicht sofort** — erst nach stabilem Modulvertrag; Submodule
  erhöhen die Bedienkomplexität. Empfehlung: Modul über **Engine-API/Release-
  Artefakte** einbinden, Subtree nur bei klarem Bedarf.

---

## 6. Sicherheits- & Hygiene-Regeln (vor jeder echten Aktion)

- [ ] `git status` **clean** (die 4 untracked Plattform-Docs vorher entscheiden:
  committen ins Plattform-Repo **oder** vom Modul-Klon fernhalten — sie sind nicht
  auf `main`, betreffen den Modul-Klon also nicht).
- [ ] **Keine Secrets** übertragen — Deploy-Secrets liegen in GitHub-Settings,
  **nicht** in Dateien; im neuen Repo **nicht** neu anlegen, solange nicht nötig.
- [ ] **Keine `.env`** (Runtime) — git-ignoriert, nie kopieren; die tracked
  `*.env.example/.development/.production` sind non-secret, bleiben optional.
- [ ] **Keine lokalen Deployment-/Home-Server-Artefakte** im Modul-Repo:
  `deploy/`, `scripts/deploy.sh`, `docker-compose.yml`, `.github/workflows/
  deploy.yml`, `.deploy-state` entfernen.
- [ ] **Keine ungewollten Branches** pushen — nur `main` (Single-Branch-Klon).
- [ ] **Keine CI-Artefakte / Build-Ausgaben** (`bin/ obj/ publish/ coverage/
  TestResults/ ui/dist/ node_modules/`) — sind git-ignoriert, im Klon ohnehin
  nicht enthalten.
- [ ] **Keine personenbezogenen Daten / internen Tokens** — keine vorhanden;
  vor Push stichprobenartig prüfen.

---

## 7. Konkrete Befehlsstrategie — **VORSCHLAG, NICHT AUSFÜHREN**

> Erst nach ausdrücklicher Freigabe. Platzhalter: `<ORG>` = `mlautwein`.

### 7.0 Zustand prüfen
```bash
git -C /Users/Marius_1/messunsicherheit fetch --all --prune
git -C /Users/Marius_1/messunsicherheit log --oneline -1 origin/main      # erwartet 3af91e5
gh release list ; git ls-remote --tags origin
```

### 7.1 Option A — Modul-Repo aus `main` ableiten (empfohlen)
```bash
# 1) Sauberer Single-Branch-Klon von main (KEIN --mirror, keine Fremd-Branches)
git clone --single-branch --branch main \
  https://github.com/mlautwein/Tool-zur-Messunsicherheitsbestimmung.git \
  /tmp/messunsicherheitsberechnung
cd /tmp/messunsicherheitsberechnung

# 2) Modul-Zuschnitt: Plattform-Doku UND Deploy-Artefakte entfernen (lokaler Commit)
#    Sobald die Planungs-Docs auf main liegen, MÜSSEN sie hier entfernt werden
#    (§2: Modul-Repo enthält keine Plattform-Doku).
git rm -r --quiet \
  docs/23-zielarchitektur-laborplattform.md \
  docs/24-normen-und-verfahrenslandkarte.md \
  docs/25-funktionsumfang-und-modulmasterplan.md \
  docs/26-governance-audit-versionierung.md \
  docs/27-statistische-gesamtstrategie.md \
  docs/28-repository-strategie.md \
  deploy docker-compose.yml scripts/deploy.sh .github/workflows/deploy.yml 2>/dev/null || true
git commit -m "chore: scope down to standalone Messunsicherheit module"

# 3) Neues GitHub-Repo anlegen — ERST NACH FREIGABE
# gh repo create <ORG>/messunsicherheitsberechnung --private \
#   --description "Standalone measurement-uncertainty module (TopDown, GUM/GUF, Monte-Carlo)"

# 4) Remote umsetzen + pushen — ERST NACH FREIGABE
# git remote set-url origin https://github.com/<ORG>/messunsicherheitsberechnung.git
# git push -u origin main

# 5) Modul-Tag/Release im Modul-Repo neu setzen — ERST NACH FREIGABE
# gh release create module-messunsicherheit-v0.1.0 --prerelease --latest=false \
#   --title "Messunsicherheitsberechnung v0.1.0" --notes-file RELEASE_NOTES.md
```

### 7.2 Plattform-Repo (aktuelles Repo) fertigstellen
```bash
# Plattform-Doku konsolidieren: PR #25 mergen + docs/24–28 committen (eigener Docs-PR)
# Optional: GitHub-Repo umbenennen (Redirects bleiben erhalten) — ERST NACH FREIGABE
# gh repo rename iso17025-laborplattform -R mlautwein/Tool-zur-Messunsicherheitsbestimmung
```

### 7.3 Option B — *nur falls B gewählt wird* (nicht empfohlen)
```bash
# Neues Plattform-Repo anlegen, Plattform-Docs dorthin; im aktuellen (Modul-)Repo
# die Plattform-Docs entfernen — DESTRUKTIV, daher hier bewusst nicht ausformuliert.
```

---

## 8. README-/Beschreibungskonzept

### `messunsicherheitsberechnung`
- **GitHub-Beschreibung:** „Standalone measurement-uncertainty engine & app —
  Top-down (ISO 11352/Nordtest), GUM/GUF & Monte-Carlo (JCGM 100/101)."
- **README-Struktur:** Titel + Pre-Release-Badge → Scope → Features (TopDown,
  GUM/GUF, MC, Budget, u(c)-Kurve, Historie, Export, Workspace, DE/EN) →
  Nicht-Scope (keine SPC/MSA/PT/Governance/Plattform) → Normative Grundlage
  (ISO 11352, Nordtest, JCGM 100/101, EURACHEM) → Build/Run → Engine-API
  (`docs/13`) → Modulstatus (Pre-Release v0.1.0) → Lizenz.
- **Topics:** `metrology`, `measurement-uncertainty`, `gum`, `monte-carlo`,
  `iso-11352`, `iso-17025`, `laboratory`.

### `iso17025-laborplattform`
- **GitHub-Beschreibung:** „Modular platform for accredited testing & calibration
  laboratories (ISO/IEC 17025) — measurement uncertainty is the first module."
- **README-Struktur:** Vision → Modularchitektur (Verweis `docs/23`/`docs/25`) →
  Normenlandkarte (`docs/24`) → Governance (`docs/26`) → Statistikstrategie
  (`docs/27`) → Roadmap (3/5/10 Jahre) → Hinweis: **Messunsicherheit = erstes
  Modul** (verlinkt auf Modul-Repo) → Beitrag/Status.
- **Topics:** `iso-17025`, `laboratory-platform`, `lims`, `metrology`,
  `quality-management`, `architecture`.

---

## 9. Release-Strategie

**Modul-Repo (`messunsicherheitsberechnung`):**
- Erstes Release: Tag `module-messunsicherheit-v0.1.0`, Name
  „Messunsicherheitsberechnung v0.1.0", **Pre-Release**.
- Danach **semantische Versionierung** (MAJOR.MINOR.PATCH); Modulvertrag
  (Engine-API/Schema) bestimmt Kompatibilität → API-Breaking ⇒ MAJOR.

**Plattform-Repo (`iso17025-laborplattform`):**
- **Keine Produkt-Releases**, solange Plattformgrundlagen entstehen.
- Optional später **Architektur-/Planungs-Releases** (Doku-Meilensteine), klar
  als nicht-Produkt gekennzeichnet.

---

## 10. Abschlussbericht

- **Empfohlene Strategie:** **Option A** + **Variante 1** (vollständige Kopie aus
  `main`). Aktuelles Repo wird **Plattform**; neues `messunsicherheitsberechnung`
  wird als sauberer `main`-Klon zum **Modul**.
- **Begründung:** niedrigster Aufwand, **keine destruktiven** Eingriffe,
  Ist-Zustand passt (Plattform-Docs liegen schon hier; Modul-`main` ist bereits
  frei von Plattform-Architektur).
- **Zielrepo-Namen:** `messunsicherheitsberechnung` (Modul) ·
  `iso17025-laborplattform` (Plattform; ggf. via Rename des aktuellen Repos).
- **Im Modul-Repo bleibt:** Messunsicherheit (TopDown/GUM/GUF/MC), Budget,
  u(c)-Kurve, Historie, Export, Projekt-/Workspace-Modell, Engine/API- & UI-Doku
  (`docs/01–22`).
- **Aus dem Modul-Repo entfernt:** Plattform-Doku `docs/23–28` **und** Deploy-
  Artefakte (`deploy/`, `docker-compose.yml`, `scripts/deploy.sh`,
  `.github/workflows/deploy.yml`, `.deploy-state`) — siehe §7.1.
- **Im Plattform-Repo bleibt:** alles Aktuelle + `docs/23–28` + Messunsicherheit
  als erstes Modul + spätere Module.
- **Technische Schritte:** §7 (Klon → Zuschnitt → Repo-Erstellung → Remote →
  Push → Modul-Release) — **nur nach Freigabe**.
- **Risiken:** gering — additiv, nicht-destruktiv; Hauptrisiko wäre versehentliches
  `--mirror` (zieht Fremd-Branches/Tags) → bewusst Single-Branch-Klon.
- **Offene Entscheidungen:**
  1. Verbleib des bestehenden Tags/Release `…v0.1.0` im (künftigen) Plattform-Repo
     — belassen (historisch) **oder** nach Freigabe entfernen, sobald im Modul-Repo
     neu gesetzt. (Nicht-destruktiv: vorerst belassen.)
  2. GitHub-Repo des Plattform-Strangs umbenennen (`iso17025-laborplattform`) —
     ja/nein.
  3. Modul-Repo `private` oder `public`.
  4. Behandlung tracked `*.env.development/.production` im Modul-Repo (non-secret;
     behalten oder durch `.example` ersetzen).
- **Nächste empfohlene Aktion:** Freigabe zu (a) Option A, (b) Repo-Namen/
  Sichtbarkeit, (c) Plattform-Rename — danach führe ich §7.1/§7.2 schrittweise und
  bestätigt aus.

---

*Es wurde nichts ausgeführt: kein Repo erstellt, kein Push, kein Tag, kein
Release, keine destruktive Änderung.*
