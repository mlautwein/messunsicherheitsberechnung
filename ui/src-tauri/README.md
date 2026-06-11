# src-tauri (Tauri-Host)

Phase 2.1: **konfiguriert, aber nicht kompiliert.** Ein vollstaendiger
`cargo`/`tauri build` zieht eine grosse Rust-Toolchain-/Crate-Kette und ist nicht
Teil des UI-Grundgerusts. Die Web-UI wird ueber `vite build` verifiziert.

## Spaetere Schritte
- Icon unter `icons/icon.png` ergaenzen (fuer `tauri build` erforderlich).
- Engine.Host-Sidecar als `bundle.externalBin` eintragen (publiziertes Binary)
  und in `src/lib.rs` im HTTP-Server-Modus starten (freier Loopback-Port).
- Health-Gate + Lifecycle/Restart-Policy implementieren.

## Befehle (nach Ergaenzung der nativen Toolchain)
```bash
npm run tauri dev      # Dev-Fenster + Vite-Dev-Server
npm run tauri build    # Bundle (MSI/NSIS/dmg)
```
