// Tauri-Host (Phase 2.1: Geruest, in dieser Phase NICHT kompiliert).
//
// Spaetere Aufgaben (docs/15, Abschnitt 7.4):
//  - Engine.Host als Sidecar im HTTP-Server-Modus starten (freier Loopback-Port)
//  - gewaehlten Port via Tauri-State/Env an die WebView reichen
//  - Health-Gate + Lifecycle/Restart-Policy
// Hier zunaechst nur Plugin-Registrierung und Fensterstart.

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_shell::init())
        .plugin(tauri_plugin_dialog::init())
        .plugin(tauri_plugin_store::Builder::new().build())
        .plugin(tauri_plugin_opener::init())
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
