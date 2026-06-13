/**
 * Berichtsexport gegen die echte Engine (POST /v1/reports:export).
 *
 * Designregel (docs/15, Abschnitt 7.2 / 8.2): Der Bericht (PDF/JSON/CSV) wird
 * AUSSCHLIESSLICH von der Engine erzeugt. Die UI sendet nur das Projekt, das
 * Format und den Zielpfad und zeigt das Resultat (path/format/bytes). Es wird im
 * Frontend nichts gerendert, gerechnet oder serialisiert.
 */
import { useMutation } from "@tanstack/react-query";
import { exportReport, type ReportFormat } from "@/api";
import { useProjectStore } from "@/stores/project-store";
import { useSessionStore } from "@/stores/session-store";

export interface ExportArgs {
  format: ReportFormat;
  path: string;
}

export function useExportReport() {
  const project = useProjectStore((s) => s.project);
  return useMutation({
    mutationFn: ({ format, path }: ExportArgs) => {
      if (!project) return Promise.reject(new Error("Kein Projekt geladen."));
      return exportReport(project, format, path);
    },
    // Sitzungssignal für die Projekt-Checkliste (docs/17 §3.1).
    onSuccess: (response) => useSessionStore.getState().markExported(response.metadata ?? null),
  });
}
