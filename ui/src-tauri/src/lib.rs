use serde::{Deserialize, Serialize};
use serde_json::Value;
use std::{
    env, fs,
    io::{Read, Write},
    net::{SocketAddr, TcpListener, TcpStream},
    path::{Path, PathBuf},
    process::{Child, Command, Stdio},
    sync::Mutex,
    time::{Duration, Instant},
};
use tauri::{Manager, WindowEvent};

const SIDECAR_BASE_NAME: &str = "engine-host";
const EXPECTED_ENGINE_NAME: &str = "Messunsicherheit";
const EXPECTED_SCHEMA_VERSION: &str = "1.0";
const DYNAMIC_PORT_START: u16 = 5218;
const DYNAMIC_PORT_END: u16 = 5317;

#[derive(Default)]
struct EngineSidecar {
    process: Mutex<Option<EngineProcess>>,
}

struct EngineProcess {
    child: Child,
    requested_port: u16,
    port: u16,
    formula_dir: PathBuf,
    executable: PathBuf,
}

#[derive(Debug, Deserialize)]
#[serde(rename_all = "camelCase")]
struct EngineLaunchConfig {
    engine_port: u16,
    formula_profile_path: Option<String>,
}

#[derive(Debug, Serialize)]
#[serde(rename_all = "camelCase")]
struct EngineSidecarStatus {
    base_url: String,
    requested_port: u16,
    port: u16,
    formula_directory: String,
    sidecar_path: String,
    healthy: bool,
    restarted: bool,
}

#[derive(Debug, Serialize)]
#[serde(rename_all = "camelCase")]
struct EngineSidecarError {
    kind: String,
    message: String,
    requested_port: Option<u16>,
    port: Option<u16>,
    formula_directory: Option<String>,
    sidecar_path: Option<String>,
}

#[derive(Debug, Deserialize)]
#[serde(rename_all = "camelCase")]
struct EngineHttpRequest {
    http_method: String,
    path: String,
    body: Option<Value>,
}

#[derive(Debug, Serialize)]
#[serde(rename_all = "camelCase")]
struct EngineHttpResponse {
    http_status: u16,
    body: Value,
}

impl EngineSidecar {
    fn stop(&self) {
        if let Ok(mut guard) = self.process.lock() {
            if let Some(mut process) = guard.take() {
                stop_child(&mut process.child);
            }
        }
    }
}

impl Drop for EngineSidecar {
    fn drop(&mut self) {
        if let Ok(mut guard) = self.process.lock() {
            if let Some(mut process) = guard.take() {
                stop_child(&mut process.child);
            }
        }
    }
}

#[tauri::command]
fn ensure_engine_sidecar(
    app: tauri::AppHandle,
    state: tauri::State<'_, EngineSidecar>,
    config: EngineLaunchConfig,
) -> Result<EngineSidecarStatus, EngineSidecarError> {
    let requested_port = validate_requested_port(config.engine_port).map_err(|message| {
        sidecar_error(
            "invalid_port",
            message,
            Some(config.engine_port),
            None,
            None,
            None,
        )
    })?;
    let formula_dir =
        resolve_formula_dir(&app, config.formula_profile_path.as_deref()).map_err(|message| {
            sidecar_error(
                "formula_dir",
                message,
                Some(requested_port),
                None,
                None,
                None,
            )
        })?;
    let executable = resolve_sidecar_path(&app).map_err(|message| {
        sidecar_error(
            "sidecar_path",
            message,
            Some(requested_port),
            None,
            Some(&formula_dir),
            None,
        )
    })?;

    let mut guard = state.process.lock().map_err(|_| {
        sidecar_error(
            "state_locked",
            "Engine-Sidecar-State ist gesperrt.",
            Some(requested_port),
            None,
            Some(&formula_dir),
            Some(&executable),
        )
    })?;

    let mut restarted = false;
    let mut needs_start = true;

    if let Some(process) = guard.as_mut() {
        let still_running = child_is_running(process, requested_port, &formula_dir, &executable)?;
        let same_config = still_running
            && process.requested_port == requested_port
            && process.formula_dir == formula_dir
            && process.executable == executable;

        if same_config && verify_engine_identity(process.port).is_ok() {
            needs_start = false;
        } else {
            stop_child(&mut process.child);
            *guard = None;
            restarted = true;
        }
    }

    if needs_start {
        let port = select_sidecar_port(requested_port).map_err(|message| {
            sidecar_error(
                "port_unavailable",
                message,
                Some(requested_port),
                None,
                Some(&formula_dir),
                Some(&executable),
            )
        })?;

        let mut child = Command::new(&executable)
            .arg("--http-port")
            .arg(port.to_string())
            .arg("--formula-dir")
            .arg(&formula_dir)
            .stdin(Stdio::null())
            .stdout(Stdio::null())
            .stderr(Stdio::null())
            .spawn()
            .map_err(|err| {
                sidecar_error(
                    "spawn_failed",
                    format!("Engine-Sidecar konnte nicht gestartet werden: {err}"),
                    Some(requested_port),
                    Some(port),
                    Some(&formula_dir),
                    Some(&executable),
                )
            })?;

        if let Err(message) = wait_for_engine_identity(&mut child, port, Duration::from_secs(15)) {
            stop_child(&mut child);
            return Err(sidecar_error(
                "health_failed",
                message,
                Some(requested_port),
                Some(port),
                Some(&formula_dir),
                Some(&executable),
            ));
        }

        *guard = Some(EngineProcess {
            child,
            requested_port,
            port,
            formula_dir: formula_dir.clone(),
            executable: executable.clone(),
        });
        restarted = true;
    }

    let port = guard.as_ref().map(|process| process.port).ok_or_else(|| {
        sidecar_error(
            "state_empty",
            "Engine-Sidecar ist nach dem Start nicht registriert.",
            Some(requested_port),
            None,
            Some(&formula_dir),
            Some(&executable),
        )
    })?;
    drop(guard);

    Ok(EngineSidecarStatus {
        base_url: base_url(port),
        requested_port,
        port,
        formula_directory: formula_dir.to_string_lossy().into_owned(),
        sidecar_path: executable.to_string_lossy().into_owned(),
        healthy: true,
        restarted,
    })
}

#[tauri::command]
fn stop_engine_sidecar(state: tauri::State<'_, EngineSidecar>) {
    state.stop();
}

#[tauri::command]
fn engine_http_request(
    state: tauri::State<'_, EngineSidecar>,
    request: EngineHttpRequest,
) -> Result<EngineHttpResponse, String> {
    let port = current_port(&state)?;
    validate_engine_path(&request.path)?;
    let method = request.http_method.to_ascii_uppercase();
    if method != "GET" && method != "POST" {
        return Err(format!("Nicht erlaubte Engine-HTTP-Methode: {method}"));
    }

    send_engine_request(port, &method, &request.path, request.body.as_ref())
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .manage(EngineSidecar::default())
        .plugin(tauri_plugin_shell::init())
        .plugin(tauri_plugin_dialog::init())
        .plugin(tauri_plugin_store::Builder::new().build())
        .plugin(tauri_plugin_opener::init())
        .invoke_handler(tauri::generate_handler![
            ensure_engine_sidecar,
            stop_engine_sidecar,
            engine_http_request
        ])
        .on_window_event(|window, event| {
            // Engine-Sidecar erst stoppen, wenn das Fenster tatsaechlich zerstoert
            // wird. CloseRequested kann vom UI-Datenverlust-Schutz (ungespeicherte
            // Aenderungen) abgebrochen werden; in dem Fall muss die Engine
            // weiterlaufen.
            if matches!(event, WindowEvent::Destroyed) {
                window.state::<EngineSidecar>().stop();
            }
        })
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}

fn validate_requested_port(port: u16) -> Result<u16, String> {
    if port != 0 && port < 1024 {
        return Err(
            "Engine-Port muss 0 (automatisch) oder zwischen 1024 und 65535 liegen.".to_string(),
        );
    }
    Ok(port)
}

fn current_port(state: &tauri::State<'_, EngineSidecar>) -> Result<u16, String> {
    let mut guard = state
        .process
        .lock()
        .map_err(|_| "Engine-Sidecar-State ist gesperrt.".to_string())?;
    let process = guard
        .as_mut()
        .ok_or_else(|| "Engine-Sidecar ist noch nicht gestartet.".to_string())?;
    match process.child.try_wait() {
        Ok(None) => Ok(process.port),
        Ok(Some(status)) => {
            *guard = None;
            Err(format!("Engine-Sidecar wurde beendet ({status})."))
        }
        Err(err) => Err(format!(
            "Engine-Sidecar-Status konnte nicht gelesen werden: {err}"
        )),
    }
}

fn resolve_formula_dir(
    app: &tauri::AppHandle,
    configured: Option<&str>,
) -> Result<PathBuf, String> {
    if let Some(path) = configured.map(str::trim).filter(|path| !path.is_empty()) {
        return ensure_directory(PathBuf::from(path), "Konfigurierter Formelprofil-Pfad");
    }

    if let Ok(path) = env::var("MESSUNSICHERHEIT_FORMULA_DIR") {
        if !path.trim().is_empty() {
            return ensure_directory(PathBuf::from(path), "MESSUNSICHERHEIT_FORMULA_DIR");
        }
    }

    let mut candidates = Vec::new();
    if let Ok(resource_dir) = app.path().resource_dir() {
        candidates.push(resource_dir.join("data").join("formulas"));
        candidates.push(resource_dir.join("formulas"));
    }

    candidates.push(
        PathBuf::from(env!("CARGO_MANIFEST_DIR"))
            .join("..")
            .join("..")
            .join("data")
            .join("formulas"),
    );

    candidates
        .into_iter()
        .find(|path| path.is_dir())
        .ok_or_else(|| "Kein Formelprofil-Verzeichnis gefunden.".to_string())
}

fn resolve_sidecar_path(app: &tauri::AppHandle) -> Result<PathBuf, String> {
    if let Ok(path) = env::var("MESSUNSICHERHEIT_ENGINE_SIDECAR") {
        if !path.trim().is_empty() {
            return ensure_file(PathBuf::from(path), "MESSUNSICHERHEIT_ENGINE_SIDECAR");
        }
    }

    let sidecar_name = sidecar_file_name();
    let mut candidates = Vec::new();

    if let Ok(resource_dir) = app.path().resource_dir() {
        candidates.push(resource_dir.join("binaries").join(&sidecar_name));
        candidates.push(resource_dir.join(&sidecar_name));
        candidates.push(resource_dir.join(executable_name(SIDECAR_BASE_NAME)));
    }

    if let Ok(exe) = env::current_exe() {
        if let Some(dir) = exe.parent() {
            candidates.push(dir.join(&sidecar_name));
            candidates.push(dir.join(executable_name(SIDECAR_BASE_NAME)));
        }
    }

    candidates.push(
        PathBuf::from(env!("CARGO_MANIFEST_DIR"))
            .join("binaries")
            .join(&sidecar_name),
    );

    candidates
        .into_iter()
        .find(|path| path.is_file())
        .ok_or_else(|| {
            format!(
                "Engine-Sidecar nicht gefunden. Erwartet z. B. src-tauri/binaries/{sidecar_name}."
            )
        })
}

fn ensure_directory(path: PathBuf, label: &str) -> Result<PathBuf, String> {
    if path.is_dir() {
        Ok(path)
    } else {
        Err(format!(
            "{label} ist kein vorhandenes Verzeichnis: {}",
            path.display()
        ))
    }
}

fn ensure_file(path: PathBuf, label: &str) -> Result<PathBuf, String> {
    if path.is_file() {
        Ok(path)
    } else {
        Err(format!(
            "{label} ist keine vorhandene Datei: {}",
            path.display()
        ))
    }
}

fn validate_engine_path(path: &str) -> Result<(), String> {
    let allowed = path == "/health" || path == "/version" || path.starts_with("/v1/");
    if allowed {
        Ok(())
    } else {
        Err(format!("Nicht erlaubter Engine-Pfad: {path}"))
    }
}

fn child_is_running(
    process: &mut EngineProcess,
    requested_port: u16,
    formula_dir: &Path,
    executable: &Path,
) -> Result<bool, EngineSidecarError> {
    process
        .child
        .try_wait()
        .map(|status| status.is_none())
        .map_err(|err| {
            sidecar_error(
                "process_status",
                format!("Engine-Sidecar-Status konnte nicht gelesen werden: {err}"),
                Some(requested_port),
                Some(process.port),
                Some(formula_dir),
                Some(executable),
            )
        })
}

fn select_sidecar_port(requested_port: u16) -> Result<u16, String> {
    if requested_port != 0 && port_is_available(requested_port) {
        return Ok(requested_port);
    }

    for port in DYNAMIC_PORT_START..=DYNAMIC_PORT_END {
        if port != requested_port && port_is_available(port) {
            return Ok(port);
        }
    }

    let listener = TcpListener::bind(("127.0.0.1", 0))
        .map_err(|err| format!("Kein freier Engine-Port verfuegbar: {err}"))?;
    listener
        .local_addr()
        .map(|addr| addr.port())
        .map_err(|err| format!("Freier Engine-Port konnte nicht gelesen werden: {err}"))
}

fn port_is_available(port: u16) -> bool {
    TcpListener::bind(("127.0.0.1", port)).is_ok()
}

fn wait_for_engine_identity(child: &mut Child, port: u16, timeout: Duration) -> Result<(), String> {
    let started = Instant::now();
    let mut last_error = None;

    while started.elapsed() <= timeout {
        match child.try_wait() {
            Ok(Some(status)) => {
                return Err(format!(
                    "Engine-Sidecar wurde vor der Bereitschaft beendet ({status})."
                ));
            }
            Ok(None) => {}
            Err(err) => {
                return Err(format!(
                    "Engine-Sidecar-Status konnte nicht gelesen werden: {err}"
                ));
            }
        }

        match verify_engine_identity(port) {
            Ok(()) => return Ok(()),
            Err(err) => last_error = Some(err),
        }
        std::thread::sleep(Duration::from_millis(120));
    }

    Err(format!(
        "Engine-Sidecar wurde nicht rechtzeitig bereit: {}",
        last_error.unwrap_or_else(|| "kein Health-/Version-Ergebnis".to_string())
    ))
}

fn verify_engine_identity(port: u16) -> Result<(), String> {
    let health = send_engine_request(port, "GET", "/health", None)?;
    if health.http_status != 200 {
        return Err(format!("Health HTTP {}", health.http_status));
    }
    validate_engine_envelope(&health.body)?;
    if health.body["result"]["status"].as_str() != Some("ok") {
        return Err("Health-Status der Engine ist nicht ok.".to_string());
    }

    let version = send_engine_request(port, "GET", "/version", None)?;
    if version.http_status != 200 {
        return Err(format!("Version HTTP {}", version.http_status));
    }
    validate_engine_envelope(&version.body)?;

    let result_schema = version.body["result"]["schemaVersion"].as_str();
    if result_schema != Some(EXPECTED_SCHEMA_VERSION) {
        return Err(format!(
            "Engine-Version meldet schemaVersion {}, erwartet {}.",
            result_schema.unwrap_or("<fehlt>"),
            EXPECTED_SCHEMA_VERSION
        ));
    }

    let result_name = version.body["result"]["engine"]["name"].as_str();
    if result_name != Some(EXPECTED_ENGINE_NAME) {
        return Err(format!(
            "Engine-Version meldet Name {}, erwartet {}.",
            result_name.unwrap_or("<fehlt>"),
            EXPECTED_ENGINE_NAME
        ));
    }

    if version.body["result"]["engine"]["version"]
        .as_str()
        .filter(|version| !version.trim().is_empty())
        .is_none()
    {
        return Err("Engine-Version enthaelt keine Versionsnummer.".to_string());
    }

    Ok(())
}

fn validate_engine_envelope(body: &Value) -> Result<(), String> {
    let schema = body["schemaVersion"].as_str();
    if schema != Some(EXPECTED_SCHEMA_VERSION) {
        return Err(format!(
            "Engine-Antwort meldet schemaVersion {}, erwartet {}.",
            schema.unwrap_or("<fehlt>"),
            EXPECTED_SCHEMA_VERSION
        ));
    }

    let name = body["engine"]["name"].as_str();
    if name != Some(EXPECTED_ENGINE_NAME) {
        return Err(format!(
            "Engine-Antwort meldet Name {}, erwartet {}.",
            name.unwrap_or("<fehlt>"),
            EXPECTED_ENGINE_NAME
        ));
    }

    if body["engine"]["version"]
        .as_str()
        .filter(|version| !version.trim().is_empty())
        .is_none()
    {
        return Err("Engine-Antwort enthaelt keine Versionsnummer.".to_string());
    }

    Ok(())
}

fn sidecar_error(
    kind: &str,
    message: impl Into<String>,
    requested_port: Option<u16>,
    port: Option<u16>,
    formula_dir: Option<&Path>,
    sidecar_path: Option<&Path>,
) -> EngineSidecarError {
    EngineSidecarError {
        kind: kind.to_string(),
        message: message.into(),
        requested_port,
        port,
        formula_directory: formula_dir.map(|path| path.to_string_lossy().into_owned()),
        sidecar_path: sidecar_path.map(|path| path.to_string_lossy().into_owned()),
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn validate_requested_port_allows_automatic_port() {
        assert_eq!(validate_requested_port(0), Ok(0));
    }

    #[test]
    fn validate_requested_port_rejects_privileged_ports() {
        assert!(validate_requested_port(80).is_err());
    }

    #[test]
    fn select_sidecar_port_avoids_occupied_requested_port() {
        let listener = TcpListener::bind(("127.0.0.1", 0)).expect("bind test port");
        let occupied = listener.local_addr().expect("local addr").port();

        let selected = select_sidecar_port(occupied).expect("select free port");

        assert_ne!(selected, occupied);
        assert!(selected >= 1024);
    }

    #[test]
    fn validate_engine_envelope_rejects_foreign_engine() {
        let body = serde_json::json!({
            "schemaVersion": EXPECTED_SCHEMA_VERSION,
            "engine": { "name": "AndereEngine", "version": "1.0.0" },
            "result": { "status": "ok" },
            "error": null
        });

        assert!(validate_engine_envelope(&body).is_err());
    }
}

fn send_engine_request(
    port: u16,
    method: &str,
    path: &str,
    body: Option<&Value>,
) -> Result<EngineHttpResponse, String> {
    let body_bytes = if method == "POST" {
        serde_json::to_vec(&body.cloned().unwrap_or_else(|| serde_json::json!({})))
            .map_err(|err| format!("Engine-Request konnte nicht serialisiert werden: {err}"))?
    } else {
        Vec::new()
    };

    let addr = SocketAddr::from(([127, 0, 0, 1], port));
    let mut stream = TcpStream::connect_timeout(&addr, Duration::from_secs(5))
        .map_err(|err| format!("Engine-Verbindung fehlgeschlagen: {err}"))?;
    stream
        .set_read_timeout(Some(Duration::from_secs(30)))
        .map_err(|err| format!("Read-Timeout konnte nicht gesetzt werden: {err}"))?;
    stream
        .set_write_timeout(Some(Duration::from_secs(5)))
        .map_err(|err| format!("Write-Timeout konnte nicht gesetzt werden: {err}"))?;

    let request = format!(
        "{method} {path} HTTP/1.1\r\nHost: 127.0.0.1:{port}\r\nContent-Type: application/json\r\nContent-Length: {}\r\nConnection: close\r\n\r\n",
        body_bytes.len()
    );
    stream
        .write_all(request.as_bytes())
        .and_then(|_| stream.write_all(&body_bytes))
        .map_err(|err| format!("Engine-Request konnte nicht geschrieben werden: {err}"))?;

    let mut raw = Vec::new();
    stream
        .read_to_end(&mut raw)
        .map_err(|err| format!("Engine-Antwort konnte nicht gelesen werden: {err}"))?;

    parse_http_response(&raw)
}

fn parse_http_response(raw: &[u8]) -> Result<EngineHttpResponse, String> {
    let separator = raw
        .windows(4)
        .position(|window| window == b"\r\n\r\n")
        .ok_or_else(|| "Engine-Antwort enthaelt keinen HTTP-Header.".to_string())?;
    let (header_bytes, body_with_separator) = raw.split_at(separator);
    let body_bytes = &body_with_separator[4..];
    let header = String::from_utf8_lossy(header_bytes);
    let status = header
        .lines()
        .next()
        .and_then(|line| line.split_whitespace().nth(1))
        .and_then(|status| status.parse::<u16>().ok())
        .ok_or_else(|| "Engine-Antwort enthaelt keinen HTTP-Status.".to_string())?;

    let body_payload = if header
        .to_ascii_lowercase()
        .contains("transfer-encoding: chunked")
    {
        decode_chunked(body_bytes)?
    } else {
        body_bytes.to_vec()
    };

    let body = serde_json::from_slice::<Value>(&body_payload)
        .unwrap_or_else(|_| Value::String(String::from_utf8_lossy(&body_payload).into_owned()));

    Ok(EngineHttpResponse {
        http_status: status,
        body,
    })
}

fn decode_chunked(raw: &[u8]) -> Result<Vec<u8>, String> {
    let mut offset = 0;
    let mut decoded = Vec::new();

    loop {
        let line_end = find_crlf(&raw[offset..])
            .ok_or_else(|| "Chunked Engine-Antwort ist unvollstaendig.".to_string())?
            + offset;
        let size_line = String::from_utf8_lossy(&raw[offset..line_end]);
        let size_text = size_line.split(';').next().unwrap_or("").trim();
        let size = usize::from_str_radix(size_text, 16)
            .map_err(|err| format!("Chunk-Groesse konnte nicht gelesen werden: {err}"))?;
        offset = line_end + 2;

        if size == 0 {
            break;
        }

        if raw.len() < offset + size + 2 {
            return Err("Chunked Engine-Antwort endet zu frueh.".to_string());
        }
        decoded.extend_from_slice(&raw[offset..offset + size]);
        offset += size + 2;
    }

    Ok(decoded)
}

fn find_crlf(bytes: &[u8]) -> Option<usize> {
    bytes.windows(2).position(|window| window == b"\r\n")
}

fn stop_child(child: &mut Child) {
    let _ = child.kill();
    let _ = child.wait();
}

fn base_url(port: u16) -> String {
    format!("http://127.0.0.1:{port}")
}

fn sidecar_file_name() -> String {
    executable_name(&format!("{SIDECAR_BASE_NAME}-{}", target_triple()))
}

fn executable_name(base: &str) -> String {
    if cfg!(windows) {
        format!("{base}.exe")
    } else {
        base.to_string()
    }
}

fn target_triple() -> &'static str {
    match (env::consts::OS, env::consts::ARCH) {
        ("macos", "aarch64") => "aarch64-apple-darwin",
        ("macos", "x86_64") => "x86_64-apple-darwin",
        ("windows", "aarch64") => "aarch64-pc-windows-msvc",
        ("windows", "x86_64") => "x86_64-pc-windows-msvc",
        ("linux", "aarch64") => "aarch64-unknown-linux-gnu",
        ("linux", "x86_64") => "x86_64-unknown-linux-gnu",
        _ => "x86_64-unknown-linux-gnu",
    }
}

#[allow(dead_code)]
fn _path_exists(path: &Path) -> bool {
    fs::metadata(path).is_ok()
}
