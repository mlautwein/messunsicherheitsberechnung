import { useEffect } from "react";
import { useProjectStore } from "@/stores/project-store";
import { isTauriRuntime } from "@/shared/lib/tauri";

/**
 * P0 Datenverlust-Stopp: verhindert, dass ungespeicherte Aenderungen still
 * verloren gehen.
 *
 * - Web/Browser (Mindestschutz): native `beforeunload`-Warnung, wenn der
 *   project-store als geaendert markiert ist.
 * - Tauri-Desktop: faengt `CloseRequested` ab und zeigt einen
 *   Bestaetigungsdialog (Verwerfen/Abbrechen). Ohne Bestaetigung bleibt das
 *   Fenster offen.
 *
 * Liest ausschliesslich `project-store.isDirty` — keine Fachlogik, keine
 * Berechnung, keine Engine-Aufrufe.
 */
export function useUnsavedChangesGuard(): void {
  // Web-/Browser-Mindestschutz (gilt auch im Tauri-WebView bei Reload/Navigation).
  useEffect(() => {
    const handleBeforeUnload = (event: BeforeUnloadEvent) => {
      if (!useProjectStore.getState().isDirty) return;
      // Native Warnung erzwingen. Der Text ist browserseitig generisch.
      event.preventDefault();
      event.returnValue = "";
    };

    window.addEventListener("beforeunload", handleBeforeUnload);
    return () => window.removeEventListener("beforeunload", handleBeforeUnload);
  }, []);

  // Tauri-Desktop: Fenster-Schliessen abfangen und nur nach Bestaetigung zulassen.
  useEffect(() => {
    if (!isTauriRuntime()) return;

    let disposed = false;
    let unlisten: (() => void) | undefined;

    void (async () => {
      try {
        const [{ getCurrentWindow }, { ask }] = await Promise.all([
          import("@tauri-apps/api/window"),
          import("@tauri-apps/plugin-dialog"),
        ]);
        const appWindow = getCurrentWindow();

        const handle = await appWindow.onCloseRequested(async (event) => {
          if (!useProjectStore.getState().isDirty) return; // sauber -> normal schliessen
          event.preventDefault(); // Schliessen zunaechst verhindern

          const discard = await ask(
            "Es gibt ungespeicherte Aenderungen. Diese gehen beim Schliessen unwiderruflich verloren.",
            {
              title: "Ungespeicherte Aenderungen",
              kind: "warning",
              okLabel: "Verwerfen und schliessen",
              cancelLabel: "Abbrechen",
            },
          );

          if (discard) {
            // destroy() schliesst ohne erneutes CloseRequested -> kein Re-Trigger.
            await appWindow.destroy();
          }
        });

        if (disposed) handle();
        else unlisten = handle;
      } catch (error) {
        // Tauri-API nicht verfuegbar: der beforeunload-Schutz bleibt aktiv.
        console.error("Schliess-Schutz (Tauri) konnte nicht registriert werden.", error);
      }
    })();

    return () => {
      disposed = true;
      unlisten?.();
    };
  }, []);
}
