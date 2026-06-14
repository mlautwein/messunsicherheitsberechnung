import type { ReactNode } from "react";
import { Link } from "react-router-dom";
import { Calculator, FolderOpen, type LucideIcon } from "lucide-react";
import { routes } from "@/app/routes";
import { Button } from "@/components/ui/button";
import { useT } from "@/shared/i18n";
import { cn } from "@/shared/lib/utils";

interface PrerequisiteNoticeProps {
  icon?: LucideIcon;
  /** Was fehlt. */
  title: string;
  /** Warum es fehlt (Vorbedingung). */
  reason?: string;
  /** Nächster Schritt in Worten. */
  hint?: string;
  /** Handlungsaufforderung (Sprunglink). */
  action?: ReactNode;
  className?: string;
  testId?: string;
}

/**
 * Kontextueller Leerzustand (docs/17 §3.2/§3.5): statt „keine Daten" erklärt er
 * Warum / Was fehlt / Nächster Schritt / CTA. Reiner Anzeige-Baustein — leitet
 * nichts ab und berechnet nichts (docs/17 §10).
 */
export function PrerequisiteNotice({
  icon: Icon,
  title,
  reason,
  hint,
  action,
  className,
  testId,
}: PrerequisiteNoticeProps) {
  return (
    <div
      data-testid={testId}
      className={cn(
        "flex flex-col items-center justify-center gap-3 rounded-card border border-dashed border-border p-8 text-center",
        className,
      )}
    >
      {Icon ? <Icon className="size-8 text-muted-foreground" aria-hidden /> : null}
      <div className="max-w-md space-y-1.5">
        <p className="font-medium text-foreground">{title}</p>
        {reason ? <p className="text-sm text-muted-foreground">{reason}</p> : null}
        {hint ? <p className="text-sm font-medium text-foreground/80">{hint}</p> : null}
      </div>
      {action}
    </div>
  );
}

/** Vorbedingung „kein Projekt": Warum/Was/Nächster Schritt/CTA → Projektseite. */
export function NoProjectNotice({ icon = FolderOpen }: { icon?: LucideIcon }) {
  const t = useT();
  return (
    <PrerequisiteNotice
      icon={icon}
      testId="no-project-notice"
      title={t.calculation.noProjectTitle}
      reason={t.prerequisite.noProjectReason}
      hint={t.calculation.noProjectHint}
      action={
        <Button asChild variant="outline">
          <Link to={routes.projekt}>{t.calculation.toProject}</Link>
        </Button>
      }
    />
  );
}

/** Vorbedingung „kein Ergebnis": Warum/Was/Nächster Schritt/CTA → Berechnung. */
export function NoResultNotice({ icon = Calculator }: { icon?: LucideIcon }) {
  const t = useT();
  return (
    <PrerequisiteNotice
      icon={icon}
      testId="no-result-notice"
      title={t.prerequisite.noResultTitle}
      reason={t.prerequisite.noResultReason}
      hint={t.prerequisite.noResultHint}
      action={
        <Button asChild variant="outline">
          <Link to={routes.berechnung}>{t.prerequisite.toCalculation}</Link>
        </Button>
      }
    />
  );
}
