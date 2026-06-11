import { Calculator, CheckCircle2, FolderOpen, GitBranch } from "lucide-react";
import { Link } from "react-router-dom";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/EmptyState";
import { EngineErrorAlert } from "@/components/EngineErrorAlert";
import { WarningPanel } from "@/components/WarningPanel";
import { useCalculate } from "@/features/calculation";
import { useProjectStore } from "@/stores/project-store";
import { useCalculationStore } from "@/stores/calculation-store";
import { routes } from "@/app/routes";

/**
 * Loest die Berechnung gegen die echte Engine aus (POST /v1/calculate).
 * Zeigt Status, Transportfehler und die Domain-Warnungen der Antwort.
 * Es wird im Frontend nichts gerechnet.
 */
export function CalculationPanel() {
  const project = useProjectStore((s) => s.project);
  const isDirty = useProjectStore((s) => s.isDirty);
  const result = useCalculationStore((s) => s.result);
  const calc = useCalculate();

  if (!project) {
    return (
      <EmptyState
        icon={FolderOpen}
        title="Kein Projekt geladen"
        description="Lade zuerst auf der Projekt-Seite ein Projekt."
        action={
          <Button asChild variant="outline">
            <Link to={routes.projekt}>Zur Projekt-Seite</Link>
          </Button>
        }
      />
    );
  }

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader>
          <CardTitle className="text-sm">Berechnung</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <p className="text-sm text-muted-foreground">
            Projekt <span className="font-medium text-foreground">{project.name ?? "—"}</span>{" "}
            · Profil <span className="font-mono">{project.calculationProfileId}</span>
          </p>
          {!result ? (
            <div className="rounded-md border border-warning/40 bg-warning/10 p-3 text-sm">
              <p className="font-medium">Noch nicht berechnet</p>
              <p className="text-xs text-muted-foreground">
                Die Eingabedaten liegen lokal im Projektentwurf. Ergebnisse entstehen erst nach
                einer Engine-Berechnung.
              </p>
            </div>
          ) : null}
          <Button onClick={() => calc.mutate(project)} disabled={calc.isPending}>
            <Calculator className="size-4" />
            {calc.isPending ? "Berechnet …" : result || isDirty ? "Berechnung aktualisieren" : "Berechnen"}
          </Button>
          {calc.isSuccess && result ? (
            <p className="flex items-center gap-1.5 text-sm text-success">
              <CheckCircle2 className="size-4" /> Ergebnis erhalten (Profil: {result.profile.displayName}).
            </p>
          ) : null}
          {result ? (
            <Button asChild variant="outline">
              <Link to={routes.rechenweg}>
                <GitBranch className="size-4" />
                Rechenweg anzeigen
              </Link>
            </Button>
          ) : null}
          <EngineErrorAlert error={calc.error} />
        </CardContent>
      </Card>

      {result ? (
        <Card>
          <CardHeader>
            <CardTitle className="text-sm">
              Warnungen ({result.warnings.length})
            </CardTitle>
          </CardHeader>
          <CardContent>
            <WarningPanel warnings={result.warnings} />
          </CardContent>
        </Card>
      ) : null}
    </div>
  );
}
