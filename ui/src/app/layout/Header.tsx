import { Moon, Sun, FlaskConical, Circle, PanelRightClose, PanelRightOpen } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useUiStore, effectiveCollapsed } from "@/stores/ui-store";
import { useProjectStore } from "@/stores/project-store";
import { useIsWideLayout } from "@/shared/hooks/use-media-query";
import { useT } from "@/shared/i18n";

/**
 * Projekt-Kontextleiste (Header): App-Titel, aktives Projekt + geändert-Status,
 * Provenance-Badge bei synthetischen Daten, Theme-Umschalter.
 * Liest nur Zustand — keine Engine-Aufrufe.
 */
export function Header() {
  const t = useT();
  const theme = useUiStore((s) => s.theme);
  const toggleTheme = useUiStore((s) => s.toggleTheme);
  const storedRailCollapsed = useUiStore((s) => s.resultRailCollapsed);
  const overlayOpen = useUiStore((s) => s.resultRailOverlayOpen);
  const setRailCollapsed = useUiStore((s) => s.setResultRailCollapsed);
  const setOverlayOpen = useUiStore((s) => s.setResultRailOverlayOpen);
  const project = useProjectStore((s) => s.project);
  const isDirty = useProjectStore((s) => s.isDirty);
  const dataProvenance = useProjectStore((s) => s.uiMetadata.dataProvenance);
  const isWide = useIsWideLayout();
  const railCollapsed = effectiveCollapsed(storedRailCollapsed, isWide);

  const projectName = project?.name ?? t.shell.noProject;
  const themeLabel = theme === "dark" ? t.shell.themeLight : t.shell.themeDark;
  const railExpanded = isWide ? !railCollapsed : overlayOpen;
  const railHeaderToggleLabel = railExpanded
    ? isWide
      ? t.shell.resultRailHeaderCollapse
      : t.shell.resultRailHeaderClose
    : t.shell.resultRailHeaderExpand;
  const toggleRail = () => {
    if (isWide) {
      setRailCollapsed(!railCollapsed);
      return;
    }
    setOverlayOpen(!overlayOpen);
  };

  return (
    <header className="flex h-14 items-center justify-between gap-4 border-b border-border bg-card px-4">
      <div className="flex min-w-0 items-center gap-3">
        <FlaskConical className="size-5 shrink-0 text-primary" aria-hidden />
        <span className="shrink-0 text-base font-semibold">{t.appName}</span>
        <span className="text-border" aria-hidden>
          /
        </span>
        <span
          className="flex min-w-0 items-center gap-1.5 text-sm text-muted-foreground"
          title={projectName}
          aria-live="polite"
        >
          <span className="min-w-0 truncate">{projectName}</span>
          {isDirty ? (
            <Circle className="size-2 shrink-0 fill-warning text-warning" aria-label={t.shell.unsavedChanges} />
          ) : null}
        </span>
        {project && dataProvenance === "synthetic" ? (
          <Badge variant="info" className="shrink-0">
            {t.shell.syntheticBadge}
          </Badge>
        ) : null}
      </div>

      <div className="flex items-center gap-1">
        <Button
          type="button"
          variant="ghost"
          size="icon"
          onClick={toggleRail}
          aria-controls={isWide ? "result-rail-panel" : "result-rail-overlay"}
          aria-expanded={railExpanded}
          aria-label={railHeaderToggleLabel}
          title={railHeaderToggleLabel}
        >
          {railExpanded ? <PanelRightClose className="size-4" /> : <PanelRightOpen className="size-4" />}
        </Button>
        <Button
          type="button"
          variant="ghost"
          size="icon"
          onClick={toggleTheme}
          aria-label={themeLabel}
          title={themeLabel}
        >
          {theme === "dark" ? <Sun className="size-4" /> : <Moon className="size-4" />}
        </Button>
      </div>
    </header>
  );
}
