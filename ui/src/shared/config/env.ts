/**
 * Laufzeitkonfiguration der Engine-Verbindung.
 * Im Tauri-Betrieb wird die Basis-URL spaeter zur Laufzeit vom Host ueberschrieben
 * (gewaehlter Sidecar-Port); hier nur der Entwicklungs-/Fallback-Default.
 */
export const DEFAULT_ENGINE_BASE_URL: string =
  import.meta.env.VITE_ENGINE_BASE_URL ?? "http://127.0.0.1:5217";

let engineBaseUrl = DEFAULT_ENGINE_BASE_URL;

export function getEngineBaseUrl(): string {
  return engineBaseUrl;
}

export function setEngineBaseUrl(baseUrl: string): void {
  engineBaseUrl = baseUrl.replace(/\/$/, "");
}

export const ENGINE_BASE_URL = DEFAULT_ENGINE_BASE_URL;

/** Erwartete Vertragsversion; jede Antwort muss exakt diese tragen. */
export const ENGINE_SCHEMA_VERSION = "1.0" as const;
