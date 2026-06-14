import { Link } from "react-router-dom";
import { FlaskConical, FolderOpen, Sparkles, Wand2 } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { routes } from "@/app/routes";
import { useOpenDemoProject } from "@/features/project/use-open-demo";
import { useUiStore } from "@/stores/ui-store";
import { useT } from "@/shared/i18n";
import { cn } from "@/shared/lib/utils";

/**
 * First-Run-/Leerzustand-Einstieg (docs/17 §3.3/§9, Teil B4):
 * drei gleichwertige Türen — Demo, Assistent, Laden — plus Kurzbeschreibung
 * der Anwendung. Erscheint, solange kein Projekt geladen ist; das
 * First-Run-Flag steuert nur den ausführlichen Intro-Text.
 */
export function FirstRunCards() {
  const t = useT();
  const firstRunSeen = useUiStore((s) => s.firstRunSeen);
  const markFirstRunSeen = useUiStore((s) => s.markFirstRunSeen);
  const showDemoData = useUiStore((s) => s.showDemoData);
  const openDemo = useOpenDemoProject();

  return (
    <Card data-testid="first-run-cards">
      <CardContent className="space-y-4 p-6">
        <div className="flex items-start gap-3">
          <FlaskConical className="mt-1 size-6 shrink-0 text-primary" aria-hidden />
          <div>
            <h2 className="text-base font-semibold">{t.dashboard.welcomeTitle}</h2>
            {!firstRunSeen ? (
              <p className="mt-1 max-w-2xl text-sm text-muted-foreground">{t.dashboard.welcomeBody}</p>
            ) : null}
          </div>
        </div>

        <div className={cn("grid gap-3", showDemoData ? "sm:grid-cols-3" : "sm:grid-cols-2")}>
          <EntryCard
            icon={<Wand2 className="size-5 text-primary" aria-hidden />}
            title={t.dashboard.newProject}
            hint={t.dashboard.newProjectHint}
          >
            <Button asChild onClick={markFirstRunSeen}>
              <Link to={routes.projektWizard}>{t.dashboard.newProject}</Link>
            </Button>
          </EntryCard>
          <EntryCard
            icon={<FolderOpen className="size-5 text-muted-foreground" aria-hidden />}
            title={t.dashboard.loadProject}
            hint={t.dashboard.loadProjectHint}
          >
            <Button asChild variant="outline" onClick={markFirstRunSeen}>
              <Link to={routes.projekt}>{t.dashboard.loadProject}</Link>
            </Button>
          </EntryCard>
          {showDemoData ? (
            <EntryCard
              icon={<Sparkles className="size-5 text-info" aria-hidden />}
              title={t.dashboard.openDemo}
              hint={t.dashboard.openDemoHint}
            >
              <Button variant="outline" onClick={openDemo}>
                {t.dashboard.openDemo}
              </Button>
            </EntryCard>
          ) : null}
        </div>
      </CardContent>
    </Card>
  );
}

function EntryCard({
  icon,
  title,
  hint,
  children,
}: {
  icon: React.ReactNode;
  title: string;
  hint: string;
  children: React.ReactNode;
}) {
  return (
    <div className="flex flex-col gap-2 rounded-md border border-border p-4">
      <div className="flex items-center gap-2">
        {icon}
        <span className="text-sm font-medium">{title}</span>
      </div>
      <p className="flex-1 text-xs text-muted-foreground">{hint}</p>
      <div>{children}</div>
    </div>
  );
}
