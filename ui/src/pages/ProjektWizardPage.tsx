import { PageLayout } from "@/components/PageLayout";
import { ProjectWizard } from "@/components/ProjectWizard";
import { useT } from "@/shared/i18n";

export function ProjektWizardPage() {
  const t = useT();
  return (
    <PageLayout variant="document" title={t.wizard.title} subtitle={t.wizard.subtitle}>
      <div className="max-w-6xl">
        <ProjectWizard />
      </div>
    </PageLayout>
  );
}
