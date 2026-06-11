import { FolderOpen } from "lucide-react";
import { Link } from "react-router-dom";
import { PageHeader } from "@/components/PageHeader";
import { PrecisionDataEditor } from "@/components/PrecisionDataEditor";
import { CalculationUpdateNotice } from "@/components/CalculationUpdateNotice";
import { EmptyState } from "@/components/EmptyState";
import { Button } from "@/components/ui/button";
import { useProjectStore } from "@/stores/project-store";
import { routes } from "@/app/routes";

export function PraezisionPage() {
  const project = useProjectStore((s) => s.project);
  const patchProject = useProjectStore((s) => s.patchProject);

  if (!project) {
    return (
      <div>
        <PageHeader title="Praezision" subtitle="Replikate, gepoolte Gruppen oder Spannweiten." />
        <EmptyState
          icon={FolderOpen}
          title="Kein Projekt geladen"
          description="Lade zuerst ein Projekt, dann koennen Praezisionsdaten bearbeitet werden."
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
      <PageHeader title="Praezision" subtitle="Replikate, gepoolte Gruppen oder Spannweiten." />
      <CalculationUpdateNotice />
      <PrecisionDataEditor
        value={project.precisionData}
        onChange={(precisionData) => patchProject({ precisionData })}
      />
    </div>
  );
}
