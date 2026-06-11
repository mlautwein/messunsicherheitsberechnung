import { PageHeader } from "@/components/PageHeader";
import { ProjectWizard } from "@/components/ProjectWizard";

export function ProjektWizardPage() {
  return (
    <div className="max-w-6xl">
      <PageHeader
        title="Projekt-Wizard"
        subtitle="Neues Messunsicherheitsprojekt strukturiert anlegen."
      />
      <ProjectWizard />
    </div>
  );
}
