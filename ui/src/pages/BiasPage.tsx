import { FolderOpen } from "lucide-react";
import { Link } from "react-router-dom";
import { PageHeader } from "@/components/PageHeader";
import { AdditionalComponentsEditor } from "@/components/AdditionalComponentsEditor";
import { BiasDataEditor } from "@/components/BiasDataEditor";
import { CalculationUpdateNotice } from "@/components/CalculationUpdateNotice";
import { EmptyState } from "@/components/EmptyState";
import { Button } from "@/components/ui/button";
import { useProjectStore } from "@/stores/project-store";
import { routes } from "@/app/routes";

export function BiasPage() {
  const project = useProjectStore((s) => s.project);
  const patchProject = useProjectStore((s) => s.patchProject);

  if (!project) {
    return (
      <div>
        <PageHeader title="Bias / Referenz" subtitle="Referenzen/CRM, Korrekturmodus, Zusatzkomponenten." />
        <EmptyState
          icon={FolderOpen}
          title="Kein Projekt geladen"
          description="Lade zuerst ein Projekt, dann koennen Referenzdaten bearbeitet werden."
          action={
            <Button asChild variant="outline">
              <Link to={routes.projekt}>Zur Projekt-Seite</Link>
            </Button>
          }
        />
      </div>
    );
  }

  return (
    <div className="max-w-5xl space-y-4">
      <PageHeader title="Bias / Referenz" subtitle="Referenzen/CRM, Korrekturmodus, Zusatzkomponenten." />
      <CalculationUpdateNotice />
      <BiasDataEditor value={project.biasData} onChange={(biasData) => patchProject({ biasData })} />
      <AdditionalComponentsEditor
        value={project.additionalComponents ?? []}
        defaultUnit={project.resultContext.unit ?? project.method.unit ?? ""}
        onChange={(additionalComponents) => patchProject({ additionalComponents })}
      />
    </div>
  );
}
