# Windows-RC-Release (CI/Release-Infrastruktur)

> Reine Release-Infrastruktur. **Keine** Aenderung an Fachlogik, UI-Features,
> Rechenkern oder Formelstrategien. Beschreibt den GitHub-Actions-Workflow, der
> einen Windows-x64-Build der Tauri-App inklusive self-contained .NET
> Engine-Sidecar erzeugt.

## Workflow

Datei: `.github/workflows/release-windows.yml`, Job `windows-rc` auf
`windows-latest`.

**Trigger:**
- `workflow_dispatch` — manuell ueber „Run workflow" auf einem beliebigen Branch
  (so kann der aktuelle Branch einen Windows-Build erzeugen).
- `push` auf `release/**`-Branches.

Kein Tag, kein automatisches Release, kein Push von Artefakten zurueck ins Repo.

## Ablauf (Schritte)

| # | Schritt | Zweck |
|---|---------|-------|
| 1 | `actions/checkout@v4` | Quellcode auschecken |
| 2 | `actions/setup-dotnet@v4` (`global-json-file: global.json`) | .NET-SDK exakt nach `global.json` (8.0.300) |
| 3 | `dotnet restore Messunsicherheit.sln` | NuGet-Restore |
| 4 | `dotnet build Messunsicherheit.sln -c Release --no-restore` | Engine/Rechenkern bauen |
| 5 | `dotnet test Messunsicherheit.sln -c Release --no-build` | Domain-/Application-/Engine.Host-Tests (Wahrheitsanker) |
| 6 | `actions/setup-node@v4` (Node 20, npm-Cache) | Node-Toolchain |
| 7 | `npm ci` (in `ui/`) | reproduzierbare UI-Abhaengigkeiten aus `package-lock.json` |
| 8 | `npm run codegen` | TS-Vertragstypen aus `schemas/engine-api/*` generieren |
| 9 | `npm run build` | `tsc --noEmit` + `vite build` |
| 10 | `CI=1 npm test` | Vitest (Unit/Component) im Run-Modus |
| 11 | `npx playwright install --with-deps chromium` | E2E-Browser |
| 12 | `npm run e2e` | Playwright gegen die **echte** Engine (Sidecar-DLL via `ENGINE_CMD`) |
| 13 | `dtolnay/rust-toolchain@stable` (Target `x86_64-pc-windows-msvc`) | Rust-Toolchain |
| 14 | `Swatinem/rust-cache@v2` | Cargo-Cache fuer `ui/src-tauri` |
| 15 | `cargo check --locked` (in `ui/src-tauri`) | Tauri-Rust-Code pruefen |
| 16 | `npm run sidecar:publish` | Engine als self-contained Single-File-Binary fuer `win-x64` publizieren |
| 17 | `npm run tauri -- build` | Windows-Bundle (NSIS/MSI) erzeugen |
| 18 | `actions/upload-artifact@v4` | NSIS-`.exe` + MSI-`.msi` als Build-Artefakt |

### Engine-Sidecar in der E2E (Schritt 12)

Der Default-`ENGINE_CMD` in `ui/playwright.config.ts` ist macOS-spezifisch
(`$HOME/.dotnet/dotnet run …`). Der Workflow ueberschreibt ihn per Job-`env` auf
das in Schritt 4 gebaute Release-DLL:

```
ENGINE_CMD: dotnet ../src/Messunsicherheit.Engine.Host/bin/Release/net8.0/engine.dll \
            --formula-dir ../data/formulas --http-port 5217
```

So startet Playwright die echte Engine ohne erneuten Build; die UI laeuft auf
`http://localhost:5173` (passt zur CORS-Origin der Engine).

### Sidecar-Naming (Schritt 16/17)

`npm run sidecar:publish` (`ui/scripts/publish-engine-sidecar.ts`) erkennt auf
`windows-latest` automatisch `win-x64` und legt
`ui/src-tauri/binaries/engine-host-x86_64-pc-windows-msvc.exe` ab. Das passt zur
Tauri-Konvention fuer `bundle.externalBin: ["binaries/engine-host"]`
(Tauri haengt das Ziel-Triple an). `tauri build` ruft `sidecar:publish` ueber
`beforeBuildCommand` zusaetzlich selbst auf (idempotent).

## Bekannte Limitierungen

- **Kein Code Signing.** Das Bundle ist unsigniert (kein Authenticode-Zertifikat
  in der Pipeline). Signatur muss spaeter ergaenzt werden.
- **SmartScreen-Warnung moeglich.** Wegen fehlender Signatur/Reputation kann
  Microsoft Defender SmartScreen beim ersten Start warnen.
- **Windows-Build lokal auf macOS nicht verifiziert.** Der Entwicklungsrechner
  ist macOS ohne `x86_64-pc-windows-msvc`-Target; der eigentliche Windows-Build
  laeuft ausschliesslich in CI auf `windows-latest`. Lokal sind nur
  `npm run build`, `CI=1 npm test`, `npm run e2e` und `cargo check` (macOS-Target)
  pruefbar.
- **WebView2-Voraussetzung.** Tauri nutzt unter Windows Edge WebView2. Auf
  Windows 11 vorhanden; auf aelteren Windows-10-Images ggf. nachzuinstallieren
  (in der Praxis 2026 nahezu flaechendeckend vorhanden).
- **Sidecar self-contained.** Die Engine wird self-contained + Single-File
  publiziert (kein .NET-Runtime-Install auf dem Zielrechner noetig); dafuer ist
  das Bundle entsprechend groesser.

## Lokale Vorpruefung (macOS)

```bash
cd ui
npm run build         # tsc + vite
CI=1 npm test         # Vitest run-Modus
npm run e2e           # Playwright gegen echte Engine (lokaler ENGINE_CMD-Default)
cd src-tauri && cargo check   # macOS-Target (kein Windows-Build erzwingen)
```

Der Windows-`tauri build` wird lokal **nicht** erzwungen, solange das
Windows-Rust-Target fehlt — er ist dem CI-Job vorbehalten.
