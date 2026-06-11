import { Sigma } from "lucide-react";
import { EmptyState } from "@/components/EmptyState";
import { strings } from "@/shared/i18n/strings";

/**
 * Rechte Ergebnis-Rail. Phase 2.1: leer (kein Ergebnis vorhanden).
 * Spaeter zeigt sie das Live-Ergebnis (u_c, U, rel. %) + Warnungszaehler aus der
 * Engine-Antwort — niemals selbst berechnete Werte.
 */
export function ResultRail() {
  return (
    <aside
      aria-label="Ergebnisuebersicht"
      className="hidden h-full w-80 shrink-0 flex-col gap-3 overflow-y-auto border-l border-border bg-background p-4 lg:flex"
    >
      <h2 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
        Ergebnis
      </h2>
      <EmptyState
        icon={Sigma}
        title={strings.shell.resultRailEmpty}
        description={strings.shell.resultRailHint}
      />
    </aside>
  );
}
