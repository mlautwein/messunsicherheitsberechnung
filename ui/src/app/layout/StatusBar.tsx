import { useEffect, useRef, type ReactNode } from "react";
import { TriangleAlert } from "lucide-react";
import { EngineStatusBadge } from "@/components/EngineStatusBadge";
import { useEngineVersion } from "@/shared/hooks/use-engine-version";
import { useUiStore } from "@/stores/ui-store";
import { useCalculationStore } from "@/stores/calculation-store";
import { useProjectStore } from "@/stores/project-store";
import { useSettingsStore } from "@/stores/settings-store";
import { useSessionStore } from "@/stores/session-store";
import { useT } from "@/shared/i18n";
import { cn } from "@/shared/lib/utils";

/**
 * Fusszeile (StatusBar 2.0, docs/17 §2/§3): Engine-Health, Vertrags-/Engine-
 * Version, kompakter Projektkontext (aktives Profil, Sprache, Datenquelle,
 * berechnet/validiert) und Warnungs-Hub-Schalter.
 *
 * REINE Anzeige aus bestehenden Stores — keine Fachlogik, keine Berechnung
 * (docs/17 §10). Der Kontext-Cluster blendet sich auf schmalen Fenstern aus.
 */
export function StatusBar() {
  const t = useT();
  const warningHubOpen = useUiStore((s) => s.warningHubOpen);
  const setWarningHubOpen = useUiStore((s) => s.setWarningHubOpen);
  const warningCount = useCalculationStore((s) => s.result?.warnings.length ?? 0);
  const hasResult = useCalculationStore((s) => s.result !== null);
  const project = useProjectStore((s) => s.project);
  const dataProvenance = useProjectStore((s) => s.uiMetadata.dataProvenance);
  const language = useSettingsStore((s) => s.language);
  const validationRan = useSessionStore((s) => s.validationRan);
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

  const sb = t.shell.statusBar;
  const sourceValue = !project
    ? t.common.dash
    : dataProvenance === "synthetic"
      ? sb.sourceDemo
      : sb.sourceReal;

  return (
    <div className="flex h-8 items-center justify-between gap-4 border-t border-border bg-card px-4 text-xs text-muted-foreground">
      <div className="flex min-w-0 items-center gap-4 overflow-hidden">
        <EngineStatusBadge />
        {version.data ? (
          <span className="hidden font-mono sm:inline">
            schema {version.data.schemaVersion} · engine {version.data.engine.version}
          </span>
        ) : null}
        <span aria-hidden className="hidden h-4 w-px shrink-0 bg-border lg:block" />
        <div
          className="hidden min-w-0 items-center gap-3 lg:flex"
          data-testid="status-bar-info"
        >
          <StatusItem label={sb.profile}>
            <span
              className="max-w-[12rem] truncate font-mono"
              title={project?.calculationProfileId ?? undefined}
            >
              {project ? project.calculationProfileId : t.common.dash}
            </span>
          </StatusItem>
          <StatusItem label={sb.language}>{language.toUpperCase()}</StatusItem>
          <StatusItem label={sb.source}>{sourceValue}</StatusItem>
          <StatusItem label={sb.calculated}>{hasResult ? t.common.yes : t.common.no}</StatusItem>
          <StatusItem label={sb.validated}>{validationRan ? t.common.yes : t.common.no}</StatusItem>
        </div>
      </div>

      <button
        ref={warningButtonRef}
        type="button"
        onClick={() => setWarningHubOpen(!warningHubOpen)}
        aria-controls="warning-hub"
        aria-expanded={warningHubOpen}
        className={cn(
          "inline-flex shrink-0 items-center gap-1.5 rounded px-2 py-0.5 transition-colors hover:bg-accent",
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

/** Kompaktes „Label: Wert"-Paar für den StatusBar-Kontext. */
function StatusItem({ label, children }: { label: string; children: ReactNode }) {
  return (
    <span className="flex min-w-0 items-center gap-1 whitespace-nowrap">
      <span className="text-muted-foreground/70">{label}:</span>
      <span className="font-medium text-foreground">{children}</span>
    </span>
  );
}
