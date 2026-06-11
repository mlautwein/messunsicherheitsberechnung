import { FolderOpen } from "lucide-react";
import { PageHeader } from "@/components/PageHeader";
import { EmptyState } from "@/components/EmptyState";
import { useProjectStore } from "@/stores/project-store";

export function DashboardPage() {
  const project = useProjectStore((s) => s.project);

  return (
    <div>
      <PageHeader title="Dashboard" subtitle="Status auf einen Blick." />
      {project ? (
        <p className="text-sm text-muted-foreground">
          Aktives Projekt: <span className="font-medium text-foreground">{project.name}</span>
        </p>
      ) : (
        <EmptyState
          icon={FolderOpen}
          title="Kein Projekt geladen"
          description="Oeffne oder erstelle ein Projekt, um Kennzahlen, Warnungen und Validierungsstand zu sehen."
        />
      )}
    </div>
  );
}
