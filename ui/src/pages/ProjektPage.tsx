import { PlusCircle } from "lucide-react";
import { Link } from "react-router-dom";
import { PageHeader } from "@/components/PageHeader";
import { ProjectMetadataForm } from "@/components/ProjectMetadataForm";
import { RecentProjectsList } from "@/components/RecentProjectsList";
import { Button } from "@/components/ui/button";
import { routes } from "@/app/routes";
import { ProjectIoPanel } from "@/features/project";
import { useProjectStore } from "@/stores/project-store";

export function ProjektPage() {
  const project = useProjectStore((s) => s.project);
  const uiMetadata = useProjectStore((s) => s.uiMetadata);
  const patchProject = useProjectStore((s) => s.patchProject);
  const patchUiMetadata = useProjectStore((s) => s.patchUiMetadata);

  return (
    <div className="max-w-5xl space-y-4">
      <PageHeader
        title="Projekt"
        subtitle="Projekt anlegen, laden, speichern und Stammdaten bearbeiten."
        actions={
          <Button asChild>
            <Link to={routes.projektWizard}>
              <PlusCircle className="size-4" />
              Neues Projekt
            </Link>
          </Button>
        }
      />
      <ProjectIoPanel />
      <RecentProjectsList
        title="Zuletzt geoeffnet"
        description="Kuerzlich verwendete Projektdateien direkt laden oder aus der Liste entfernen."
        showRemoveActions
      />
      {project ? (
        <ProjectMetadataForm
          project={project}
          uiMetadata={uiMetadata}
          onProjectChange={patchProject}
          onUiMetadataChange={patchUiMetadata}
        />
      ) : null}
    </div>
  );
}
