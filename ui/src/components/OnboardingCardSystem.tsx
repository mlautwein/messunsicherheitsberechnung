import { useEffect } from "react";
import { Link } from "react-router-dom";
import { CheckCircle2, X } from "lucide-react";
import { routes } from "@/app/routes";
import { useOnboarding } from "@/features/onboarding";
import type { OnboardingStep, OnboardingStepId } from "@/features/onboarding";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useUiStore } from "@/stores/ui-store";
import { useT, type Messages } from "@/shared/i18n";
import { cn } from "@/shared/lib/utils";

/** Zielseite je Onboarding-Schritt (eine Quelle für die Sprung-CTAs). */
const ONBOARDING_STEP_ROUTES: Record<OnboardingStepId, string> = {
  projekt: routes.projekt,
  messdaten: routes.praezision,
  berechnen: routes.berechnung,
  ergebnis: routes.rechenweg,
  validieren: routes.validierung,
  exportieren: routes.export,
};

/**
 * Geführtes Onboarding (docs/17 §3.2/§3.3): leichtgewichtige Schrittkarten auf
 * dem Dashboard, die den Workflow von der Projektanlage bis zum Export
 * abbilden. Der Fortschritt wird ausschließlich aus dem bestehenden
 * Projektstatus abgeleitet (`useOnboarding` → `project-status.ts`); kein
 * Tour-Framework, keine Fachlogik. Blendet sich aus, sobald alle Schritte
 * erledigt sind oder es weggeklickt wurde (Persistenz im ui-store).
 */
export function OnboardingCardSystem({ className }: { className?: string }) {
  const t = useT();
  const { steps, completedCount, total, allComplete, visible } = useOnboarding();
  const markCompleted = useUiStore((s) => s.markOnboardingCompleted);
  const setDismissed = useUiStore((s) => s.setOnboardingDismissed);

  // Vollständig durchlaufen → dauerhaft ausblenden (auch nach Reload).
  useEffect(() => {
    if (visible && allComplete) markCompleted();
  }, [visible, allComplete, markCompleted]);

  if (!visible) return null;

  return (
    <Card
      className={className}
      data-testid="onboarding-card-system"
      aria-labelledby="onboarding-heading"
    >
      <CardHeader className="flex flex-row items-start justify-between gap-3 space-y-0 pb-3">
        <div className="min-w-0">
          <CardTitle id="onboarding-heading" className="text-sm">
            {t.onboarding.title}
          </CardTitle>
          <p className="mt-1 text-xs text-muted-foreground">{t.onboarding.intro}</p>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          <Badge variant="secondary">{t.onboarding.progress(completedCount, total)}</Badge>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            onClick={() => setDismissed(true)}
            aria-label={t.onboarding.dismiss}
            title={t.onboarding.dismiss}
          >
            <X className="size-4" />
          </Button>
        </div>
      </CardHeader>
      <CardContent>
        <ol
          className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3"
          data-testid="onboarding-steps"
        >
          {steps.map((step, index) => (
            <OnboardingStepCard key={step.id} step={step} index={index} t={t} />
          ))}
        </ol>
      </CardContent>
    </Card>
  );
}

function OnboardingStepCard({
  step,
  index,
  t,
}: {
  step: OnboardingStep;
  index: number;
  t: Messages;
}) {
  const meta = t.onboarding.steps[step.id];
  const statusLabel = step.complete
    ? t.onboarding.status.done
    : step.active
      ? t.onboarding.status.active
      : t.onboarding.status.todo;

  return (
    <li
      data-testid={`onboarding-step-${step.id}`}
      data-state={step.complete ? "done" : step.active ? "active" : "todo"}
      className={cn(
        "flex min-w-0 flex-col gap-2 rounded-md border p-3",
        step.active ? "border-primary ring-1 ring-primary/40" : "border-border",
      )}
    >
      <div className="flex items-center gap-2">
        {step.complete ? (
          <CheckCircle2 className="size-4 shrink-0 text-success" aria-hidden />
        ) : (
          <span
            className={cn(
              "inline-flex size-4 shrink-0 items-center justify-center rounded-full text-[10px] font-semibold",
              step.active ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground",
            )}
            aria-hidden
          >
            {index + 1}
          </span>
        )}
        <span className="min-w-0 flex-1 truncate text-sm font-medium" title={meta.title}>
          {meta.title}
        </span>
      </div>
      <p className="text-xs text-muted-foreground">{meta.description}</p>
      <div className="mt-auto flex items-center justify-between gap-2">
        <span className="shrink-0 text-[11px] uppercase tracking-wide text-muted-foreground">
          {statusLabel}
        </span>
        <Button asChild size="sm" variant={step.active ? "default" : "outline"}>
          <Link to={ONBOARDING_STEP_ROUTES[step.id]}>{meta.cta}</Link>
        </Button>
      </div>
    </li>
  );
}
