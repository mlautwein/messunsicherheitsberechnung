import { PageHeader } from "@/components/PageHeader";
import { ProjectIoPanel } from "@/features/project";

export function ProjektPage() {
  return (
    <div className="max-w-2xl">
      <PageHeader title="Projekt" subtitle="Projekt aus einer Datei laden oder speichern." />
      <ProjectIoPanel />
    </div>
  );
}
