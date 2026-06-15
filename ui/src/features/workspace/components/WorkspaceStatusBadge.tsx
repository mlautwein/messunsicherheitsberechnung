import { Badge } from "@/components/ui/badge";
import { useT } from "@/shared/i18n";
import type { WorkspaceStatus } from "../workspace-status";

/** Badge-Variante je Lebenszyklus-Status (rein visuell). */
const VARIANT: Record<WorkspaceStatus, "outline" | "secondary" | "warning" | "success" | "info"> = {
  none: "outline",
  new: "secondary",
  modified: "warning",
  saved: "success",
  demo: "info",
};

/**
 * Sichtbarer Workspace-Status (Kein Projekt / Neu / Geändert / Gespeichert /
 * Demo). Reine Anzeige aus dem abgeleiteten Status.
 */
export function WorkspaceStatusBadge({ status }: { status: WorkspaceStatus }) {
  const t = useT();
  return (
    <Badge variant={VARIANT[status]} data-testid="workspace-status-badge">
      {t.workspace.status[status]}
    </Badge>
  );
}
