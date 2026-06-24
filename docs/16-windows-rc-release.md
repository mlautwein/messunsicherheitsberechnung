# Windows-Release (CI/Release-Infrastruktur)

> Reine Release-Infrastruktur. **Keine** Änderung an Fachlogik, UI-Features,
> Rechenkern oder Formelstrategien. Beschreibt den GitHub-Actions-Workflow, der
> einen Windows-x64-Build der Tauri-App inklusive self-contained .NET
> Engine-Sidecar erzeugt und bei Tag-Releases als GitHub-Release-Assets
> veröffentlicht.

## Workflow

Datei: `.github/workflows/release-windows.yml`, Job `windows-rc` auf
`windows-latest`.

## Trigger

- `workflow_dispatch` — manuell über „Run workflow". Optional kann
  `release_tag` angegeben werden; dann wird genau dieser Tag ausgecheckt und die
  Installer werden an den zugehörigen GitHub-Release hochgeladen.
- `push` auf `release/**`-Branches — erzeugt prüfbare Windows-Artefakte für RCs,
  lädt sie aber nicht an einen GitHub-Release.
- `push` auf Tags `module-messunsicherheit-v*` oder `v*` — erzeugt die
  Windows-Installer, `SHA256SUMS.txt` und lädt alles direkt an den GitHub-Release
  dieses Tags.

## Ablauf

| # | Schritt | Zweck |
|---|---------|-------|
| 1 | `actions/checkout@v7` | Quellcode oder angegebenen Release-Tag auschecken |
| 2 | `actions/setup-dotnet@v5` (`global-json-file: global.json`) | .NET-SDK gemäß `global.json` |
| 3 | `dotnet restore Messunsicherheit.sln` | NuGet-Restore |
| 4 | `dotnet build Messunsicherheit.sln -c Release --no-restore` | Engine/Rechenkern bauen |
| 5 | `dotnet test Messunsicherheit.sln -c Release --no-build` | Domain-/Application-/Engine.Host-Tests |
| 6 | `actions/setup-node@v6` (Node 20, npm-Cache) | Node-Toolchain |
| 7 | `npm ci` (in `ui/`) | reproduzierbare UI-Abhängigkeiten aus `package-lock.json` |
| 8 | `npm run codegen` | TypeScript-Vertragstypen aus `schemas/engine-api/*` erzeugen |
| 9 | `npm run build` | `tsc --noEmit` und `vite build` |
| 10 | `CI=1 npm test` | Vitest Unit-/Component-Tests |
| 11 | `npx playwright install --with-deps chromium` | E2E-Browser installieren |
| 12 | `npm run e2e` | Playwright gegen die echte Engine |
| 13 | `npm run sidecar:publish` | Engine als self-contained Single-File-Binary für `win-x64` publizieren |
| 14 | `dtolnay/rust-toolchain@stable` | Rust-Toolchain mit Target `x86_64-pc-windows-msvc` |
| 15 | `Swatinem/rust-cache@v2` | Cargo-Cache für `ui/src-tauri` |
| 16 | `cargo check --locked` | Tauri-Rust-Code prüfen |
| 17 | `npm run tauri -- build` | Windows-Bundle (NSIS/MSI) erzeugen |
| 18 | Release-Dateien sammeln | `.exe`, `.msi` und `SHA256SUMS.txt` nach `dist/release/` kopieren |
| 19 | `actions/upload-artifact@v7` | Artefakte für den Workflow-Run hochladen |
| 20 | `gh release upload` | Bei Tag-Release oder manuellem `release_tag`: Dateien an GitHub-Release hängen |

## Engine-Sidecar in der E2E

Der Default-`ENGINE_CMD` in `ui/playwright.config.ts` ist für die lokale
Entwicklung gedacht. Der Workflow überschreibt ihn per Job-`env` auf das in
Release-Konfiguration gebaute Engine-DLL:

```text
ENGINE_CMD: dotnet ../src/Messunsicherheit.Engine.Host/bin/Release/net8.0/engine.dll \
            --formula-dir ../data/formulas --http-port 5217
```

So startet Playwright die echte Engine ohne erneuten Build; die UI läuft auf
`http://localhost:5173`.

## Release-Assets

Der Workflow veröffentlicht aktuell:

- `Messunsicherheit_<version>_x64-setup.exe` (NSIS Setup)
- `Messunsicherheit_<version>_x64_en-US.msi` (MSI Installer)
- `SHA256SUMS.txt`

Für das manuelle Hochladen an einen bestehenden Release:

1. GitHub Actions öffnen.
2. Workflow **Release Windows RC** starten.
3. `release_tag` auf den vorhandenen Tag setzen, z. B.
   `module-messunsicherheit-v0.1.0`.
4. Nach erfolgreichem Run enthält der Release die Windows-Artefakte.

## Bekannte Limitierungen

- **Kein Code Signing.** Das Bundle ist unsigniert. Authenticode-Signierung ist
  für ein späteres Release geplant.
- **SmartScreen-Warnung möglich.** Wegen fehlender Signatur/Reputation kann
  Microsoft Defender SmartScreen beim ersten Start warnen.
- **Windows-Build lokal auf macOS nicht verifiziert.** Der eigentliche
  Windows-Build läuft in CI auf `windows-latest`.
- **WebView2-Voraussetzung.** Tauri nutzt unter Windows Edge WebView2. Auf
  aktuellen Windows-10/11-Systemen ist WebView2 normalerweise vorhanden.
- **Sidecar self-contained.** Die Engine wird self-contained und Single-File
  publiziert; eine separate .NET-Runtime ist für die App nicht nötig.

## Lokale Vorprüfung

```bash
dotnet build Messunsicherheit.sln -c Release
dotnet test Messunsicherheit.sln -c Release

cd ui
npm ci
npm run codegen
npm run build
CI=1 npm test
npm run e2e
cd src-tauri && cargo check --locked
```

Der Windows-`tauri build` wird lokal nicht erzwungen, solange das
Windows-Rust-Target fehlt; er ist dem CI-Job vorbehalten.
