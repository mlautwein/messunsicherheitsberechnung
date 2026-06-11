import { useUiStore } from "@/stores/ui-store";
import { WarningPanel } from "@/components/WarningPanel";

/**
 * Aufklappbarer Warnungs-Hub ueber der Statusleiste. Phase 2.1: leer
 * (keine Warnungen, da noch keine Berechnung). Bezieht Warnungen spaeter
 * ausschliesslich aus `result.warnings`.
 */
export function WarningHub() {
  const open = useUiStore((s) => s.warningHubOpen);
  if (!open) return null;
  return (
    <div className="max-h-64 overflow-y-auto border-t border-border bg-card px-4 py-3">
      <WarningPanel warnings={[]} />
    </div>
  );
}
