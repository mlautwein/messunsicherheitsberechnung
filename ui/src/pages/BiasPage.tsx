import { PageLayout } from "@/components/PageLayout";
import { HelpBox } from "@/components/HelpBox";
import { AdditionalComponentsEditor } from "@/components/AdditionalComponentsEditor";
import { BiasDataEditor } from "@/components/BiasDataEditor";
import { CalculationUpdateNotice } from "@/components/CalculationUpdateNotice";
import { NoProjectNotice } from "@/components/PrerequisiteNotice";
import { useProjectStore } from "@/stores/project-store";
import { useT } from "@/shared/i18n";

export function BiasPage() {
  const t = useT();
  const project = useProjectStore((s) => s.project);
  const patchProject = useProjectStore((s) => s.patchProject);

  if (!project) {
    return (
      <PageLayout variant="form" title={t.bias.title} subtitle={t.bias.subtitle}>
        <NoProjectNotice />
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
