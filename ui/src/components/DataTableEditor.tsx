import { Table } from "lucide-react";
import { EmptyState } from "@/components/EmptyState";

/**
 * Editierbare Tabelle fuer numerische Reihen (Replikate, observedValues,
 * Zusatzkomponenten). Phase 2.1: nur Geruest/Platzhalter — der funktionale
 * Editor (TanStack Table, CSV-Import) folgt mit den Features precision/bias.
 *
 * Designregel: zeigt nur Eingaben und allenfalls `n` (Anzahl). Es werden KEINE
 * Aggregate (Mittelwert/Streuung) im Frontend berechnet (docs/15, Abschnitt 8.1).
 */
interface DataTableEditorProps {
  title?: string;
}

export function DataTableEditor({ title = "Datentabelle" }: DataTableEditorProps) {
  return (
    <EmptyState
      icon={Table}
      title={title}
      description="Tabellen-Editor folgt mit den Eingabe-Features (Phase 2.2)."
    />
  );
}
