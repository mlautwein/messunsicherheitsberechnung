import { FileDown } from "lucide-react";
import { EmptyState } from "@/components/EmptyState";

/**
 * Berichts-Export. Phase 2.1: Platzhalter.
 * Designregel: Berichte (inkl. PDF) erzeugt AUSSCHLIESSLICH die Engine
 * (reports:export). Die UI waehlt nur Format/Pfad und zeigt das Resultat —
 * sie rendert/erzeugt nie selbst Audit-Inhalt (docs/15, Abschnitt 7.2).
 */
export function ReportExportPanel() {
  return (
    <EmptyState
      icon={FileDown}
      title="Berichtsexport"
      description="Format-/Pfadwahl und Engine-Export folgen mit dem reports-Feature (Phase 2.2)."
    />
  );
}
