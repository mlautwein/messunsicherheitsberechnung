import type { DomainWarning } from "@/schemas";
import { useUiStore } from "@/stores/ui-store";
import { useCalculationStore } from "@/stores/calculation-store";
import { WarningPanel } from "@/components/WarningPanel";
import { useT } from "@/shared/i18n";

// Stabile Referenz: ein per-render neu erzeugtes `[]` im Selector wuerde Zustand
// jede Runde "Aenderung" melden und eine Endlosschleife ausloesen.
const EMPTY: DomainWarning[] = [];

/**
 * Aufklappbarer Warnungs-Hub ueber der Statusleiste. Zeigt die Domain-Warnungen
 * der letzten Engine-Antwort (calculation-store) — die UI erzeugt keine eigenen.
 */
export function WarningHub() {
  const t = useT();
  const open = useUiStore((s) => s.warningHubOpen);
  const warnings = useCalculationStore((s) => s.result?.warnings ?? EMPTY);
  if (!open) return null;
  return (
    <div
      id="warning-hub"
      role="region"
      aria-label={t.shell.warningHubLabel}
      className="max-h-64 overflow-y-auto border-t border-border bg-card px-4 py-3"
    >
      <WarningPanel warnings={warnings} />
    </div>
  );
}
