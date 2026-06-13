import { FolderOpen, X } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { EngineErrorAlert } from "@/components/EngineErrorAlert";
import { useLoadProject } from "@/features/project";
import { useRecentProjectsStore, type RecentProjectEntry } from "@/stores/mru-store";
import { useSettingsStore } from "@/stores/settings-store";
import { useT, type Messages } from "@/shared/i18n";
import { cn } from "@/shared/lib/utils";

interface RecentProjectsListProps {
  title?: string;
  description?: string;
  showRemoveActions?: boolean;
  className?: string;
}

export function RecentProjectsList({
  title,
  description,
  showRemoveActions = false,
  className,
}: RecentProjectsListProps) {
  const t = useT();
  const entries = useRecentProjectsStore((s) => s.entries);
  const remove = useRecentProjectsStore((s) => s.remove);
  const locale = useSettingsStore((s) => s.locale);
  const load = useLoadProject();
  title ??= t.recent.title;
  description ??= t.recent.description;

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
            {t.recent.empty}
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
                  aria-label={t.recent.openProject(entry.projectName)}
                >
                  <span className="flex min-w-0 items-start justify-between gap-3">
                    <span className="min-w-0">
                      <span className="block truncate font-medium" title={entry.projectName}>
                        {entry.projectName}
                      </span>
                      <span className="block truncate text-xs text-muted-foreground">
                        {entry.analyte || entry.matrix ? [entry.analyte, entry.matrix].filter(Boolean).join(" / ") : t.recent.noAnalyte}
                      </span>
                      <span className="block truncate text-xs text-muted-foreground" title={entry.path}>
                        {entry.path}
                      </span>
                    </span>
                    <span className="flex shrink-0 flex-col items-end gap-1">
                      <RecentProjectStatus entry={entry} />
                      <span className="text-xs text-muted-foreground">{formatDate(entry.lastUsedAt, locale, t)}</span>
                    </span>
                  </span>
                </button>
                {showRemoveActions ? (
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    aria-label={t.recent.removeFromList(entry.projectName)}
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
              {t.recent.hideError}
            </Button>
          </div>
        ) : null}

        {load.isPending ? (
          <p className="flex items-center gap-2 text-sm text-muted-foreground">
            <FolderOpen className="size-4" aria-hidden />
            {t.recent.loadingProject}
          </p>
        ) : null}
      </CardContent>
    </Card>
  );
}

function RecentProjectStatus({ entry }: { entry: RecentProjectEntry }) {
  const t = useT();
  if (!entry.exists) {
    return <Badge variant="warning">{t.recent.statusMissing}</Badge>;
  }

  return (
    <Badge variant={entry.lastAction === "saved" ? "success" : "secondary"}>
      {entry.lastAction === "saved" ? t.recent.statusSaved : t.recent.statusOpened}
    </Badge>
  );
}

function formatDate(value: string, locale: string, t: Messages): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return t.recent.timeUnknown;
  return new Intl.DateTimeFormat(locale, { dateStyle: "short", timeStyle: "short" }).format(date);
}
