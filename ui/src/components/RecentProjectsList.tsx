import { FolderOpen, X } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { EngineErrorAlert } from "@/components/EngineErrorAlert";
import { useLoadProject } from "@/features/project";
import { useRecentProjectsStore, type RecentProjectEntry } from "@/stores/mru-store";
import { useSettingsStore } from "@/stores/settings-store";
import { cn } from "@/shared/lib/utils";

interface RecentProjectsListProps {
  title?: string;
  description?: string;
  showRemoveActions?: boolean;
  className?: string;
}

export function RecentProjectsList({
  title = "Zuletzt geoeffnete Projekte",
  description = "Schneller Zugriff auf kuerzlich geladene oder gespeicherte Projekte.",
  showRemoveActions = false,
  className,
}: RecentProjectsListProps) {
  const entries = useRecentProjectsStore((s) => s.entries);
  const remove = useRecentProjectsStore((s) => s.remove);
  const locale = useSettingsStore((s) => s.locale);
  const load = useLoadProject();

  return (
    <Card className={className}>
      <CardHeader>
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div>
            <CardTitle className="text-sm">{title}</CardTitle>
            <CardDescription>{description}</CardDescription>
          </div>
          <Badge variant="outline">{entries.length} / 10</Badge>
        </div>
      </CardHeader>
      <CardContent className="space-y-3">
        {entries.length === 0 ? (
          <p className="rounded-md border border-dashed border-border px-3 py-4 text-sm text-muted-foreground">
            Noch keine zuletzt geoeffneten Projekte.
          </p>
        ) : (
          <ul className="space-y-2">
            {entries.map((entry) => (
              <li key={entry.path} className="flex items-stretch gap-2">
                <button
                  type="button"
                  className={cn(
                    "min-w-0 flex-1 rounded-md border border-border bg-background px-3 py-2 text-left text-sm transition-colors hover:bg-accent hover:text-accent-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                    entry.exists ? "" : "border-warning/50 bg-warning/10",
                  )}
                  onClick={() => load.mutate(entry.path)}
                  aria-label={`Projekt oeffnen ${entry.projectName}`}
                >
                  <span className="flex min-w-0 items-start justify-between gap-3">
                    <span className="min-w-0">
                      <span className="block truncate font-medium">{entry.projectName}</span>
                      <span className="block truncate text-xs text-muted-foreground">
                        {entry.analyte || entry.matrix ? [entry.analyte, entry.matrix].filter(Boolean).join(" / ") : "Keine Analyt-/Matrixangabe"}
                      </span>
                      <span className="block truncate text-xs text-muted-foreground">{entry.path}</span>
                    </span>
                    <span className="flex shrink-0 flex-col items-end gap-1">
                      <RecentProjectStatus entry={entry} />
                      <span className="text-xs text-muted-foreground">{formatDate(entry.lastUsedAt, locale)}</span>
                    </span>
                  </span>
                </button>
                {showRemoveActions ? (
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    aria-label={`Aus Liste entfernen ${entry.projectName}`}
                    onClick={() => remove(entry.path)}
                  >
                    <X className="size-4" aria-hidden />
                  </Button>
                ) : null}
              </li>
            ))}
          </ul>
        )}

        {load.isError ? (
          <div className="space-y-2">
            <EngineErrorAlert error={load.error} />
            <Button type="button" variant="outline" size="sm" onClick={() => load.reset()}>
              Fehler ausblenden
            </Button>
          </div>
        ) : null}

        {load.isPending ? (
          <p className="flex items-center gap-2 text-sm text-muted-foreground">
            <FolderOpen className="size-4" aria-hidden />
            Projekt wird geladen...
          </p>
        ) : null}
      </CardContent>
    </Card>
  );
}

function RecentProjectStatus({ entry }: { entry: RecentProjectEntry }) {
  if (!entry.exists) {
    return <Badge variant="warning">Fehlt</Badge>;
  }

  return (
    <Badge variant={entry.lastAction === "saved" ? "success" : "secondary"}>
      {entry.lastAction === "saved" ? "Gespeichert" : "Geoeffnet"}
    </Badge>
  );
}

function formatDate(value: string, locale: string): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "Zeitpunkt unbekannt";
  return new Intl.DateTimeFormat(locale, { dateStyle: "short", timeStyle: "short" }).format(date);
}
