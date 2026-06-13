import { PlusCircle } from "lucide-react";
import { Link } from "react-router-dom";
import { PageLayout } from "@/components/PageLayout";
import { HelpBox } from "@/components/HelpBox";
import { ProjectMetadataForm } from "@/components/ProjectMetadataForm";
import { RecentProjectsList } from "@/components/RecentProjectsList";
import { Button } from "@/components/ui/button";
import { routes } from "@/app/routes";
import { ProjectIoPanel } from "@/features/project";
import { useProjectStore } from "@/stores/project-store";
import { useT } from "@/shared/i18n";

export function ProjektPage() {
  const t = useT();
  const project = useProjectStore((s) => s.project);
  const uiMetadata = useProjectStore((s) => s.uiMetadata);
  const patchProject = useProjectStore((s) => s.patchProject);
  const patchUiMetadata = useProjectStore((s) => s.patchUiMetadata);

  return (
    <PageLayout
      variant="form"
      title={t.project.title}
      subtitle={t.project.subtitle}
      actions={
        <Button asChild>
          <Link to={routes.projektWizard}>
            <PlusCircle className="size-4" />
            {t.dashboard.newProject}
          </Link>
        </Button>
      }
    >
      <HelpBox id="project" title={t.help.projectMetadata.title} body={t.help.projectMetadata.body} />
      <ProjectIoPanel />
      <RecentProjectsList showRemoveActions />
      {project ? (
        <ProjectMetadataForm
          project={project}
          uiMetadata={uiMetadata}
          onProjectChange={patchProject}
          onUiMetadataChange={patchUiMetadata}
        />
      ) : null}
    </PageLayout>
  );
}
