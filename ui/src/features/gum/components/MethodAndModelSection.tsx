import { Info } from "lucide-react";
import type { MethodKind } from "@/schemas";
import { useT } from "@/shared/i18n";
import { useProjectStore } from "@/stores/project-store";
import { useDescribeProfile } from "@/shared/hooks/use-describe-profile";
import { useProfileFieldHelp } from "@/shared/hooks/use-profile-field-help";
import {
  DISTRIBUTION_FALLBACK,
  MONTE_CARLO_FALLBACK,
  createEmptyMeasurementModel,
  isGumMethod,
  isGufMethod,
  isMonteCarloMethod,
  isPassiveGumMethod,
} from "../measurement-model";
import { MethodKindSelect } from "./MethodKindSelect";
import { GumPreparedBadge } from "./GumPreparedBadge";
import { MeasurementModelEditor } from "./MeasurementModelEditor";
import { GufEvaluatePanel } from "./GufEvaluatePanel";
import { MonteCarloEvaluatePanel } from "./MonteCarloEvaluatePanel";

/**
 * Orchestriert Methodenauswahl + GUM-Messmodell-Editor.
 *
 * - Schreibt ausschliesslich ins Projekt-Datenmodell (methodKind, measurementModel).
 * - Loest keine Berechnung durch Methodenwechsel aus und schaltet nichts still um.
 * - GUF/Monte-Carlo werden nur ueber ihre expliziten Beta-Auswertungspanels gestartet.
 * - Hybrid bleibt vorbereitet/passiv.
 */
export function MethodAndModelSection() {
  const t = useT();
  const project = useProjectStore((s) => s.project);
  const patchProject = useProjectStore((s) => s.patchProject);

  // Beschreibende Engine-Metadaten (Verteilungen, MC-Startwerte, Feldhilfe);
  // alles mit statischem Fallback, falls der additive Endpunkt fehlt.
  const { data: describe } = useDescribeProfile(project?.calculationProfileId);
  const { fieldHelp } = useProfileFieldHelp(project?.calculationProfileId);

  if (!project) {
    return null;
  }

  const methodKind: MethodKind = project.methodKind ?? "TopDown";
  const distributions = describe?.supportedDistributions ?? DISTRIBUTION_FALLBACK;
  const defaultMonteCarlo = describe?.defaultMonteCarloSettings ?? MONTE_CARLO_FALLBACK;

  const handleMethodChange = (next: MethodKind) => {
    // Beim Wechsel auf eine GUM-Methode ein leeres Messmodell vorbereiten,
    // damit der Editor sofort nutzbar ist. Vorhandene Modelle bleiben erhalten;
    // bestehende Daten werden NIE still verworfen.
    if (isGumMethod(next) && !project.measurementModel) {
      patchProject({
        methodKind: next,
        measurementModel: createEmptyMeasurementModel(project.method?.unit ?? ""),
      });
      return;
    }
    patchProject({ methodKind: next });
  };

  return (
    <section className="space-y-4 rounded-md border border-border bg-card p-4">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <h2 className="text-sm font-semibold">{t.gum.methodSection.title}</h2>
          <p className="text-xs text-muted-foreground">{t.gum.methodSection.hint}</p>
        </div>
        {isPassiveGumMethod(methodKind) ? <GumPreparedBadge /> : null}
      </div>

      <MethodKindSelect value={methodKind} onChange={handleMethodChange} />

      {isGumMethod(methodKind) ? (
        <>
          {/* Hybrid bleibt passiv: Vorbereitungs-Hinweis. GumGuf (Welle 2) und
              GumMonteCarlo (Welle 3) sind aktiv und zeigen ihr Auswertungspanel. */}
          {isPassiveGumMethod(methodKind) ? (
            <div
              role="note"
              className="flex gap-2 rounded-md border border-warning/40 bg-warning/10 p-3 text-sm"
            >
              <Info className="mt-0.5 size-4 shrink-0 text-warning" aria-hidden />
              <div>
                <p className="font-medium">{t.gum.calcNotice.title}</p>
                <p className="text-xs text-muted-foreground">{t.gum.calcNotice.body}</p>
              </div>
            </div>
          ) : null}

          {project.measurementModel ? (
            <MeasurementModelEditor
              model={project.measurementModel}
              methodKind={methodKind}
              distributions={distributions}
              defaultMonteCarlo={defaultMonteCarlo}
              fieldHelp={fieldHelp}
              onChange={(measurementModel) => patchProject({ measurementModel })}
            />
          ) : null}

          {isGufMethod(methodKind) && project.measurementModel ? (
            <GufEvaluatePanel project={project} />
          ) : null}

          {isMonteCarloMethod(methodKind) && project.measurementModel ? (
            <MonteCarloEvaluatePanel project={project} />
          ) : null}
        </>
      ) : null}
    </section>
  );
}
