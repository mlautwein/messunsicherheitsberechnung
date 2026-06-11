import { Moon, Sun, FlaskConical, Circle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useUiStore } from "@/stores/ui-store";
import { useProjectStore } from "@/stores/project-store";
import { strings } from "@/shared/i18n/strings";

/**
 * Projekt-Kontextleiste (Header): App-Titel, aktives Projekt + geaendert-Status,
 * Theme-Umschalter. Liest nur Zustand — keine Engine-Aufrufe.
 */
export function Header() {
  const theme = useUiStore((s) => s.theme);
  const toggleTheme = useUiStore((s) => s.toggleTheme);
  const project = useProjectStore((s) => s.project);
  const isDirty = useProjectStore((s) => s.isDirty);

  const projectName = project?.name ?? strings.shell.noProject;

  return (
    <header className="flex h-14 items-center justify-between gap-4 border-b border-border bg-card px-4">
      <div className="flex items-center gap-3">
        <FlaskConical className="size-5 text-primary" aria-hidden />
        <span className="text-base font-semibold">{strings.appName}</span>
        <span className="text-border" aria-hidden>
          /
        </span>
        <span className="flex items-center gap-1.5 text-sm text-muted-foreground">
          {projectName}
          {isDirty ? (
            <Circle className="size-2 fill-warning text-warning" aria-label="ungespeicherte Aenderungen" />
          ) : null}
        </span>
      </div>

      <Button
        variant="ghost"
        size="icon"
        onClick={toggleTheme}
        aria-label={theme === "dark" ? "Helles Design" : "Dunkles Design"}
        title={theme === "dark" ? "Helles Design" : "Dunkles Design"}
      >
        {theme === "dark" ? <Sun className="size-4" /> : <Moon className="size-4" />}
      </Button>
    </header>
  );
}
