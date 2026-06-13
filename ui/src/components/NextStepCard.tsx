import { Link } from "react-router-dom";
import { ArrowRight, CheckCircle2 } from "lucide-react";
import { useProjectStatus } from "@/features/project/use-project-status";
import { STEP_ROUTES } from "@/components/ProjectChecklist";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { useT, type Messages } from "@/shared/i18n";
import type { ProjectStepStatus } from "@/features/project/project-status";

/** Beschriftung des nächsten Schritts (stale-Berechnung hat eigenen Text). */
export function nextStepLabel(t: Messages, step: ProjectStepStatus): string {
  if (step.id === "berechnung" && step.state === "stale") return t.nextStep.berechnungStale;
  return t.nextStep[step.id];
}

/**
 * „Nächster Schritt"-Karte (docs/17 §3.2, Teil B2): zeigt jederzeit, was im
 * Workflow als Nächstes fehlt, mit direktem Sprunglink.
 */
export function NextStepCard({ className }: { className?: string }) {
  const t = useT();
  const { nextStep, hasProject } = useProjectStatus();

  if (!hasProject) return null;

  return (
    <Card className={className} data-testid="next-step-card">
      <CardContent className="flex flex-wrap items-center justify-between gap-3 p-4">
        <div className="flex min-w-0 items-center gap-3">
          {nextStep ? (
            <ArrowRight className="size-5 shrink-0 text-primary" aria-hidden />
          ) : (
            <CheckCircle2 className="size-5 shrink-0 text-success" aria-hidden />
          )}
          <div className="min-w-0">
            <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
              {t.nextStep.title}
            </p>
            <p className="truncate text-sm font-medium">
              {nextStep ? nextStepLabel(t, nextStep) : t.nextStep.allDone}
            </p>
          </div>
        </div>
        {nextStep ? (
          <Button asChild size="sm">
            <Link to={STEP_ROUTES[nextStep.id]}>{t.nextStep.goTo(t.steps[nextStep.id])}</Link>
          </Button>
        ) : null}
      </CardContent>
    </Card>
  );
}
