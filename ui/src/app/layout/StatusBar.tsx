import { useEffect, useRef } from "react";
import { TriangleAlert } from "lucide-react";
import { EngineStatusBadge } from "@/components/EngineStatusBadge";
import { useEngineVersion } from "@/shared/hooks/use-engine-version";
import { useUiStore } from "@/stores/ui-store";
import { useCalculationStore } from "@/stores/calculation-store";
import { useT } from "@/shared/i18n";
import { cn } from "@/shared/lib/utils";

/**
 * Fusszeile: Engine-Health, Vertrags-/Engine-Version, Warnungs-Hub-Schalter.
 * Liest nur Status, keine Fachdaten.
 */
export function StatusBar() {
  const t = useT();
  const warningHubOpen = useUiStore((s) => s.warningHubOpen);
  const setWarningHubOpen = useUiStore((s) => s.setWarningHubOpen);
  const warningCount = useCalculationStore((s) => s.result?.warnings.length ?? 0);
  const warningButtonRef = useRef<HTMLButtonElement>(null);

  const version = useEngineVersion();

  useEffect(() => {
    if (!warningHubOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      setWarningHubOpen(false);
      window.setTimeout(() => warningButtonRef.current?.focus(), 0);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [setWarningHubOpen, warningHubOpen]);

  return (
    <div className="flex h-8 items-center justify-between gap-4 border-t border-border bg-card px-4 text-xs text-muted-foreground">
      <div className="flex items-center gap-4">
        <EngineStatusBadge />
        {version.data ? (
          <span className="font-mono">
            schema {version.data.schemaVersion} · engine {version.data.engine.version}
          </span>
        ) : null}
      </div>

      <button
        ref={warningButtonRef}
        type="button"
        onClick={() => setWarningHubOpen(!warningHubOpen)}
        aria-controls="warning-hub"
        aria-expanded={warningHubOpen}
        className={cn(
          "inline-flex items-center gap-1.5 rounded px-2 py-0.5 transition-colors hover:bg-accent",
          warningHubOpen && "bg-accent text-accent-foreground",
        )}
      >
        <TriangleAlert className="size-3.5" aria-hidden />
        {t.shell.warnings}
        {warningCount > 0 ? (
          <span className="ml-1 rounded bg-warning px-1.5 font-medium text-warning-foreground">
            {warningCount}
          </span>
        ) : null}
      </button>
    </div>
  );
}
