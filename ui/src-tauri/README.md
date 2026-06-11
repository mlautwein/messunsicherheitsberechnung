# Tauri Desktop-Host

Der Desktop-Host startet die bestehende `.NET` `Engine.Host` als lokalen Sidecar-Prozess.
Die TypeScript-UI bleibt Anzeige- und Eingabeschicht; alle Engine-Aufrufe werden an das
Sidecar weitergereicht.

## Dev-Modus

```bash
cd ui
npm run sidecar:publish
npm run tauri dev
```

`npm run tauri dev` fuehrt `sidecar:publish` automatisch vor dem Vite-Dev-Server aus.
Der Sidecar-Port kommt aus den UI-Einstellungen, Standard ist `5217`.

## Build

```bash
cd ui
npm run tauri -- build
```

Auch der Build publiziert das Sidecar automatisch:

1. `dotnet publish src/Messunsicherheit.Engine.Host` fuer die aktuelle Plattform
2. Kopie nach `src-tauri/binaries/engine-host-<target-triple>`
3. Tauri buendelt `binaries/engine-host` ueber `bundle.externalBin`
4. Tauri buendelt `../../data/formulas` als Ressource `data/formulas`

Installerfreie Smoke-Pruefung fuer macOS in dieser CLI-Version:

```bash
cd ui
npm run tauri -- build --bundles app
```

## Windows-Build

Ein Windows-Build muss auf Windows oder in einer passenden Cross-Compile-Umgebung laufen:

```bash
cd ui
set TAURI_ENGINE_PLATFORM=win32
set TAURI_ENGINE_ARCH=x64
npm run sidecar:publish
npm run tauri -- build --target x86_64-pc-windows-msvc --bundles nsis
```

Auf macOS ist dieser Schritt nur als Konfigurationspruefung sinnvoll, wenn Rust-Target,
MSVC-Linker/WebView2-Tooling und das passende .NET-RID verfuegbar sind.
Die hier installierte Tauri-CLI akzeptiert kein `--bundles none`; eine installerfreie
Windows-Pruefung muss daher ueber das erzeugte Release-Executable in einer Windows-Umgebung
erfolgen.

## Einstellungen

- Engine-Port
- Formelprofil-Pfad
- Standard-Projektordner
- Standard-Exportordner
- Referenzvalidierungsordner

Die nativen Dialoge liefern nur Pfade. Laden, Speichern, Validieren, Exportieren und
Berechnen laufen weiterhin ueber die Engine.

## Bekannte Einschraenkungen

- Der Sidecar-Publish erzeugt lokale Build-Artefakte unter `src-tauri/binaries/`; diese
  sind ignoriert und werden nicht versioniert.
- Aenderungen an Port oder Formelprofil-Pfad starten das Sidecar neu; bestehende
  Berechnungsergebnisse werden dadurch nicht fachlich neu berechnet.
- Der Windows-Build wurde in dieser Umgebung nicht nativ ausgefuehrt.
