import { FolderOpen } from "lucide-react";
import { Link } from "react-router-dom";
import { PageLayout } from "@/components/PageLayout";
import { HelpBox } from "@/components/HelpBox";
import { AdditionalComponentsEditor } from "@/components/AdditionalComponentsEditor";
import { BiasDataEditor } from "@/components/BiasDataEditor";
import { CalculationUpdateNotice } from "@/components/CalculationUpdateNotice";
import { EmptyState } from "@/components/EmptyState";
import { Button } from "@/components/ui/button";
import { useProjectStore } from "@/stores/project-store";
import { routes } from "@/app/routes";
import { useT } from "@/shared/i18n";

export function BiasPage() {
  const t = useT();
  const project = useProjectStore((s) => s.project);
  const patchProject = useProjectStore((s) => s.patchProject);

  if (!project) {
    return (
      <PageLayout variant="form" title={t.bias.title} subtitle={t.bias.subtitle}>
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
    <PageLayout variant="editor" title={t.bias.title} subtitle={t.bias.subtitle}>
      <HelpBox id="bias" title={t.help.bias.title} body={t.help.bias.body} />
      <CalculationUpdateNotice />
      <BiasDataEditor value={project.biasData} onChange={(biasData) => patchProject({ biasData })} />
      <HelpBox id="components" title={t.help.components.title} body={t.help.components.body} />
      <AdditionalComponentsEditor
        value={project.additionalComponents ?? []}
        defaultUnit={project.resultContext.unit ?? project.method.unit ?? ""}
        onChange={(additionalComponents) => patchProject({ additionalComponents })}
      />
    </PageLayout>
  );
}
