import { Link } from "react-router-dom";
import { CheckCircle2, Circle, CircleDashed, MinusCircle, RefreshCw } from "lucide-react";
import { routes } from "@/app/routes";
import { useProjectStatus } from "@/features/project/use-project-status";
import type { ProjectStepId, StepState } from "@/features/project/project-status";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useT } from "@/shared/i18n";
import { cn } from "@/shared/lib/utils";

/**
 * Projekt-Checkliste (docs/17 §3.1/§9): abgeleitete Schritt-Stati mit
 * Sprunglinks. Reine Zustandsanzeige — keine fachliche Bewertung.
 */
export const STEP_ROUTES: Record<ProjectStepId, string> = {
  stammdaten: routes.projekt,
  praezision: routes.praezision,
  bias: routes.bias,
  zusatzkomponenten: routes.bias,
  berechnung: routes.berechnung,
  validierung: routes.validierung,
  export: routes.export,
};

const STATE_ICON: Record<StepState, { Icon: typeof Circle; className: string }> = {
  complete: { Icon: CheckCircle2, className: "text-success" },
  incomplete: { Icon: Circle, className: "text-muted-foreground" },
  "optional-empty": { Icon: CircleDashed, className: "text-muted-foreground/70" },
  "not-required": { Icon: MinusCircle, className: "text-muted-foreground/50" },
  stale: { Icon: RefreshCw, className: "text-warning" },
};

export function ProjectChecklist({ className }: { className?: string }) {
  const t = useT();
  const { steps, nextStep, hasProject } = useProjectStatus();

  if (!hasProject) return null;

  return (
    <Card className={className} data-testid="project-checklist">
      <CardHeader className="pb-2">
        <CardTitle className="text-sm">{t.dashboard.checklistTitle}</CardTitle>
      </CardHeader>
      <CardContent>
        <ul className="space-y-1.5">
          {steps.map((step) => {
            const { Icon, className: iconClass } = STATE_ICON[step.state];
            const isNextStep = nextStep?.id === step.id;
            return (
              <li key={step.id}>
                <Link
                  to={STEP_ROUTES[step.id]}
                  className={cn(
                    "flex items-center gap-2.5 rounded-md px-1.5 py-1 text-sm transition-colors hover:bg-accent",
                    isNextStep && "bg-primary/5 ring-1 ring-primary/25",
                  )}
                >
                  <Icon className={cn("size-4 shrink-0", iconClass)} aria-hidden />
                  <span className="min-w-0 flex-1 truncate">{t.steps[step.id]}</span>
                  {isNextStep ? (
                    <Badge variant="outline" className="hidden shrink-0 sm:inline-flex">
                      {t.nextStep.title}
                    </Badge>
                  ) : null}
                  <span className="shrink-0 text-xs text-muted-foreground">
                    {step.count != null && step.count > 0 ? `${step.count} · ` : ""}
                    {t.stepStatus[step.state]}
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      </CardContent>
    </Card>
  );
}
