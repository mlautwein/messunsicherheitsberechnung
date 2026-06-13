import { FolderOpen } from "lucide-react";
import { Link } from "react-router-dom";
import { PageLayout } from "@/components/PageLayout";
import { HelpBox } from "@/components/HelpBox";
import { PrecisionDataEditor } from "@/components/PrecisionDataEditor";
import { CalculationUpdateNotice } from "@/components/CalculationUpdateNotice";
import { EmptyState } from "@/components/EmptyState";
import { Button } from "@/components/ui/button";
import { useProjectStore } from "@/stores/project-store";
import { routes } from "@/app/routes";
import { useT } from "@/shared/i18n";

export function PraezisionPage() {
  const t = useT();
  const project = useProjectStore((s) => s.project);
  const patchProject = useProjectStore((s) => s.patchProject);

  if (!project) {
    return (
      <PageLayout variant="form" title={t.precision.title} subtitle={t.precision.subtitle}>
        <EmptyState
          icon={FolderOpen}
          title={t.calculation.noProjectTitle}
          description={t.calculation.noProjectHint}
          action={
            <Button asChild variant="outline">
              <Link to={routes.projekt}>{t.calculation.toProject}</Link>
            </Button>
          }
        />
      </PageLayout>
    );
  }

  return (
    <PageLayout variant="editor" title={t.precision.title} subtitle={t.precision.subtitle}>
      <HelpBox id="precision" title={t.help.precision.title} body={t.help.precision.body} />
      <CalculationUpdateNotice />
      <PrecisionDataEditor
        value={project.precisionData}
        onChange={(precisionData) => patchProject({ precisionData })}
      />
    </PageLayout>
  );
}
