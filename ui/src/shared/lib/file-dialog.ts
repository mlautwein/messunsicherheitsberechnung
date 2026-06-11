/**
 * Datei-Dialoge ueber Tauri (echte Pfade) mit Browser-Dev-Fallback.
 *
 * Regel (docs/15, Abschnitt 7.1): Pfade fuer projects:load/save stammen
 * ausschliesslich aus dem Tauri-Dialog. Im reinen Browser (Dev/E2E) gibt es
 * keinen FS-Zugriff — dann liefert der Wrapper null und die UI nutzt ein
 * Text-Pfadfeld.
 */
import { isTauriRuntime } from "@/shared/lib/tauri";

export function isTauri(): boolean {
  return isTauriRuntime();
}

const jsonFilter = [{ name: "Projekt (JSON)", extensions: ["json"] }];

/** Datei zum Oeffnen waehlen. null = abgebrochen oder kein Tauri. */
export async function pickProjectToOpen(defaultPath?: string): Promise<string | null> {
  if (!isTauri()) return null;
  const { open } = await import("@tauri-apps/plugin-dialog");
  const selected = await open({ multiple: false, directory: false, defaultPath, filters: jsonFilter });
  return typeof selected === "string" ? selected : null;
}

/** Zielpfad zum Speichern waehlen. null = abgebrochen oder kein Tauri. */
export async function pickProjectToSave(defaultPath?: string): Promise<string | null> {
  if (!isTauri()) return null;
  const { save } = await import("@tauri-apps/plugin-dialog");
  const selected = await save({ defaultPath, filters: jsonFilter });
  return typeof selected === "string" ? selected : null;
}

/**
 * Zielpfad fuer einen Bericht waehlen (PDF/JSON/CSV). null = abgebrochen oder
 * kein Tauri (dann nutzt die UI das Text-Pfadfeld). Der Bericht wird NICHT hier
 * erzeugt — nur der Zielpfad gewaehlt; die Engine schreibt die Datei.
 */
export async function pickReportToSave(
  format: "pdf" | "json" | "csv",
  defaultPath?: string,
): Promise<string | null> {
  if (!isTauri()) return null;
  const { save } = await import("@tauri-apps/plugin-dialog");
  const selected = await save({
    defaultPath,
    filters: [{ name: `Bericht (${format.toUpperCase()})`, extensions: [format] }],
  });
  return typeof selected === "string" ? selected : null;
}

/** Verzeichnis waehlen (z. B. Referenzverzeichnis). null = abgebrochen/kein Tauri. */
export async function pickDirectory(defaultPath?: string): Promise<string | null> {
  if (!isTauri()) return null;
  const { open } = await import("@tauri-apps/plugin-dialog");
  const selected = await open({ directory: true, multiple: false, defaultPath });
  return typeof selected === "string" ? selected : null;
}
