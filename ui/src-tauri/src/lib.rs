use serde::{Deserialize, Serialize};
use serde_json::Value;
use std::{
    env, fs,
    io::{Read, Write},
    net::{SocketAddr, TcpStream},
    path::{Path, PathBuf},
    process::{Child, Command, Stdio},
    sync::Mutex,
    time::{Duration, Instant},
};
use tauri::{Manager, WindowEvent};

const SIDECAR_BASE_NAME: &str = "engine-host";

#[derive(Default)]
struct EngineSidecar {
    process: Mutex<Option<EngineProcess>>,
}

struct EngineProcess {
    child: Child,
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
    port: u16,
    formula_directory: String,
    sidecar_path: String,
    healthy: bool,
    restarted: bool,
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
) -> Result<EngineSidecarStatus, String> {
    let port = validate_port(config.engine_port)?;
    let formula_dir = resolve_formula_dir(&app, config.formula_profile_path.as_deref())?;
    let executable = resolve_sidecar_path(&app)?;

    let mut guard = state
        .process
        .lock()
        .map_err(|_| "Engine-Sidecar-State ist gesperrt.".to_string())?;

    let mut restarted = false;
    let mut needs_start = true;

    if let Some(process) = guard.as_mut() {
        let still_running = process
            .child
            .try_wait()
            .map_err(|err| format!("Engine-Sidecar-Status konnte nicht gelesen werden: {err}"))?
            .is_none();
        let same_config = still_running
            && process.port == port
            && process.formula_dir == formula_dir
            && process.executable == executable;

        if same_config {
            needs_start = false;
        } else {
            stop_child(&mut process.child);
            *guard = None;
            restarted = true;
        }
    }

    if needs_start {
        let child = Command::new(&executable)
            .arg("--http-port")
            .arg(port.to_string())
            .arg("--formula-dir")
            .arg(&formula_dir)
            .stdin(Stdio::null())
            .stdout(Stdio::null())
            .stderr(Stdio::null())
            .spawn()
            .map_err(|err| format!("Engine-Sidecar konnte nicht gestartet werden: {err}"))?;

        *guard = Some(EngineProcess {
            child,
            port,
            formula_dir: formula_dir.clone(),
            executable: executable.clone(),
        });
        restarted = true;
    }

    drop(guard);
    let healthy = wait_for_health(port, Duration::from_secs(15))?;

    Ok(EngineSidecarStatus {
        base_url: base_url(port),
        port,
        formula_directory: formula_dir.to_string_lossy().into_owned(),
        sidecar_path: executable.to_string_lossy().into_owned(),
        healthy,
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
            if matches!(event, WindowEvent::CloseRequested { .. }) {
                window.state::<EngineSidecar>().stop();
            }
        })
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}

fn validate_port(port: u16) -> Result<u16, String> {
    if port < 1024 {
        return Err("Engine-Port muss zwischen 1024 und 65535 liegen.".to_string());
    }
    Ok(port)
}

fn current_port(state: &tauri::State<'_, EngineSidecar>) -> Result<u16, String> {
    let guard = state
        .process
        .lock()
        .map_err(|_| "Engine-Sidecar-State ist gesperrt.".to_string())?;
    guard
        .as_ref()
        .map(|process| process.port)
        .ok_or_else(|| "Engine-Sidecar ist noch nicht gestartet.".to_string())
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

fn wait_for_health(port: u16, timeout: Duration) -> Result<bool, String> {
    let started = Instant::now();
    let mut last_error = None;

    while started.elapsed() <= timeout {
        match send_engine_request(port, "GET", "/health", None) {
            Ok(response)
                if response.http_status == 200
                    && response.body["result"]["status"].as_str() == Some("ok") =>
            {
                return Ok(true);
            }
            Ok(response) => {
                last_error = Some(format!("Health HTTP {}", response.http_status));
            }
            Err(err) => {
                last_error = Some(err);
            }
        }
        std::thread::sleep(Duration::from_millis(120));
    }

    Err(format!(
        "Engine-Sidecar wurde nicht rechtzeitig bereit: {}",
        last_error.unwrap_or_else(|| "kein Health-Ergebnis".to_string())
    ))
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
